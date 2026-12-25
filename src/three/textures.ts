import * as THREE from 'three'

export interface PBRTextureSet {
  map: THREE.CanvasTexture
  bumpMap: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
}

export interface LeatherTextureSet {
  map: THREE.CanvasTexture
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
let walnutCache: PBRTextureSet | null = null
let seatContactAOCache: THREE.CanvasTexture | null = null
let sconceConeCache: THREE.CanvasTexture | null = null
let downlightHaloCache: THREE.CanvasTexture | null = null
let stairWashCache: THREE.CanvasTexture | null = null
let linenAcousticCache: PBRTextureSet | null = null
const rowMarkerCache = new Map<string, THREE.CanvasTexture>()

function buildFlutedCanvases() {
  if (flutedBaseCanvases) return flutedBaseCanvases

  const width = 512
  const height = 512
  const flutesPerTile = 16
  const flutePeriod = width / flutesPerTile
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
      const localU = (x % flutePeriod) / flutePeriod

      let profile = 0
      if (localU >= grooveRatio * 0.5 && localU <= 1 - grooveRatio * 0.5) {
        const slatU = (localU - grooveRatio * 0.5) / (1 - grooveRatio)
        const centered = slatU * 2 - 1
        profile = Math.sqrt(Math.max(0, 1 - centered * centered))
      }

      const microNoise = (deterministicHash(x, y) - 0.5) * 4.0
      const subtleFiber = Math.sin(y * 0.22 + x * 0.05) * 1.4

      // Deeper rich espresso-charcoal slat contrast with satin peak catchlights
      const peakR = 56 + verticalGrain * 1.4
      const peakG = 51 + verticalGrain * 1.3
      const peakB = 60 + verticalGrain * 1.5
      const r = Math.max(14, Math.min(255, Math.round(lerp(20, peakR, profile) + microNoise)))
      const g = Math.max(12, Math.min(255, Math.round(lerp(18, peakG, profile) + microNoise)))
      const b = Math.max(16, Math.min(255, Math.round(lerp(23, peakB, profile) + microNoise)))

      albedoImg.data[idx] = r
      albedoImg.data[idx + 1] = g
      albedoImg.data[idx + 2] = b
      albedoImg.data[idx + 3] = 255

      const bumpVal = Math.max(0, Math.min(255, Math.round(profile * 248 + subtleFiber)))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      // Roughness: satin 0.58 peaks catching warm grazing tungsten, 0.94 deep grooves
      const roughVal = Math.round(lerp(0.94, 0.58, profile) * 255 + microNoise * 0.7)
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
 * Refined dark obsidian-espresso herringbone / geometric micro-weave wool theatre carpet (#1E1A20 - #2C262E).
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

  const chevronPeriod = 32
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4

      // Subtle alternating herringbone twill diagonals
      const colBand = Math.floor(x / chevronPeriod) % 2
      const diag = colBand === 0 ? x + y : x - y + 512
      const twill = Math.sin((diag / 4) * Math.PI) * 0.5 + 0.5
      // Faint geometric diamond band modulation
      const bandSeam = (x % chevronPeriod) < 2 ? 0.86 : 1.0
      const fiber = deterministicHash(x, y)
      const tuft = deterministicHash(Math.floor(x / 2), Math.floor(y / 2))

      const t = Math.max(
        0,
        Math.min(1, (twill * 0.52 + fiber * 0.28 + tuft * 0.2) * bandSeam),
      )

      // Obsidian-espresso wool (#1E1A20 = 30,26,32 -> #2C262E = 44,38,46)
      albedoImg.data[idx] = Math.round(lerp(28, 46, t))
      albedoImg.data[idx + 1] = Math.round(lerp(24, 40, t))
      albedoImg.data[idx + 2] = Math.round(lerp(30, 48, t))
      albedoImg.data[idx + 3] = 255

      const bumpVal = Math.round(lerp(48, 224, t))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      // Matte wool roughness ~0.86 - 0.96
      const roughVal = Math.round(lerp(0.96, 0.86, twill) * 255)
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
 * Upgraded 512x512 full-grain Poltrona Frau leather texture set:
 * - map (SRGBColorSpace): subtle perimeter AO darkening + double-needle saddle-stitch seam lines
 * - bumpMap (NoColorSpace): multi-scale pebble pores + subtle edge tension wrinkles + micro-stitch dots
 * - roughnessMap (NoColorSpace): 0.34-0.44 on raised crowns -> 0.62-0.74 inside creased seams & edges
 */
export function createLeatherTextures(): LeatherTextureSet {
  if (leatherCache) return leatherCache

  const size = 512
  const cells = 46

  const mapCanvas = document.createElement('canvas')
  mapCanvas.width = size
  mapCanvas.height = size
  const mapCtx = mapCanvas.getContext('2d')!
  const mapImg = mapCtx.createImageData(size, size)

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
    const v = py / (size - 1)
    const fy = v * cells
    const cy = Math.floor(fy)

    // Distance to horizontal borders for plush AO + double-needle saddle-stitch lines
    const edgeV = Math.min(v, 1 - v)
    const stitchRowA = Math.abs(edgeV - 0.085) < 0.0045
    const stitchRowB = Math.abs(edgeV - 0.112) < 0.0045

    for (let px = 0; px < size; px++) {
      const u = px / (size - 1)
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

      // Fine organic pebble dome
      const edge = Math.min(1, (d2 - d1) * 2.35)
      const pebble = smoothstep(0.0, 0.78, edge)

      // Subtle radiating tension wrinkles near cushion outer borders
      const edgeU = Math.min(u, 1 - u)
      const borderProx = 1 - smoothstep(0.0, 0.24, Math.min(edgeU, edgeV))
      const wrinkle =
        Math.sin(u * Math.PI * 2 * 18 + Math.sin(v * Math.PI * 5) * 1.6) *
        Math.cos(v * Math.PI * 2 * 10 + Math.sin(u * Math.PI * 4) * 1.2) *
        borderProx *
        0.16

      // Fine micro-stitching dashed dots along the double-needle rows
      const dashPhase = (px % 10)
      const isStitchDot = (stitchRowA || stitchRowB) && dashPhase >= 2 && dashPhase <= 6 && edgeU > 0.04
      const seamGroove =
        Math.abs(edgeV - 0.0985) < 0.005 && edgeU > 0.03 ? 1.0 : 0.0

      const fineGrain = (deterministicHash(px * 1.1, py * 1.1) - 0.5) * 0.08
      const hBase = pebble * 0.8 + 0.14 + wrinkle + fineGrain
      const h = Math.max(
        0,
        Math.min(1, isStitchDot ? 0.94 : seamGroove > 0 ? 0.1 : hBase),
      )

      const idx = (py * size + px) * 4

      // Perimeter AO shading (neutral bright center -> softly darkened pillow seams)
      const aoU = smoothstep(0.0, 0.19, edgeU)
      const aoV = smoothstep(0.0, 0.22, edgeV)
      const ao = lerp(0.66, 1.0, Math.min(1, aoU * 0.48 + aoV * 0.52 + aoU * aoV * 0.25))
      const subtleMicro = lerp(0.95, 1.03, pebble)
      let shade = ao * subtleMicro
      if (seamGroove > 0) shade *= 0.72
      if (isStitchDot) shade *= 0.88

      const cVal = Math.max(115, Math.min(255, Math.round(shade * 252)))
      mapImg.data[idx] = cVal
      mapImg.data[idx + 1] = Math.round(cVal * 0.97)
      mapImg.data[idx + 2] = Math.round(cVal * 0.96)
      mapImg.data[idx + 3] = 255

      const bumpVal = Math.round(lerp(24, 248, h))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      // Roughness: 0.34-0.44 on raised crowns -> 0.62-0.74 inside seams & stitched borders
      const edgeRoughShift = borderProx * 0.12
      const baseRough = lerp(0.64, 0.36, pebble) + edgeRoughShift
      const roughClamped = Math.max(
        0.34,
        Math.min(0.74, seamGroove > 0 || isStitchDot ? 0.72 : baseRough),
      )
      const roughVal = Math.round(roughClamped * 255)
      roughImg.data[idx] = roughVal
      roughImg.data[idx + 1] = roughVal
      roughImg.data[idx + 2] = roughVal
      roughImg.data[idx + 3] = 255
    }
  }

  mapCtx.putImageData(mapImg, 0, 0)
  bumpCtx.putImageData(bumpImg, 0, 0)
  roughCtx.putImageData(roughImg, 0, 0)

  leatherCache = {
    map: configureTexture(
      mapCanvas,
      THREE.SRGBColorSpace,
      1,
      1,
      THREE.ClampToEdgeWrapping,
      THREE.ClampToEdgeWrapping,
    ),
    bumpMap: configureTexture(
      bumpCanvas,
      THREE.NoColorSpace,
      1,
      1,
      THREE.ClampToEdgeWrapping,
      THREE.ClampToEdgeWrapping,
    ),
    roughnessMap: configureTexture(
      roughCanvas,
      THREE.NoColorSpace,
      1,
      1,
      THREE.ClampToEdgeWrapping,
      THREE.ClampToEdgeWrapping,
    ),
  }
  return leatherCache
}

/**
 * Rich dark smoked European walnut veneer (#2C1E17 - #463024) with satin lacquer roughness (0.38-0.52).
 */
export function createWalnutVeneerTextures(): PBRTextureSet {
  if (walnutCache) return walnutCache

  const size = 512
  const mapCanvas = document.createElement('canvas')
  mapCanvas.width = size
  mapCanvas.height = size
  const mapCtx = mapCanvas.getContext('2d')!
  const mapImg = mapCtx.createImageData(size, size)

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

  for (let py = 0; py < size; py++) {
    const v = py / size
    for (let px = 0; px < size; px++) {
      const u = px / size
      const idx = (py * size + px) * 4

      // Longitudinal fine flowing wood fibers along vertical/horizontal axis
      const warp =
        Math.sin(v * Math.PI * 2 * 2 + u * Math.PI * 2) * 0.14 +
        Math.sin(v * Math.PI * 2 * 5 - u * Math.PI * 4) * 0.045
      const ring = Math.sin((u + warp) * Math.PI * 2 * 14) * 0.5 + 0.5
      const fineFiber = Math.sin((u + warp * 0.3) * Math.PI * 2 * 58) * 0.5 + 0.5
      const pore = deterministicHash(px, Math.floor(py / 4)) > 0.91 ? 0.18 : 1.0
      const noise = (deterministicHash(px, py) - 0.5) * 0.06

      const t = Math.max(
        0,
        Math.min(1, (ring * 0.58 + fineFiber * 0.32 + 0.1 + noise) * pore),
      )

      // #2C1E17 (44, 30, 23) to #463024 (70, 48, 36)
      mapImg.data[idx] = Math.round(lerp(42, 74, t))
      mapImg.data[idx + 1] = Math.round(lerp(28, 50, t))
      mapImg.data[idx + 2] = Math.round(lerp(21, 38, t))
      mapImg.data[idx + 3] = 255

      const bumpVal = Math.round(lerp(70, 210, t))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      // Satin-lacquered walnut roughness ~0.38 - 0.52
      const roughVal = Math.round(lerp(0.52, 0.38, t) * 255)
      roughImg.data[idx] = roughVal
      roughImg.data[idx + 1] = roughVal
      roughImg.data[idx + 2] = roughVal
      roughImg.data[idx + 3] = 255
    }
  }

  mapCtx.putImageData(mapImg, 0, 0)
  bumpCtx.putImageData(bumpImg, 0, 0)
  roughCtx.putImageData(roughImg, 0, 0)

  walnutCache = {
    map: configureTexture(mapCanvas, THREE.SRGBColorSpace, 1, 1),
    bumpMap: configureTexture(bumpCanvas, THREE.NoColorSpace, 1, 1),
    roughnessMap: configureTexture(roughCanvas, THREE.NoColorSpace, 1, 1),
  }
  return walnutCache
}

/**
 * 256x256 soft dark radial-rounded ambient-occlusion contact footprint under each recliner.
 */
export function createSeatContactAOTexture(): THREE.CanvasTexture {
  if (seatContactAOCache) return seatContactAOCache

  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(size, size)

  for (let py = 0; py < size; py++) {
    const ny = (py / (size - 1)) * 2 - 1
    for (let px = 0; px < size; px++) {
      const nx = (px / (size - 1)) * 2 - 1
      const idx = (py * size + px) * 4

      // Soft rounded-rectangle signed distance footprint
      const bx = 0.62
      const by = 0.62
      const r = 0.24
      const qx = Math.max(Math.abs(nx) - bx + r, 0)
      const qy = Math.max(Math.abs(ny) - by + r, 0)
      const sdf = Math.hypot(qx, qy) - r

      const alpha = (1 - smoothstep(-0.08, 0.34, sdf)) * 0.68
      img.data[idx] = 0
      img.data[idx + 1] = 0
      img.data[idx + 2] = 0
      img.data[idx + 3] = Math.round(alpha * 255)
    }
  }

  ctx.putImageData(img, 0, 0)

  seatContactAOCache = configureTexture(
    canvas,
    THREE.NoColorSpace,
    1,
    1,
    THREE.ClampToEdgeWrapping,
    THREE.ClampToEdgeWrapping,
  )
  return seatContactAOCache
}

/**
 * 512x512 crisp architectural tungsten V-cone wash (~52 deg fan) pointing upward.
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
  const halfAngleRad = (26 * Math.PI) / 180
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
 * 128x128 soft vertical warm amber wash gradient brightest along top lip fading to transparent.
 */
export function createStairWashTexture(): THREE.CanvasTexture {
  if (stairWashCache) return stairWashCache

  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createLinearGradient(0, 0, 0, size)
  grad.addColorStop(0.0, 'rgba(255, 190, 110, 0.48)')
  grad.addColorStop(0.32, 'rgba(232, 162, 86, 0.22)')
  grad.addColorStop(0.75, 'rgba(196, 116, 48, 0.05)')
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)')

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  stairWashCache = configureTexture(
    canvas,
    THREE.SRGBColorSpace,
    1,
    1,
    THREE.ClampToEdgeWrapping,
    THREE.ClampToEdgeWrapping,
  )
  return stairWashCache
}

/**
 * 256x256 fine woven dark charcoal-slate acoustic linen fabric (#232028 - #2F2B35, matte ~0.92).
 */
export function createLinenAcousticTexture(repeatX = 3, repeatY = 5): PBRTextureSet {
  if (linenAcousticCache) return linenAcousticCache

  const size = 256
  const mapCanvas = document.createElement('canvas')
  mapCanvas.width = size
  mapCanvas.height = size
  const mapCtx = mapCanvas.getContext('2d')!
  const mapImg = mapCtx.createImageData(size, size)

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
      const warp = Math.sin((x / 2.2) * Math.PI) * 0.5 + 0.5
      const weft = Math.sin((y / 2.2) * Math.PI) * 0.5 + 0.5
      const slub = (deterministicHash(Math.floor(x / 12), y) - 0.5) * 0.16
      const grain = (deterministicHash(x, y) - 0.5) * 0.1
      const t = Math.max(0, Math.min(1, warp * 0.42 + weft * 0.42 + 0.16 + slub + grain))

      // #232028 (35,32,40) -> #2F2B35 (47,43,53)
      mapImg.data[idx] = Math.round(lerp(35, 48, t))
      mapImg.data[idx + 1] = Math.round(lerp(32, 44, t))
      mapImg.data[idx + 2] = Math.round(lerp(40, 54, t))
      mapImg.data[idx + 3] = 255

      const bumpVal = Math.round(lerp(80, 200, t))
      bumpImg.data[idx] = bumpVal
      bumpImg.data[idx + 1] = bumpVal
      bumpImg.data[idx + 2] = bumpVal
      bumpImg.data[idx + 3] = 255

      const roughVal = Math.round(lerp(0.89, 0.95, 1 - t * 0.5) * 255)
      roughImg.data[idx] = roughVal
      roughImg.data[idx + 1] = roughVal
      roughImg.data[idx + 2] = roughVal
      roughImg.data[idx + 3] = 255
    }
  }

  mapCtx.putImageData(mapImg, 0, 0)
  bumpCtx.putImageData(bumpImg, 0, 0)
  roughCtx.putImageData(roughImg, 0, 0)

  linenAcousticCache = {
    map: configureTexture(mapCanvas, THREE.SRGBColorSpace, repeatX, repeatY),
    bumpMap: configureTexture(bumpCanvas, THREE.NoColorSpace, repeatX, repeatY),
    roughnessMap: configureTexture(roughCanvas, THREE.NoColorSpace, repeatX, repeatY),
  }
  return linenAcousticCache
}

