import { OrbitControls } from '@react-three/drei'

export function CameraRig() {
  return (
    <OrbitControls
      makeDefault
      enableDamping
      dampingFactor={0.07}
      target={[0.2, 2.0, -3.2]}
      minDistance={1.0}
      maxDistance={16.5}
      maxPolarAngle={Math.PI * 0.85}
    />
  )
}
