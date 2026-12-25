import * as THREE from 'three'

export interface PBRTextureSet {
  map: THREE.CanvasTexture
  bumpMap: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
}

export interface LeatherTextureSet {
  bumpMap: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
}

function deterministicHash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123
  return n - Math.floor(n)
}

function deterministicHash2(x: number, y: number): number {
  const n = Math.sin(x * 269.5 + y * 183.3) * 43758.5453123
  return n - Math.floor(n)
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function configureTexture(
  canvas: HTMLCanvasElement,
  colorSpace: THREE.ColorSpace,
  repeatX = 1,
  repeatY = 1,
  wrapS: THREE.Wrapping = THREE.RepeatWrapping,
  wrapT: THREE.Wrapping = THREE.RepeatWrapping,
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = colorSpace
  texture.wrapS = wrapS
  texture.wrapT = wrapT
  texture.repeat.set(repeatX, repeatY)
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

// Cached base canvases/textures
let flutedBaseCanvases: {
  albedo: HTMLCanvasElement
  bump: HTMLCanvasElement
  roughness: HTMLCanvasElement
} | null = null

const flutedSetCache = new Map<string, PBRTextureSet>()
let carpetCache: PBRTextureSet | null = null
let aisleStoneCache: PBRTextureSet | null = null
let leatherCache: LeatherTextureSet | null = null
let sconceConeCache: THREE.CanvasTexture | null = null
let downlightHaloCache: THREE.CanvasTexture | null = null

function buildFlutedCanvases() {
  if (flutedBaseCanvases) return flutedBaseCanvases

  const width = 512
  const height = 512
  const flutesPerTile = 16
  const flutePeriod = width / flutesPerTile // 32px
  const grooveRatio = 0.24

  const albedoCanvas = document.createElement('canvas')
  albedoCanvas.width = width
  albedoCanvas.height = height
  const albedoCtx = albedoCanvas.getContext('2d')!
  const albedoImg = albedoCtx.createImageData(width, height)

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = width
  bumpCanvas.height = height
  const bumpCtx = bumpCanvas.getContext('2d')!
  const bumpImg = bumpCtx.createImageData(width, height)

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = width
  roughCanvas.height = height
  const roughCtx = roughCanvas.getContext('2d')!
  const roughImg = roughCtx.createImageData(width, height)

  for (let y = 0; y < height; y++) {
    const verticalGrain = (deterministicHash(13, y * 0.37) - 0.5) * 4

    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4
      const localU = (x % flutePeriod) / flutePeriod // [0, 1)

      let profile = 0
      if (localU >= grooveRatio * 0.5 && localU <= 1 - grooveRatio * 0.5) {
        const slatU = (localU - grooveRatio * 0.5) / (1 - grooveRatio)
        const centered = slatU * 2 - 1 // [-1, 1]
        profile = Math.sqrt(Math.max(0, 1 - centered * centered))
      }

      const microNoise = (deterministicHash(x, y) - 0.5) * 4.0
      const subtleFiber = Math.sin(y * 0.22 + x * 0.05) * 1.4

      const peakR = 62 + verticalGrain * 1.4
      const peakG = 57 + verticalGrain * 1.3
      const peakB = 67 + verticalGrain * 1.5
      const r = Math.max(18, Math.min(255, Math.round(lerp(28, peakR, profile) + microNoise)))
      const g = Math.max(16, Math.min(255, Math.round(lerp(26, peakG, profile) + microNoise)))
      const b = Math.max(20, Math.min(255, Math.round(lerp(32, peakB, profile) + microNoise)))

      albedoImg.data[idx] = r
      albedoImg.data[idx + 1] = g
      albedoImg.data[idx + 2] = b
      albedoImg.data[idx + 3] = 255

      const bumpVal = Math.max(0, Math.min(255, Math.round(profile * 248 + subtleFiber)))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      const roughVal = Math.round(lerp(0.88, 0.64, profile) * 255 + microNoise * 0.7)
      const clampedRough = Math.max(145, Math.min(242, roughVal))
      roughImg.data[idx] = clampedRough
      roughImg.data[idx + 1] = clampedRough
      roughImg.data[idx + 2] = clampedRough
      roughImg.data[idx + 3] = 255
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0)
  bumpCtx.putImageData(bumpImg, 0, 0)
  roughCtx.putImageData(roughImg, 0, 0)

  flutedBaseCanvases = {
    albedo: albedoCanvas,
    bump: bumpCanvas,
    roughness: roughCanvas,
  }
  return flutedBaseCanvases
}

/**
 * Mid-dark charcoal fluted acoustic wood/felt slat textures.
 */
export function createFlutedWallTextures(repeatX = 12, repeatY = 1): PBRTextureSet {
  const key = `${repeatX.toFixed(2)}x${repeatY.toFixed(2)}`
  const existing = flutedSetCache.get(key)
  if (existing) return existing

  const canvases = buildFlutedCanvases()
  const set: PBRTextureSet = {
    map: configureTexture(canvases.albedo, THREE.SRGBColorSpace, repeatX, repeatY),
    bumpMap: configureTexture(canvases.bump, THREE.NoColorSpace, repeatX, repeatY),
    roughnessMap: configureTexture(canvases.roughness, THREE.NoColorSpace, repeatX, repeatY),
  }
  flutedSetCache.set(key, set)
  return set
}

/**
 * Enhanced woven loop-pile dark espresso-charcoal carpet textures for stadium risers.
 */
export function createCarpetRiserTextures(repeatX = 9, repeatY = 3): PBRTextureSet {
  if (carpetCache && carpetCache.map.repeat.x === repeatX && carpetCache.map.repeat.y === repeatY) {
    return carpetCache
  }

  const size = 512
  const albedoCanvas = document.createElement('canvas')
  albedoCanvas.width = size
  albedoCanvas.height = size
  const albedoCtx = albedoCanvas.getContext('2d')!
  const albedoImg = albedoCtx.createImageData(size, size)

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bumpCtx = bumpCanvas.getContext('2d')!
  const bumpImg = bumpCtx.createImageData(size, size)

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const roughCtx = roughCanvas.getContext('2d')!
  const roughImg = roughCtx.createImageData(size, size)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4
      // Crisper woven loop-pile cross-hatch with slight diagonal offset
      const loopX = Math.sin(((x + (y % 4)) / 3.5) * Math.PI) * 0.5 + 0.5
      const loopY = Math.sin(((y + (x % 4)) / 3.5) * Math.PI) * 0.5 + 0.5
      const weave = loopX * 0.54 + loopY * 0.46
      const speckle = deterministicHash(x, y)
      const coarse = deterministicHash(Math.floor(x / 3), Math.floor(y / 3))
      const heather = coarse > 0.86 ? 0.85 : coarse < 0.14 ? 0.12 : 0.5

      const t = Math.max(0, Math.min(1, weave * 0.46 + speckle * 0.34 + heather * 0.2))
      // Espresso-charcoal speckled weave (#221D22 to #463B43)
      albedoImg.data[idx] = Math.round(lerp(34, 70, t))
      albedoImg.data[idx + 1] = Math.round(lerp(29, 59, t))
      albedoImg.data[idx + 2] = Math.round(lerp(34, 67, t))
      albedoImg.data[idx + 3] = 255

      const bumpVal = Math.round(lerp(55, 225, t))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      const roughVal = Math.round(lerp(0.84, 0.96, 1 - weave * 0.65) * 255)
      roughImg.data[idx] = roughVal
      roughImg.data[idx + 1] = roughVal
      roughImg.data[idx + 2] = roughVal
      roughImg.data[idx + 3] = 255
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0)
  bumpCtx.putImageData(bumpImg, 0, 0)
  roughCtx.putImageData(roughImg, 0, 0)

  const set: PBRTextureSet = {
    map: configureTexture(albedoCanvas, THREE.SRGBColorSpace, repeatX, repeatY),
    bumpMap: configureTexture(bumpCanvas, THREE.NoColorSpace, repeatX, repeatY),
    roughnessMap: configureTexture(roughCanvas, THREE.NoColorSpace, repeatX, repeatY),
  }
  if (!carpetCache) {
    carpetCache = set
  }
  return set
}

/**
 * Matte slate-concrete aisle stair tread texture (#3E3B44 - #4C4853, roughness ~0.72).
 */
export function createAisleStoneTextures(repeatX = 1.5, repeatY = 1): PBRTextureSet {
  if (aisleStoneCache) return aisleStoneCache

  const size = 512
  const albedoCanvas = document.createElement('canvas')
  albedoCanvas.width = size
  albedoCanvas.height = size
  const albedoCtx = albedoCanvas.getContext('2d')!
  const albedoImg = albedoCtx.createImageData(size, size)

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bumpCtx = bumpCanvas.getContext('2d')!
  const bumpImg = bumpCtx.createImageData(size, size)

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const roughCtx = roughCanvas.getContext('2d')!
  const roughImg = roughCtx.createImageData(size, size)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4
      const fine = deterministicHash(x * 1.1, y * 1.1)
      const coarse = deterministicHash(Math.floor(x / 4), Math.floor(y / 4))
      const speckle = fine > 0.94 ? 0.88 : fine < 0.05 ? 0.14 : coarse * 0.55 + fine * 0.45

      albedoImg.data[idx] = Math.round(lerp(62, 76, speckle))
      albedoImg.data[idx + 1] = Math.round(lerp(59, 72, speckle))
      albedoImg.data[idx + 2] = Math.round(lerp(68, 83, speckle))
      albedoImg.data[idx + 3] = 255

      const bumpVal = Math.round(lerp(105, 180, speckle))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      const roughVal = Math.round(lerp(0.68, 0.78, 1 - speckle * 0.5) * 255)
      roughImg.data[idx] = roughVal
      roughImg.data[idx + 1] = roughVal
      roughImg.data[idx + 2] = roughVal
      roughImg.data[idx + 3] = 255
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0)
  bumpCtx.putImageData(bumpImg, 0, 0)
  roughCtx.putImageData(roughImg, 0, 0)

  aisleStoneCache = {
    map: configureTexture(albedoCanvas, THREE.SRGBColorSpace, repeatX, repeatY),
    bumpMap: configureTexture(bumpCanvas, THREE.NoColorSpace, repeatX, repeatY),
    roughnessMap: configureTexture(roughCanvas, THREE.NoColorSpace, repeatX, repeatY),
  }
  return aisleStoneCache
}

