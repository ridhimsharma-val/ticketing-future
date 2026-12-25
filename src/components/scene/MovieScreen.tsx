import { ROOM } from '../../data/cinema'

export function MovieScreen() {
  const screenZ = ROOM.screenZ - ROOM.screenRecessDepth + 0.02 // -8.06m inside proscenium alcove

  return (
    <group name="movie-screen-placeholder" position={[0, ROOM.screenCenterY, screenZ]}>
      {/* Thin matte-black shadow gap border (0.08m around screen) */}
      <mesh position={[0, 0, -0.01]}>
        <planeGeometry args={[ROOM.screenWidth + 0.16, ROOM.screenHeight + 0.16]} />
        <meshStandardMaterial color="#050507" roughness={0.98} metalness={0} />
      </mesh>

      {/* Blank matte-white micro-perforated cinema projection screen */}
      <mesh receiveShadow>
        <planeGeometry args={[ROOM.screenWidth, ROOM.screenHeight]} />
        <meshStandardMaterial color="#EAE7E2" roughness={0.92} metalness={0.0} />
      </mesh>
    </group>
  )
}
