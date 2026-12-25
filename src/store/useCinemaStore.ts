import { create } from 'zustand'
import {
  MAX_SELECTABLE_SEATS,
  SEATS,
  type HighlightedTier,
  type ViewMode,
} from '../data/cinema'

const INITIAL_BOOKED_SEAT_IDS = SEATS.filter((seat) => seat.booked).map((seat) => seat.id)

function createBookingReference(): string {
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase()
  return `NR01-${suffix}`
}

export interface CinemaState {
  viewMode: ViewMode
  activeSeatId: string | null
  hoveredSeatId: string | null
  selectedSeatIds: string[]
  confirmedSeatIds: string[]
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
  confirmBooking: () => void
  resetBooking: () => void
  setTransitioningCamera: (transitioning: boolean) => void
}

export const useCinemaStore = create<CinemaState>((set) => ({
  viewMode: 'overview',
  activeSeatId: null,
  hoveredSeatId: null,
  selectedSeatIds: [],
  confirmedSeatIds: [],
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
        return {
          selectedSeatIds: state.selectedSeatIds.filter((id) => id !== seatId),
        }
      }
      if (state.selectedSeatIds.length >= MAX_SELECTABLE_SEATS) {
        return state
      }
      return {
        selectedSeatIds: [...state.selectedSeatIds, seatId],
      }
    }),

  clearSelection: () => set({ selectedSeatIds: [] }),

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

  confirmBooking: () =>
    set((state) => {
      if (state.selectedSeatIds.length === 0) {
        return state
      }
      const nextBooked = Array.from(
        new Set([...state.bookedSeatIds, ...state.selectedSeatIds]),
      )
      return {
        bookedSeatIds: nextBooked,
        confirmedSeatIds: [...state.selectedSeatIds],
        selectedSeatIds: [],
        bookingConfirmed: true,
        bookingRef: createBookingReference(),
      }
    }),

  resetBooking: () =>
    set({
      bookingSheetOpen: false,
      bookingConfirmed: false,
      bookingRef: null,
      confirmedSeatIds: [],
    }),

  setTransitioningCamera: (transitioning) =>
    set({ isTransitioningCamera: transitioning }),
}))
