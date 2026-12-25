import { OrbitControls } from '@react-three/drei'

export function CameraRig() {
  return (
    <OrbitControls
      makeDefault
      enableDamping
      dampingFactor={0.07}
      target={[0, 1.35, -2.5]}
      minDistance={1.0}
      maxDistance={16.0}
      maxPolarAngle={Math.PI * 0.85}
    />
  )
}