/**
 * Seamlessly tiled 512x512 full-grain pebbled leather bumpMap & roughnessMap.
 * Uses periodic toroidal Voronoi cells + faint micro-creasing.
 */
export function createLeatherTextures(repeatX = 2.4, repeatY = 2.4): LeatherTextureSet {
  if (leatherCache) return leatherCache

  const size = 512
  const cells = 28
  const creaseCells = 9

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bumpCtx = bumpCanvas.getContext('2d')!
  const bumpImg = bumpCtx.createImageData(size, size)

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const roughCtx = roughCanvas.getContext('2d')!
  const roughImg = roughCtx.createImageData(size, size)

  // Precompute jittered toroidal cell feature points
  const ptsX = new Float32Array(cells * cells)
  const ptsY = new Float32Array(cells * cells)
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      const i = gy * cells + gx
      ptsX[i] = gx + 0.14 + deterministicHash(gx * 3.1, gy * 5.7) * 0.72
      ptsY[i] = gy + 0.14 + deterministicHash2(gx * 4.3, gy * 2.9) * 0.72
    }
  }

  for (let py = 0; py < size; py++) {
    const v = py / size
    const fy = v * cells
    const cy = Math.floor(fy)

    for (let px = 0; px < size; px++) {
      const u = px / size
      const fx = u * cells
      const cx = Math.floor(fx)

      let d1 = 9.0
      let d2 = 9.0
      for (let oy = -1; oy <= 1; oy++) {
        const ny = (cy + oy + cells) % cells
        for (let ox = -1; ox <= 1; ox++) {
          const nx = (cx + ox + cells) % cells
          const i = ny * cells + nx
          let dx = ptsX[i] - fx
          let dy = ptsY[i] - fy
          // Wrap toroidally across tile boundary
          if (dx > cells * 0.5) dx -= cells
          if (dx < -cells * 0.5) dx += cells
          if (dy > cells * 0.5) dy -= cells
          if (dy < -cells * 0.5) dy += cells
          const d = Math.hypot(dx, dy)
          if (d < d1) {
            d2 = d1
            d1 = d
          } else if (d < d2) {
            d2 = d
          }
        }
      }

      // Rounded leather pebble dome (edge crease where d2 - d1 -> 0)
      const edge = Math.min(1, (d2 - d1) * 2.2)
      const pebble = smoothstep(0.0, 0.75, edge)

      // Faint larger-scale periodic micro-creasing
      const creaseWave =
        Math.sin(u * Math.PI * 2 * creaseCells + Math.sin(v * Math.PI * 2 * 3) * 1.4) *
        Math.cos(v * Math.PI * 2 * 4 + Math.sin(u * Math.PI * 2 * 2) * 1.1)
      const fineGrain = (deterministicHash(px * 0.9, py * 0.9) - 0.5) * 0.08
      const h = Math.max(0, Math.min(1, pebble * 0.86 + (0.5 + creaseWave * 0.25) * 0.14 + fineGrain))

      const idx = (py * size + px) * 4
      const bumpVal = Math.round(lerp(32, 248, h))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      // Roughness: 0.36 on raised pebble peaks -> 0.56 in creased valleys
      const roughVal = Math.round(lerp(0.56, 0.36, h) * 255)
      roughImg.data[idx] = roughVal
      roughImg.data[idx + 1] = roughVal
      roughImg.data[idx + 2] = roughVal
      roughImg.data[idx + 3] = 255
    }
  }

  bumpCtx.putImageData(bumpImg, 0, 0)
  roughCtx.putImageData(roughImg, 0, 0)

  leatherCache = {
    bumpMap: configureTexture(bumpCanvas, THREE.NoColorSpace, repeatX, repeatY),
    roughnessMap: configureTexture(roughCanvas, THREE.NoColorSpace, repeatX, repeatY),
  }
  return leatherCache
}

