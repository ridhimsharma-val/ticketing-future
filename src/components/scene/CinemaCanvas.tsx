import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { AuditoriumShell } from './AuditoriumShell'
import { CameraRig } from './CameraRig'
import { MovieScreen } from './MovieScreen'
import { SeatingGrid } from './SeatingGrid'
import { WallSconces } from './WallSconces'

export function CinemaCanvas() {
  return (
    <div className="h-full w-full bg-[#070709]">
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 2]}
        camera={{ position: [0, 5.2, 10.8], fov: 45, near: 0.1, far: 100 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
      >
        <color attach="background" args={['#070709']} />
        <ambientLight intensity={0.35} color="#f7e8d8" />
        <directionalLight
          position={[2.5, 6.0, 2.0]}
          intensity={1.1}
          color="#ffd7a3"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-radius={3}
        />

        <AuditoriumShell />
        <WallSconces />
        <SeatingGrid />
        <MovieScreen />
        <CameraRig />
      </Canvas>
    </div>
  )
}
