import { SEATS } from '../../data/cinema'
import { ReclinerSeat } from './ReclinerSeat'

export function SeatingGrid() {
  return (
    <group name="seating-grid-placeholder">
      {SEATS.map((seat) => (
        <ReclinerSeat key={seat.id} seat={seat} />
      ))}
    </group>
  )
}
