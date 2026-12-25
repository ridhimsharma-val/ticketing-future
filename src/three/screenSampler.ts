import * as THREE from 'three'

const SAMPLE_W = 8
const SAMPLE_H = 4
const FALLBACK_LOW = new THREE.Color('#1B222F')

/**
 * Lightweight 8x4 offscreen RGB bounce-light sampler for live <video> or <canvas> screen sources.
 * Boosts saturation mildly (~1.25x) so emerald & fiery orange read richly on burgundy leather,
 * caps peak brightness (~0.85) so bright golden-white frames don't bleach front rows,
 * and preserves a gentle floor (~0.14) during dark corridor shots.
 */
export class ScreenColorSampler {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D | null
  private hsl = { h: 0, s: 0, l: 0 }

  constructor() {
    this.canvas = document.createElement('canvas')
    this.canvas.width = SAMPLE_W
    this.canvas.height = SAMPLE_H
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })
  }

  sample(source: HTMLVideoElement | HTMLCanvasElement, outColor: THREE.Color): boolean {
    if (!this.ctx) return false

    if (source instanceof HTMLVideoElement) {
      if (source.readyState < 2 || source.videoWidth === 0 || source.videoHeight === 0) {
        return false
      }
    }

    try {
      this.ctx.drawImage(source, 0, 0, SAMPLE_W, SAMPLE_H)
      const data = this.ctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data

      let sumR = 0
      let sumG = 0
      let sumB = 0
      let sumW = 0

      for (let y = 0; y < SAMPLE_H; y++) {
        const rowWeight = y === 0 ? 1.15 : y === 1 ? 1.4 : y === 2 ? 1.15 : 0.72
        for (let x = 0; x < SAMPLE_W; x++) {
          const distFromCenter = Math.abs(x - (SAMPLE_W - 1) * 0.5)
          const colWeight = 1.32 - distFromCenter * 0.14
          const w = rowWeight * Math.max(0.55, colWeight)
          const idx = (y * SAMPLE_W + x) * 4
          sumR += data[idx] * w
          sumG += data[idx + 1] * w
          sumB += data[idx + 2] * w
          sumW += w
        }
      }

      if (sumW <= 0) return false

      let r = Math.min(1, sumR / (sumW * 255))
      let g = Math.min(1, sumG / (sumW * 255))
      let b = Math.min(1, sumB / (sumW * 255))

      outColor.setRGB(r, g, b)
      outColor.getHSL(this.hsl)

      if (this.hsl.l < 0.05) {
        outColor.copy(FALLBACK_LOW)
        return true
      }

      // Mild ~1.25x saturation boost so emerald green & fiery orange tint burgundy seats clearly
      const nextS = Math.min(1, this.hsl.s * 1.25)
      // Gentle floor (~0.14) for dark frames and capped upper luminance so bright shots stay sharp
      const nextL = Math.max(0.14, Math.min(0.62, this.hsl.l * 1.06))
      outColor.setHSL(this.hsl.h, nextS, nextL)

      // Cap peak RGB channel at ~0.85 equivalent so golden-white close-ups never bleach front rows
      r = outColor.r
      g = outColor.g
      b = outColor.b
      const maxChannel = Math.max(r, g, b)
      if (maxChannel > 0.85) {
        const scale = 0.85 / maxChannel
        outColor.setRGB(r * scale, g * scale, b * scale)
      }

      return true
    } catch {
      return false
    }
  }
}
