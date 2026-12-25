import { ROOM } from '../../data/cinema'

export function MovieScreen() {
  return (
    <mesh
      name="movie-screen-placeholder"
      position={[0, ROOM.screenCenterY, ROOM.screenZ]}
    >
      <planeGeometry args={[ROOM.screenWidth, ROOM.screenHeight]} />
      <meshStandardMaterial color="#181920" roughness={0.85} />
    </mesh>
  )
}
