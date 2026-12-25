import type { SeatData } from '../../data/cinema'

interface ReclinerSeatProps {
  seat: SeatData
}

export function ReclinerSeat({ seat }: ReclinerSeatProps) {
  return <group name={`seat-${seat.id}-placeholder`} position={seat.position} />
}
