import { create } from 'zustand'
import {
  CONVENIENCE_FEE_PER_SEAT,
  MAX_SELECTABLE_SEATS,
  SEATS,
  SEAT_MAP,
  type HighlightedTier,
  type ViewMode,
} from '../data/cinema'

const INITIAL_BOOKED_SEAT_IDS = SEATS.filter((seat) => seat.booked).map((seat) => seat.id)
const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function createBookingReference(seatIds: string[]): string {
  const seedBase = seatIds.join('') + Date.now().toString(36)
  let hash = 2166136261
  for (let i = 0; i < seedBase.length; i++) {
    hash ^= seedBase.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  let code = ''
  for (let i = 0; i < 4; i++) {
    const idx = Math.abs((hash >>> (i * 6)) ^ (i * 13)) % REF_ALPHABET.length
    code += REF_ALPHABET[idx]
  }
  return `NR-${code}`
}

export interface CinemaState {
  viewMode: ViewMode
  activeSeatId: string | null
  hoveredSeatId: string | null
  selectedSeatIds: string[]
  lastConfirmedSeatIds: string[]
  lastConfirmedGuest: string
  lastConfirmedEmail: string
  lastConfirmedTotal: number
  highlightedTier: HighlightedTier
  lightsDimmed: boolean
  moviePlaying: boolean
  videoMuted: boolean
  bookingSheetOpen: boolean
  bookingConfirmed: boolean
  bookingRef: string | null
  bookedSeatIds: string[]
  isTransitioningCamera: boolean

  setHoveredSeat: (seatId: string | null) => void
  setActiveSeat: (seatId: string | null) => void
  toggleSelectSeat: (seatId: string) => void
  clearSelection: () => void
  setHighlightedTier: (tier: HighlightedTier) => void
  enterSeatView: (seatId: string) => void
  exitSeatView: () => void
  toggleLights: () => void
  setLightsDimmed: (dimmed: boolean) => void
  toggleMovie: () => void
  setMoviePlaying: (playing: boolean) => void
  toggleMute: () => void
  setBookingSheetOpen: (open: boolean) => void
  confirmBooking: (guestName?: string, guestEmail?: string) => void
  resetBooking: () => void
  setTransitioningCamera: (transitioning: boolean) => void
}

export const useCinemaStore = create<CinemaState>((set) => ({
  viewMode: 'overview',
  activeSeatId: null,
  hoveredSeatId: null,
  selectedSeatIds: [],
  lastConfirmedSeatIds: [],
  lastConfirmedGuest: '',
  lastConfirmedEmail: '',
  lastConfirmedTotal: 0,
  highlightedTier: 'all',
  lightsDimmed: false,
  moviePlaying: false,
  videoMuted: true,
  bookingSheetOpen: false,
  bookingConfirmed: false,
  bookingRef: null,
  bookedSeatIds: INITIAL_BOOKED_SEAT_IDS,
  isTransitioningCamera: false,

  setHoveredSeat: (seatId) => set({ hoveredSeatId: seatId }),

  setActiveSeat: (seatId) => set({ activeSeatId: seatId }),

  toggleSelectSeat: (seatId) =>
    set((state) => {
      if (state.bookedSeatIds.includes(seatId)) {
        return state
      }
      const isSelected = state.selectedSeatIds.includes(seatId)
      if (isSelected) {
        const nextSelected = state.selectedSeatIds.filter((id) => id !== seatId)
        return {
          selectedSeatIds: nextSelected,
          activeSeatId:
            state.activeSeatId === seatId
              ? (nextSelected[nextSelected.length - 1] ?? null)
              : state.activeSeatId,
        }
      }
      if (state.selectedSeatIds.length >= MAX_SELECTABLE_SEATS) {
        return state
      }
      return {
        selectedSeatIds: [...state.selectedSeatIds, seatId],
        activeSeatId: seatId,
      }
    }),

  clearSelection: () => set({ selectedSeatIds: [], activeSeatId: null }),

  setHighlightedTier: (tier) => set({ highlightedTier: tier }),

  enterSeatView: (seatId) =>
    set({
      activeSeatId: seatId,
      viewMode: 'seat',
    }),

  exitSeatView: () =>
    set({
      viewMode: 'overview',
    }),

  toggleLights: () =>
    set((state) => ({
      lightsDimmed: !state.lightsDimmed,
    })),

  setLightsDimmed: (dimmed) => set({ lightsDimmed: dimmed }),

  toggleMovie: () =>
    set((state) => {
      const nextPlaying = !state.moviePlaying
      return {
        moviePlaying: nextPlaying,
        lightsDimmed: nextPlaying ? true : state.lightsDimmed,
      }
    }),

  setMoviePlaying: (playing) =>
    set((state) => ({
      moviePlaying: playing,
      lightsDimmed: playing ? true : state.lightsDimmed,
    })),

  toggleMute: () =>
    set((state) => ({
      videoMuted: !state.videoMuted,
    })),

  setBookingSheetOpen: (open) => set({ bookingSheetOpen: open }),

  confirmBooking: (guestName, guestEmail) =>
    set((state) => {
      if (state.selectedSeatIds.length === 0) {
        return state
      }
      const subtotal = state.selectedSeatIds.reduce(
        (sum, id) => sum + (SEAT_MAP[id]?.price ?? 0),
        0,
      )
      const fee = state.selectedSeatIds.length * CONVENIENCE_FEE_PER_SEAT
      const nextBooked = Array.from(
        new Set([...state.bookedSeatIds, ...state.selectedSeatIds]),
      )
      return {
        bookedSeatIds: nextBooked,
        lastConfirmedSeatIds: [...state.selectedSeatIds],
        lastConfirmedGuest: guestName?.trim() || 'Guest',
        lastConfirmedEmail: guestEmail?.trim() || '',
        lastConfirmedTotal: subtotal + fee,
        selectedSeatIds: [],
        activeSeatId: null,
        bookingConfirmed: true,
        bookingRef: createBookingReference(state.selectedSeatIds),
      }
    }),

  resetBooking: () =>
    set({
      bookingSheetOpen: false,
      bookingConfirmed: false,
      bookingRef: null,
      lastConfirmedSeatIds: [],
      lastConfirmedGuest: '',
      lastConfirmedEmail: '',
      lastConfirmedTotal: 0,
    }),

  setTransitioningCamera: (transitioning) =>
    set({ isTransitioningCamera: transitioning }),
}))
