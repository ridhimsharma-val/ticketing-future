import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  createLeatherTextures,
  createSeatContactAOTexture,
  createWalnutVeneerTextures,
} from './textures'

export interface SharedSeatGeometries {
  contactAO: THREE.PlaneGeometry
  plinth: THREE.BoxGeometry
  plinthKickband: THREE.BoxGeometry
  riserSkirt: THREE.BoxGeometry
  armrestBody: RoundedBoxGeometry
  armrestPad: RoundedBoxGeometry
  armrestFrontWalnut: THREE.BoxGeometry
  armrestSideWalnut: RoundedBoxGeometry
  armrestSideRail: THREE.BoxGeometry
  cupTrayPlate: THREE.ExtrudeGeometry
  cupWell: THREE.CylinderGeometry
  cupFelt: THREE.CircleGeometry
  cupLip: THREE.TorusGeometry
  reclineSwitch: RoundedBoxGeometry
  courtesyPin: THREE.BoxGeometry
  seatPan: RoundedBoxGeometry
  thighBolster: RoundedBoxGeometry
  frontApronRail: THREE.BoxGeometry
  legRest: RoundedBoxGeometry
  legRestGusset: THREE.BoxGeometry
  lumbarPillow: RoundedBoxGeometry
  midBackPillow: RoundedBoxGeometry
  upperBackPillow: RoundedBoxGeometry
  headrestPillow: RoundedBoxGeometry
  pipedSeamCord: THREE.CylinderGeometry
  sideWingBolster: RoundedBoxGeometry
  rearFlange: RoundedBoxGeometry
  rearWalnutShell: RoundedBoxGeometry
  rearBrassSeam: THREE.BoxGeometry
  rearBrassBadge: THREE.BoxGeometry
}

export interface SharedSeatMaterials {
  contactAO: THREE.MeshBasicMaterial
  steelPlinth: THREE.MeshStandardMaterial
  champagneBrass: THREE.MeshStandardMaterial
  darkBronze: THREE.MeshStandardMaterial
  obsidianLeather: THREE.MeshStandardMaterial
  walnutVeneer: THREE.MeshStandardMaterial
  cupWell: THREE.MeshStandardMaterial
  cupFelt: THREE.MeshStandardMaterial
  pipedSeam: THREE.MeshStandardMaterial
  courtesyPin: THREE.MeshStandardMaterial
  rearBadgeBrass: THREE.MeshStandardMaterial
}

let cachedGeoms: SharedSeatGeometries | null = null
let cachedMats: SharedSeatMaterials | null = null

function createStadiumPlateGeometry(): THREE.ExtrudeGeometry {
  const halfW = 0.058
  const halfStraight = 0.058
  const holeRadius = 0.0375
  const shape = new THREE.Shape()
  shape.absarc(0, halfStraight, halfW, 0, Math.PI, false)
  shape.absarc(0, -halfStraight, halfW, Math.PI, Math.PI * 2, false)
  shape.closePath()

  // Cut 2 real circular holes so dark anodized wells recess cleanly with zero z-fighting
  const holeFront = new THREE.Path()
  holeFront.absarc(0, halfStraight, holeRadius, 0, Math.PI * 2, true)
  shape.holes.push(holeFront)

  const holeRear = new THREE.Path()
  holeRear.absarc(0, -halfStraight, holeRadius, 0, Math.PI * 2, true)
  shape.holes.push(holeRear)

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 24,
  })
  geom.rotateX(-Math.PI * 0.5)
  geom.center()
  return geom
}