/**
 * Tiny cached brushed champagne-brass row plaque texture (A - I) on matte black.
 */
export function createRowMarkerTexture(letter: string): THREE.CanvasTexture {
  const existing = rowMarkerCache.get(letter)
  if (existing) return existing

  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#141217'
  ctx.fillRect(0, 0, size, size)

  // Hairline brushed champagne-brass border
  ctx.strokeStyle = 'rgba(199, 167, 112, 0.52)'
  ctx.lineWidth = 4
  ctx.strokeRect(10, 10, size - 20, size - 20)

  ctx.fillStyle = '#D4B782'
  ctx.font = '600 66px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(letter.toUpperCase(), size * 0.5, size * 0.53)

  const tex = configureTexture(
    canvas,
    THREE.SRGBColorSpace,
    1,
    1,
    THREE.ClampToEdgeWrapping,
    THREE.ClampToEdgeWrapping,
  )
  rowMarkerCache.set(letter, tex)
  return tex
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
    leatherCache.map.dispose()
    leatherCache.bumpMap.dispose()
    leatherCache.roughnessMap.dispose()
    leatherCache = null
  }
  if (walnutCache) {
    walnutCache.map.dispose()
    walnutCache.bumpMap.dispose()
    walnutCache.roughnessMap.dispose()
    walnutCache = null
  }
  if (seatContactAOCache) {
    seatContactAOCache.dispose()
    seatContactAOCache = null
  }
  if (sconceConeCache) {
    sconceConeCache.dispose()
    sconceConeCache = null
  }
  if (downlightHaloCache) {
    downlightHaloCache.dispose()
    downlightHaloCache = null
  }
  if (stairWashCache) {
    stairWashCache.dispose()
    stairWashCache = null
  }
  if (linenAcousticCache) {
    linenAcousticCache.map.dispose()
    linenAcousticCache.bumpMap.dispose()
    linenAcousticCache.roughnessMap.dispose()
    linenAcousticCache = null
  }
  for (const tex of rowMarkerCache.values()) {
    tex.dispose()
  }
  rowMarkerCache.clear()
  flutedBaseCanvases = null
}
