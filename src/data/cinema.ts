export type SeatTier = 'front' | 'executive'
export type HighlightedTier = 'all' | SeatTier
export type ViewMode = 'overview' | 'seat'

export interface CinemaMeta {
  brand: string
  screenLabel: string
  movieTitle: string
  format: string
  showtime: string
  runtime: string
  videoUrl: string
}

export interface RowConfig {
  row: string
  tier: SeatTier
  price: number
  platformZStart: number
  platformZEnd: number
  floorY: number
  seatZ: number
}

export interface SeatData {
  id: string
  row: string
  col: number
  tier: SeatTier
  price: number
  position: [number, number, number]
  booked: boolean
}

export const CINEMA_META: CinemaMeta = {
  brand: 'Atelier Cinema',
  screenLabel: 'Noir Screen 01',
  movieTitle: 'Solstice',
  format: '4K Laser · Dolby Atmos',
  showtime: 'Today · 8:30 PM',
  runtime: '2h 14m',
  videoUrl: '/videos/trailer.mp4',
}

export const ROOM = {
  width: 10.0,
  halfWidth: 5.0,
  screenZ: -7.6,
  backWallZ: 9.6,
  ceilingY: 6.2,
  screenWidth: 7.4,
  screenHeight: 3.3,
  screenCenterY: 2.85,
  screenRecessDepth: 0.48,
  seatBlockHalfWidth: 3.78,
  aisleWidth: 1.22,
  seatPitchX: 0.92,
  seatCountPerRow: 8,
} as const

export const CROSS_AISLE = {
  zStart: -0.24,
  zEnd: 1.06,
  floorY: 0.72,
} as const

export const BACK_WALL_MARGIN = {
  zStart: 8.86,
  zEnd: 9.6,
  floorY: 2.36,
} as const

export const ROW_CONFIGS: readonly RowConfig[] = [
  {
    row: 'A',
    tier: 'front',
    price: 350,
    platformZStart: -4.2,
    platformZEnd: -2.88,
    floorY: 0.0,
    seatZ: -3.5,
  },
  {
    row: 'B',
    tier: 'front',
    price: 350,
    platformZStart: -2.88,
    platformZEnd: -1.56,
    floorY: 0.24,
    seatZ: -2.18,
  },
  {
    row: 'C',
    tier: 'front',
    price: 350,
    platformZStart: -1.56,
    platformZEnd: -0.24,
    floorY: 0.48,
    seatZ: -0.86,
  },
  {
    row: 'D',
    tier: 'executive',
    price: 550,
    platformZStart: 1.06,
    platformZEnd: 2.36,
    floorY: 0.96,
    seatZ: 1.76,
  },
  {
    row: 'E',
    tier: 'executive',
    price: 550,
    platformZStart: 2.36,
    platformZEnd: 3.66,
    floorY: 1.24,
    seatZ: 3.06,
  },
  {
    row: 'F',
    tier: 'executive',
    price: 550,
    platformZStart: 3.66,
    platformZEnd: 4.96,
    floorY: 1.52,
    seatZ: 4.36,
  },
  {
    row: 'G',
    tier: 'executive',
    price: 550,
    platformZStart: 4.96,
    platformZEnd: 6.26,
    floorY: 1.8,
    seatZ: 5.66,
  },
  {
    row: 'H',
    tier: 'executive',
    price: 550,
    platformZStart: 6.26,
    platformZEnd: 7.56,
    floorY: 2.08,
    seatZ: 6.96,
  },
  {
    row: 'I',
    tier: 'executive',
    price: 550,
    platformZStart: 7.56,
    platformZEnd: 8.86,
    floorY: 2.36,
    seatZ: 8.26,
  },
] as const

export const SCONCE_Z_POSITIONS = [-4.4, -1.6, 1.2, 4.0, 6.8] as const

export function getSconceY(z: number): number {
  const zMin = -4.4
  const zMax = 6.8
  const yMin = 2.52
  const yMax = 4.18
  const t = (z - zMin) / (zMax - zMin)
  return yMin + t * (yMax - yMin)
}

export const SEAT_EYE_HEIGHT = 1.06
export const MAX_SELECTABLE_SEATS = 6
export const CONVENIENCE_FEE_PER_SEAT = 30

export function getSeatSightlineNote(seat: SeatData): string {
  const isCenter = seat.col >= 3 && seat.col <= 6
  if (seat.tier === 'executive') {
    if ((seat.row === 'E' || seat.row === 'F' || seat.row === 'G') && isCenter) {
      return 'Center Sweet Spot'
    }
    return 'Elevated Executive'
  }
  return isCenter ? 'Close Immersive View' : 'Front Corner View'
}

const INITIAL_BOOKED_IDS = new Set([
  'A2',
  'A3',
  'B6',
  'C4',
  'D1',
  'D2',
  'E7',
  'E8',
  'F2',
  'G6',
  'H3',
  'H4',
])

export const SEATS: SeatData[] = ROW_CONFIGS.flatMap((rowCfg) =>
  Array.from({ length: ROOM.seatCountPerRow }, (_, index) => {
    const col = index + 1
    const id = `${rowCfg.row}${col}`
    const x = (index - (ROOM.seatCountPerRow - 1) / 2) * ROOM.seatPitchX
    return {
      id,
      row: rowCfg.row,
      col,
      tier: rowCfg.tier,
      price: rowCfg.price,
      position: [Number(x.toFixed(4)), rowCfg.floorY, rowCfg.seatZ] as [number, number, number],
      booked: INITIAL_BOOKED_IDS.has(id),
    }
  }),
)

export const SEAT_MAP: Record<string, SeatData> = Object.fromEntries(
  SEATS.map((seat) => [seat.id, seat]),
)