/**
 * 512x512 crisp architectural tungsten V-cone wash (~52 deg fan) pointing upward.
 * Aspect-matched to 2.35m x 3.15m plane with tight feathered edges and zero box borders.
 */
export function createSconceConeTexture(): THREE.CanvasTexture {
  if (sconceConeCache) return sconceConeCache

  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(size, size)

  const planeWidth = 2.35
  const planeHeight = 3.15
  const apexY = 0.91
  const halfAngleRad = (26 * Math.PI) / 180 // razor-clean ~52 deg architectural V-cone
  const tanHalf = Math.tan(halfAngleRad)

  for (let py = 0; py < size; py++) {
    const ny = py / (size - 1)
    const dyWorld = (apexY - ny) * planeHeight

    for (let px = 0; px < size; px++) {
      const nx = px / (size - 1)
      const dxWorld = Math.abs(nx - 0.5) * planeWidth
      const idx = (py * size + px) * 4

      if (dyWorld < -0.22) {
        img.data[idx] = 0
        img.data[idx + 1] = 0
        img.data[idx + 2] = 0
        img.data[idx + 3] = 0
        continue
      }

      const clampedDy = Math.max(0, dyWorld)
      const coneHalfWidth = 0.08 + clampedDy * tanHalf
      const radialNorm = dxWorld / coneHalfWidth

      // Tight crisp architectural wall-wash cutoff
      const coreMask = 1 - smoothstep(0.62, 0.98, radialNorm)
      const outerWash = (1 - smoothstep(0.0, 1.18, radialNorm)) * 0.12
      const collarMask = smoothstep(-0.1, 0.06, dyWorld)

      const dist = Math.hypot(dxWorld * 0.45, clampedDy)
      const distNorm = Math.min(1, dist / 2.55)
      const verticalFalloff = Math.pow(1 - distNorm, 1.95)

      const borderGuardX = 1 - smoothstep(planeWidth * 0.38, planeWidth * 0.49, dxWorld)
      const borderGuardY = smoothstep(0.03, 0.14, ny)

      const mainBeam = coreMask * collarMask * verticalFalloff
      const softHalo = outerWash * collarMask * Math.pow(1 - Math.min(1, dist / 2.15), 2.2)
      const capGlow =
        Math.exp(-(dxWorld * dxWorld) / 0.048 - (dyWorld * dyWorld) / 0.072) * 0.62

      const intensity = Math.min(
        1,
        (mainBeam * 1.2 + softHalo + capGlow) * borderGuardX * borderGuardY,
      )

      const tMid = smoothstep(0.0, 0.68, clampedDy)
      const tFar = smoothstep(0.55, 2.0, clampedDy)
      const r = lerp(lerp(255, 255, tMid), 208, tFar)
      const g = lerp(lerp(244, 188, tMid), 116, tFar)
      const b = lerp(lerp(214, 96, tMid), 42, tFar)

      img.data[idx] = Math.round(r * intensity)
      img.data[idx + 1] = Math.round(g * intensity)
      img.data[idx + 2] = Math.round(b * intensity)
      img.data[idx + 3] = Math.round(255 * intensity)
    }
  }

  ctx.putImageData(img, 0, 0)

  sconceConeCache = configureTexture(
    canvas,
    THREE.SRGBColorSpace,
    1,
    1,
    THREE.ClampToEdgeWrapping,
    THREE.ClampToEdgeWrapping,
  )
  return sconceConeCache
}