export function getSharedSeatGeometries(): SharedSeatGeometries {
  if (cachedGeoms) return cachedGeoms

  cachedGeoms = {
    contactAO: new THREE.PlaneGeometry(0.96, 0.98),
    plinth: new THREE.BoxGeometry(0.64, 0.036, 0.6),
    plinthKickband: new THREE.BoxGeometry(0.654, 0.014, 0.614),
    riserSkirt: new THREE.BoxGeometry(0.48, 0.25, 0.46),
    armrestBody: new RoundedBoxGeometry(0.162, 0.58, 0.72, 4, 0.032),
    armrestPad: new RoundedBoxGeometry(0.15, 0.048, 0.41, 4, 0.022),
    armrestFrontWalnut: new THREE.BoxGeometry(0.128, 0.44, 0.016),
    armrestSideWalnut: new RoundedBoxGeometry(0.014, 0.3, 0.5, 2, 0.006),
    armrestSideRail: new THREE.BoxGeometry(0.008, 0.012, 0.46),
    cupTrayPlate: createStadiumPlateGeometry(),
    cupWell: new THREE.CylinderGeometry(0.037, 0.035, 0.018, 22, 1, true),
    cupFelt: new THREE.CircleGeometry(0.036, 20),
    cupLip: new THREE.TorusGeometry(0.0385, 0.003, 10, 24),
    reclineSwitch: new RoundedBoxGeometry(0.009, 0.018, 0.026, 2, 0.004),
    courtesyPin: new THREE.BoxGeometry(0.008, 0.014, 0.034),
    seatPan: new RoundedBoxGeometry(0.54, 0.195, 0.54, 5, 0.064),
    thighBolster: new RoundedBoxGeometry(0.535, 0.142, 0.175, 5, 0.062),
    frontApronRail: new THREE.BoxGeometry(0.5, 0.028, 0.036),
    legRest: new RoundedBoxGeometry(0.515, 0.275, 0.118, 4, 0.048),
    legRestGusset: new THREE.BoxGeometry(0.02, 0.22, 0.1),
    // 4 differentiated tapered ergonomic pillows
    lumbarPillow: new RoundedBoxGeometry(0.52, 0.145, 0.185, 5, 0.064),
    midBackPillow: new RoundedBoxGeometry(0.53, 0.162, 0.172, 5, 0.068),
    upperBackPillow: new RoundedBoxGeometry(0.54, 0.166, 0.178, 5, 0.07),
    headrestPillow: new RoundedBoxGeometry(0.48, 0.186, 0.198, 5, 0.082),
    pipedSeamCord: new THREE.CylinderGeometry(0.007, 0.007, 0.49, 10),
    sideWingBolster: new RoundedBoxGeometry(0.082, 0.49, 0.165, 4, 0.038),
    rearFlange: new RoundedBoxGeometry(0.568, 0.71, 0.075, 4, 0.038),
    rearWalnutShell: new RoundedBoxGeometry(0.5, 0.58, 0.034, 3, 0.016),
    rearBrassSeam: new THREE.BoxGeometry(0.46, 0.009, 0.012),
    rearBrassBadge: new THREE.BoxGeometry(0.085, 0.018, 0.005),
  }
  return cachedGeoms
}

export function getSharedSeatMaterials(): SharedSeatMaterials {
  if (cachedMats) return cachedMats
  const leatherTex = createLeatherTextures()
  const walnutTex = createWalnutVeneerTextures()
  const contactAOTex = createSeatContactAOTexture()

  cachedMats = {
    contactAO: new THREE.MeshBasicMaterial({
      map: contactAOTex,
      transparent: true,
      depthWrite: false,
    }),
    steelPlinth: new THREE.MeshStandardMaterial({
      color: '#141317',
      metalness: 0.72,
      roughness: 0.42,
    }),
    champagneBrass: new THREE.MeshStandardMaterial({
      color: '#C5A46D',
      metalness: 0.88,
      roughness: 0.26,
      envMapIntensity: 1.25,
    }),
    darkBronze: new THREE.MeshStandardMaterial({
      color: '#46382C',
      metalness: 0.62,
      roughness: 0.46,
    }),
    obsidianLeather: new THREE.MeshStandardMaterial({
      color: '#1F1C22',
      bumpMap: leatherTex.bumpMap,
      bumpScale: 0.005,
      roughnessMap: leatherTex.roughnessMap,
      roughness: 0.78,
      metalness: 0.1,
      envMapIntensity: 1.15,
    }),
    walnutVeneer: new THREE.MeshStandardMaterial({
      map: walnutTex.map,
      bumpMap: walnutTex.bumpMap,
      bumpScale: 0.006,
      roughnessMap: walnutTex.roughnessMap,
      roughness: 0.9,
      metalness: 0.08,
      envMapIntensity: 1.25,
    }),
    cupWell: new THREE.MeshStandardMaterial({
      color: '#0B0A0D',
      metalness: 0.45,
      roughness: 0.55,
      side: THREE.BackSide,
    }),
    cupFelt: new THREE.MeshStandardMaterial({
      color: '#161419',
      roughness: 0.95,
      metalness: 0.02,
    }),
    pipedSeam: new THREE.MeshStandardMaterial({
      color: '#18090C',
      roughness: 0.88,
      metalness: 0.04,
    }),
    courtesyPin: new THREE.MeshStandardMaterial({
      color: '#D9A86C',
      emissive: '#D9A86C',
      emissiveIntensity: 0.45,
      roughness: 0.35,
    }),
    rearBadgeBrass: new THREE.MeshStandardMaterial({
      color: '#7C6546',
      metalness: 0.68,
      roughness: 0.42,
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
