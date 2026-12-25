import * as THREE from 'three'

const SAMPLE_W = 8
const SAMPLE_H = 4
const FALLBACK_SLATE = new THREE.Color('#18202E')

/**
 * Lightweight 8x4 offscreen RGB bounce-light sampler for live <video> or <canvas> screen sources.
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
        // Weight upper-center rows higher so horizon/sky drives auditorium bounce
        const rowWeight = y === 0 ? 1.15 : y === 1 ? 1.4 : y === 2 ? 1.1 : 0.7
        for (let x = 0; x < SAMPLE_W; x++) {
          const distFromCenter = Math.abs(x - (SAMPLE_W - 1) * 0.5)
          const colWeight = 1.3 - distFromCenter * 0.14
          const w = rowWeight * Math.max(0.55, colWeight)
          const idx = (y * SAMPLE_W + x) * 4
          sumR += data[idx] * w
          sumG += data[idx + 1] * w
          sumB += data[idx + 2] * w
          sumW += w
        }
      }

      if (sumW <= 0) return false

      const r = Math.min(1, sumR / (sumW * 255))
      const g = Math.min(1, sumG / (sumW * 255))
      const b = Math.min(1, sumB / (sumW * 255))

      outColor.setRGB(r, g, b)
      outColor.getHSL(this.hsl)

      // Mildly boost saturation (~1.18x) so projected hues read richly on burgundy leather
      const nextS = Math.min(1, this.hsl.s * 1.18)
      // Clamp min luminance so dark frames yield a gentle cool slate glow instead of dead black
      if (this.hsl.l < 0.08) {
        outColor.copy(FALLBACK_SLATE)
      } else {
        const nextL = Math.max(0.18, Math.min(0.68, this.hsl.l * 1.08))
        outColor.setHSL(this.hsl.h, nextS, nextL)
      }

      return true
    } catch {
      return false
    }
  }
}
