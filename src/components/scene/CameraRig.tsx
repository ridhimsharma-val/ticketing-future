import { OrbitControls } from '@react-three/drei'

export function CameraRig() {
  return (
    <OrbitControls
      makeDefault
      enableDamping
      dampingFactor={0.07}
      target={[0, 1.5, -1.5]}
    />
  )
}
