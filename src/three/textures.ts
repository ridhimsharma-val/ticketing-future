import * as THREE from 'three'

export interface PBRTextureSet {
  map: THREE.CanvasTexture
  bumpMap: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
}

function deterministicHash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123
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

      // Lifted dark-charcoal slats: #1C1A20 (28,26,32) grooves -> #36323B-#46404B (62,57,67 -> 70,64,75) peaks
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

      // Bump: crisp half-cylinder profile
      const bumpVal = Math.max(0, Math.min(255, Math.round(profile * 248 + subtleFiber)))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      // Roughness: slat crowns ~0.64 (163), recessed grooves ~0.88 (224)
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
 * Each tile has 16 vertical flutes; repeatX keeps flute width uniform (~0.09m).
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
 * Luxury woven espresso-charcoal carpet tread textures (#322B31 to #3F363D).
 */
export function createCarpetRiserTextures(repeatX = 6, repeatY = 2): PBRTextureSet {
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
      const weaveX = Math.sin((x / 3) * Math.PI) * 0.5 + 0.5
      const weaveY = Math.sin((y / 3) * Math.PI) * 0.5 + 0.5
      const weave = (weaveX * 0.55 + weaveY * 0.45) * 0.5
      const fiber = deterministicHash(x, y)

      const t = Math.max(0, Math.min(1, weave * 0.52 + fiber * 0.48))
      // #322B31 (50, 43, 49) to #3F363D (63, 54, 61)
      albedoImg.data[idx] = Math.round(lerp(50, 63, t))
      albedoImg.data[idx + 1] = Math.round(lerp(43, 54, t))
      albedoImg.data[idx + 2] = Math.round(lerp(49, 61, t))
      albedoImg.data[idx + 3] = 255

      const bumpVal = Math.round(lerp(90, 200, t))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      // Matte carpet roughness ~0.85 - 0.94
      const roughVal = Math.round(lerp(0.85, 0.94, 1 - weave * 0.55) * 255)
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

      // #3E3B44 (62, 59, 68) to #4C4853 (76, 72, 83)
      albedoImg.data[idx] = Math.round(lerp(62, 76, speckle))
      albedoImg.data[idx + 1] = Math.round(lerp(59, 72, speckle))
      albedoImg.data[idx + 2] = Math.round(lerp(68, 83, speckle))
      albedoImg.data[idx + 3] = 255

      const bumpVal = Math.round(lerp(105, 180, speckle))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      // Matte slate roughness centered ~0.72 (0.68 - 0.78)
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
 * 512x512 wide, lush architectural tungsten V-cone wash (~60 deg spread) pointing upward.
 * Aspect-matched to 2.35m x 3.1m plane so cone geometry stays optically accurate with zero box edges.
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
  const planeHeight = 3.1
  const apexY = 0.91 // near bottom edge (leaves room for soft collar halo)
  const halfAngleRad = (30 * Math.PI) / 180 // 60 deg full architectural flare
  const tanHalf = Math.tan(halfAngleRad)

  for (let py = 0; py < size; py++) {
    const ny = py / (size - 1) // 0 top, 1 bottom
    const dyWorld = (apexY - ny) * planeHeight // meters upward from sconce opening

    for (let px = 0; px < size; px++) {
      const nx = px / (size - 1)
      const dxWorld = Math.abs(nx - 0.5) * planeWidth // meters from centerline
      const idx = (py * size + px) * 4

      if (dyWorld < -0.26) {
        img.data[idx] = 0
        img.data[idx + 1] = 0
        img.data[idx + 2] = 0
        img.data[idx + 3] = 0
        continue
      }

      const clampedDy = Math.max(0, dyWorld)
      const coneHalfWidth = 0.085 + clampedDy * tanHalf
      const radialNorm = dxWorld / coneHalfWidth

      // Lush wide core with feathered outer edge
      const coreMask = 1 - smoothstep(0.46, 1.04, radialNorm)
      // Subtle extra outer scatter around the cone shoulders for richness
      const outerWash = (1 - smoothstep(0.0, 1.38, radialNorm)) * 0.24

      // Soft aperture start right at the brass sconce collar
      const collarMask = smoothstep(-0.14, 0.08, dyWorld)

      // Smooth radial quadratic falloff reaching 0 comfortably before top edge (2.82m available)
      const dist = Math.hypot(dxWorld * 0.62, clampedDy)
      const distNorm = Math.min(1, dist / 2.48)
      const verticalFalloff = Math.pow(1 - distNorm, 2.05)

      // Strict border guards so zero rectangular edges ever appear
      const borderGuardX = 1 - smoothstep(planeWidth * 0.36, planeWidth * 0.49, dxWorld)
      const borderGuardY = smoothstep(0.03, 0.16, ny)

      const mainBeam = coreMask * collarMask * verticalFalloff
      const softHalo = outerWash * collarMask * Math.pow(1 - Math.min(1, dist / 2.15), 2.3)

      // Warm contact glow hugging the brass cap opening
      const capGlow =
        Math.exp(-(dxWorld * dxWorld) / 0.06 - (dyWorld * dyWorld) / 0.09) * 0.58

      const intensity = Math.min(1, (mainBeam * 1.15 + softHalo + capGlow) * borderGuardX * borderGuardY)

      // Rich tungsten color shift: #FFF1D2 (255,241,210) -> #FFB85C (255,184,92) -> #C96E24 (201,110,36)
      const tMid = smoothstep(0.0, 0.72, clampedDy)
      const tFar = smoothstep(0.55, 2.0, clampedDy)
      const r = lerp(lerp(255, 255, tMid), 201, tFar)
      const g = lerp(lerp(241, 184, tMid), 110, tFar)
      const b = lerp(lerp(210, 92, tMid), 36, tFar)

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