/**
 * Soft radial warm circle texture for recessed ceiling downlight glow discs.
 */
export function createDownlightHaloTexture(): THREE.CanvasTexture {
  if (downlightHaloCache) return downlightHaloCache

  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const gradient = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.03,
    size * 0.5,
    size * 0.5,
    size * 0.49,
  )
  gradient.addColorStop(0.0, 'rgba(255, 232, 190, 1.0)')
  gradient.addColorStop(0.28, 'rgba(255, 206, 134, 0.68)')
  gradient.addColorStop(0.65, 'rgba(232, 150, 68, 0.22)')
  gradient.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)')

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  downlightHaloCache = configureTexture(
    canvas,
    THREE.SRGBColorSpace,
    1,
    1,
    THREE.ClampToEdgeWrapping,
    THREE.ClampToEdgeWrapping,
  )
  return downlightHaloCache
}

/**
 * Clean disposal helper for cached procedural textures.
 */
export function disposeCachedTextures(): void {
  for (const set of flutedSetCache.values()) {
    set.map.dispose()
    set.bumpMap.dispose()
    set.roughnessMap.dispose()
  }
  flutedSetCache.clear()

  if (carpetCache) {
    carpetCache.map.dispose()
    carpetCache.bumpMap.dispose()
    carpetCache.roughnessMap.dispose()
    carpetCache = null
  }
  if (aisleStoneCache) {
    aisleStoneCache.map.dispose()
    aisleStoneCache.bumpMap.dispose()
    aisleStoneCache.roughnessMap.dispose()
    aisleStoneCache = null
  }
  if (leatherCache) {
    leatherCache.bumpMap.dispose()
    leatherCache.roughnessMap.dispose()
    leatherCache = null
  }
  if (sconceConeCache) {
    sconceConeCache.dispose()
    sconceConeCache = null
  }
  if (downlightHaloCache) {
    downlightHaloCache.dispose()
    downlightHaloCache = null
  }
  flutedBaseCanvases = null
}
