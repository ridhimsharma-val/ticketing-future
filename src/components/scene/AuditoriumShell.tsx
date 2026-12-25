import { ROOM } from '../../data/cinema'

export function AuditoriumShell() {
  return (
    <group name="auditorium-shell-placeholder">
      <mesh position={[0, -0.05, 1.0]} receiveShadow>
        <boxGeometry args={[ROOM.width, 0.1, ROOM.backWallZ - ROOM.screenZ]} />
        <meshStandardMaterial color="#121014" roughness={0.92} />
      </mesh>
    </group>
  )
}
