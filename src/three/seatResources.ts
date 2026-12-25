import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { createLeatherTextures } from './textures'

export interface SharedSeatGeometries {
  plinth: THREE.BoxGeometry
  riserSkirt: THREE.BoxGeometry
  plinthTrim: THREE.BoxGeometry
  armrestBody: RoundedBoxGeometry
  armrestPad: RoundedBoxGeometry
  cupWell: THREE.CylinderGeometry
  cupRing: THREE.TorusGeometry
  reclineButton: RoundedBoxGeometry
  seatPan: RoundedBoxGeometry
  thighBolster: RoundedBoxGeometry
  legRest: RoundedBoxGeometry
  lumbarPillow: RoundedBoxGeometry
  midBackPillow: RoundedBoxGeometry
  upperBackPillow: RoundedBoxGeometry
  headrestPillow: RoundedBoxGeometry
  hSeam: THREE.BoxGeometry
  rearShell: RoundedBoxGeometry
  rearKickpanel: RoundedBoxGeometry
  rearTrim: THREE.BoxGeometry
}

export interface SharedSeatMaterials {
  metalBase: THREE.MeshStandardMaterial
  armrestShell: THREE.MeshStandardMaterial
  armrestPad: THREE.MeshStandardMaterial
  cupWell: THREE.MeshStandardMaterial
  brassTrim: THREE.MeshStandardMaterial
  rearBronzeTrim: THREE.MeshStandardMaterial
  reclineBtn: THREE.MeshStandardMaterial
  seamDark: THREE.MeshStandardMaterial
  kickpanel: THREE.MeshStandardMaterial
}

let cachedGeoms: SharedSeatGeometries | null = null
let cachedMats: SharedSeatMaterials | null = null

export function getSharedSeatGeometries(): SharedSeatGeometries {
  if (cachedGeoms) return cachedGeoms

  cachedGeoms = {
    plinth: new THREE.BoxGeometry(0.66, 0.036, 0.62),
    riserSkirt: new THREE.BoxGeometry(0.5, 0.25, 0.48),
    plinthTrim: new THREE.BoxGeometry(0.52, 0.018, 0.02),
    armrestBody: new RoundedBoxGeometry(0.17, 0.6, 0.72, 3, 0.028),
    armrestPad: new RoundedBoxGeometry(0.155, 0.042, 0.42, 3, 0.018),
    cupWell: new THREE.CylinderGeometry(0.036, 0.033, 0.018, 20),
    cupRing: new THREE.TorusGeometry(0.04, 0.0055, 10, 24),
    reclineButton: new RoundedBoxGeometry(0.012, 0.028, 0.068, 2, 0.006),
    seatPan: new RoundedBoxGeometry(0.54, 0.195, 0.56, 4, 0.06),
    thighBolster: new RoundedBoxGeometry(0.53, 0.13, 0.165, 4, 0.056),
    legRest: new RoundedBoxGeometry(0.52, 0.28, 0.115, 3, 0.044),
    lumbarPillow: new RoundedBoxGeometry(0.535, 0.145, 0.185, 4, 0.062),
    midBackPillow: new RoundedBoxGeometry(0.538, 0.16, 0.176, 4, 0.066),
    upperBackPillow: new RoundedBoxGeometry(0.54, 0.162, 0.172, 4, 0.066),
    headrestPillow: new RoundedBoxGeometry(0.528, 0.185, 0.194, 4, 0.078),
    hSeam: new THREE.BoxGeometry(0.49, 0.012, 0.028),
    rearShell: new RoundedBoxGeometry(0.56, 0.7, 0.085, 3, 0.036),
    rearKickpanel: new RoundedBoxGeometry(0.49, 0.36, 0.03, 2, 0.012),
    rearTrim: new THREE.BoxGeometry(0.48, 0.012, 0.012),
  }
  return cachedGeoms
}

export function getSharedSeatMaterials(): SharedSeatMaterials {
  if (cachedMats) return cachedMats
  const leatherTex = createLeatherTextures()

  cachedMats = {
    metalBase: new THREE.MeshStandardMaterial({
      color: '#18161A',
      metalness: 0.65,
      roughness: 0.45,
    }),
    armrestShell: new THREE.MeshStandardMaterial({
      color: '#232026',
      roughness: 0.56,
      metalness: 0.14,
    }),
    armrestPad: new THREE.MeshStandardMaterial({
      color: '#28232B',
      bumpMap: leatherTex.bumpMap,
      bumpScale: 0.0055,
      roughnessMap: leatherTex.roughnessMap,
      roughness: 0.72,
      metalness: 0.12,
    }),
    cupWell: new THREE.MeshStandardMaterial({
      color: '#0D0C0F',
      roughness: 0.85,
      metalness: 0.2,
    }),
    brassTrim: new THREE.MeshStandardMaterial({
      color: '#B59460',
      metalness: 0.85,
      roughness: 0.28,
    }),
    rearBronzeTrim: new THREE.MeshStandardMaterial({
      color: '#4A3B2C',
      metalness: 0.45,
      roughness: 0.55,
    }),
    reclineBtn: new THREE.MeshStandardMaterial({
      color: '#8D8782',
      metalness: 0.86,
      roughness: 0.24,
    }),
    seamDark: new THREE.MeshStandardMaterial({
      color: '#14070A',
      roughness: 0.94,
      metalness: 0.02,
    }),
    kickpanel: new THREE.MeshStandardMaterial({
      color: '#1D1A20',
      roughness: 0.78,
      metalness: 0.14,
    }),
  }
  return cachedMats
}

/**
 * Clean disposal helper for shared recliner geometries & static materials on full scene teardown.
 */
export function disposeSharedSeatResources(): void {
  if (cachedGeoms) {
    for (const geom of Object.values(cachedGeoms)) {
      geom.dispose()
    }
    cachedGeoms = null
  }
  if (cachedMats) {
    for (const mat of Object.values(cachedMats)) {
      mat.dispose()
    }
    cachedMats = null
  }
}
