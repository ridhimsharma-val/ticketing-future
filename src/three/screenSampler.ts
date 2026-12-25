import * as THREE from 'three'

/**
 * Screen luminance and dominant color sampler stub for Phase 4.
 */
export interface ScreenSample {
  color: THREE.Color
  intensity: number
}

export function createScreenSamplerPlaceholder(): ScreenSample {
  return {
    color: new THREE.Color('#1c1e26'),
    intensity: 0,
  }
}
