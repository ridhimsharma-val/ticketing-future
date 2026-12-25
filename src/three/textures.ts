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

      const microNoise = (deterministicHash(x, y) - 0.5) * 3.5
      const subtleFiber = Math.sin(y * 0.22 + x * 0.05) * 1.2

      // Albedo: #1B191E (27, 25, 30) in grooves up to #2A262D (42, 38, 45) on slat crowns
      const r = Math.max(12, Math.min(255, Math.round(lerp(21, 43, profile) + microNoise + verticalGrain * 0.4)))
      const g = Math.max(11, Math.min(255, Math.round(lerp(19, 39, profile) + microNoise + verticalGrain * 0.4)))
      const b = Math.max(14, Math.min(255, Math.round(lerp(24, 46, profile) + microNoise + verticalGrain * 0.4)))

      albedoImg.data[idx] = r
      albedoImg.data[idx + 1] = g
      albedoImg.data[idx + 2] = b
      albedoImg.data[idx + 3] = 255

      // Bump: crisp half-cylinder profile
      const bumpVal = Math.max(0, Math.min(255, Math.round(profile * 246 + subtleFiber)))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      // Roughness: slat crowns ~0.68 (173), recessed grooves ~0.92 (235)
      const roughVal = Math.round(lerp(0.92, 0.68, profile) * 255 + microNoise * 0.8)
      const clampedRough = Math.max(150, Math.min(248, roughVal))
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
 * Dark charcoal fluted acoustic wood/felt slat textures.
 * Each tile has 16 vertical flutes; repeatX controls horizontal tiling so flute width stays uniform (~0.09m).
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
 * Fine dark espresso-charcoal woven luxury carpet textures (#171417 to #201B1F).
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

      const t = Math.max(0, Math.min(1, weave * 0.5 + fiber * 0.5))
      // #171417 (23, 20, 23) to #201B1F (32, 27, 31)
      albedoImg.data[idx] = Math.round(lerp(22, 33, t))
      albedoImg.data[idx + 1] = Math.round(lerp(19, 28, t))
      albedoImg.data[idx + 2] = Math.round(lerp(22, 32, t))
      albedoImg.data[idx + 3] = 255

      const bumpVal = Math.round(lerp(95, 195, t))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      // High matte roughness ~0.88 - 0.96
      const roughVal = Math.round(lerp(0.88, 0.96, 1 - weave * 0.6) * 255)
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
 * Dark matte slate-concrete stair tread texture (#212024 - #2B292E) with subtle aggregate speckle.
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
      const speckle = fine > 0.94 ? 0.85 : fine < 0.05 ? 0.15 : coarse * 0.55 + fine * 0.45

      // #212024 (33, 32, 36) to #2B292E (43, 41, 46)
      albedoImg.data[idx] = Math.round(lerp(33, 44, speckle))
      albedoImg.data[idx + 1] = Math.round(lerp(32, 42, speckle))
      albedoImg.data[idx + 2] = Math.round(lerp(36, 47, speckle))
      albedoImg.data[idx + 3] = 255

      const bumpVal = Math.round(lerp(110, 175, speckle))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      // Matte stone roughness ~0.75 - 0.88
      const roughVal = Math.round(lerp(0.75, 0.88, 1 - speckle * 0.5) * 255)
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
 * 512x512 soft-feathered tungsten V-cone light wash pointing upward.
 * Rotate plane Z by Math.PI to orient downward without flipping face winding.
 */
export function createSconceConeTexture(): THREE.CanvasTexture {
  if (sconceConeCache) return sconceConeCache

  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(size, size)

  const apexY = 0.94
  const halfAngleRad = (26 * Math.PI) / 180 // ~52 deg included cone
  const tanHalf = Math.tan(halfAngleRad)

  for (let py = 0; py < size; py++) {
    const ny = py / (size - 1) // 0 top, 1 bottom
    const dy = apexY - ny // > 0 above apex

    for (let px = 0; px < size; px++) {
      const nx = px / (size - 1)
      const dx = Math.abs(nx - 0.5)
      const idx = (py * size + px) * 4

      if (dy < -0.025) {
        img.data[idx] = 0
        img.data[idx + 1] = 0
        img.data[idx + 2] = 0
        img.data[idx + 3] = 0
        continue
      }

      const clampedDy = Math.max(0, dy)
      // Base aperture near sconce rim (~0.036) expanding at 26 deg half-angle
      const coneHalfWidth = 0.034 + clampedDy * tanHalf
      const radialNorm = dx / coneHalfWidth

      // Crisp beam core with feathered edge
      const angularMask = 1 - smoothstep(0.56, 1.04, radialNorm)
      // Soft apex origin blend right above the sconce cap
      const bottomMask = smoothstep(-0.018, 0.045, dy)
      // Natural quadratic vertical falloff reaching 0 well before top border
      const distNorm = Math.min(1, clampedDy / 0.88)
      const verticalFalloff = Math.pow(1 - distNorm, 2.25)
      // Extra margin guard so outer canvas edges are strictly 0
      const borderGuardX = 1 - smoothstep(0.41, 0.49, dx)
      const borderGuardY = smoothstep(0.03, 0.14, ny)

      const intensity = angularMask * bottomMask * verticalFalloff * borderGuardX * borderGuardY

      // Color gradient: bright #FFE2B0 (255, 226, 176) at apex -> warm #E08A38 (224, 138, 56) outward
      const colorShift = smoothstep(0.0, 0.58, clampedDy)
      const r = lerp(255, 224, colorShift)
      const g = lerp(226, 138, colorShift)
      const b = lerp(176, 56, colorShift)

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
    size * 0.04,
    size * 0.5,
    size * 0.5,
    size * 0.48,
  )
  gradient.addColorStop(0.0, 'rgba(255, 224, 173, 1.0)')
  gradient.addColorStop(0.32, 'rgba(255, 198, 120, 0.55)')
  gradient.addColorStop(0.7, 'rgba(224, 138, 56, 0.14)')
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
