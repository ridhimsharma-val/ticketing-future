import { useMemo, useState, type FormEvent } from 'react'
import { CheckCircle2, Eye, Trash2, X } from 'lucide-react'
import {
  CINEMA_META,
  CONVENIENCE_FEE_PER_SEAT,
  SEAT_MAP,
  getSeatSightlineNote,
} from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

function DeterministicQrSvg({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    const size = 11
    let h = 2166136261
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i)
      h = Math.imul(h, 16777619)
    }

    const active: { x: number; y: number }[] = []
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // 3 corner finder patterns (3x3 hollow-ring blocks)
        const inTL = x < 3 && y < 3
        const inTR = x >= size - 3 && y < 3
        const inBL = x < 3 && y >= size - 3
        if (inTL || inTR || inBL) {
          const lx = inTR ? x - (size - 3) : x
          const ly = inBL ? y - (size - 3) : y
          const isBorder = lx === 0 || lx === 2 || ly === 0 || ly === 2
          const isCenter = lx === 1 && ly === 1
          if (isBorder || isCenter) active.push({ x, y })
          continue
        }
        // Subtle quiet separator margin around finders
        const nearTL = x === 3 && y < 4 || y === 3 && x < 4
        const nearTR = x === size - 4 && y < 4 || y === 3 && x >= size - 4
        const nearBL = x === 3 && y >= size - 4 || y === size - 4 && x < 4
        if (nearTL || nearTR || nearBL) continue

        h = Math.imul(h ^ (x * 37 + y * 91), 2654435761)
        if (((h >>> 16) & 1) === 1 || (x + y) % 5 === 0) {
          active.push({ x, y })
        }
      }
    }
    return active
  }, [seed])

  return (
    <svg
      viewBox="0 0 11 11"
      className="h-24 w-24 rounded-xl bg-[#110F15] p-2 ring-1 ring-white/10"
      role="img"
      aria-label={`Demo QR code for ${seed}`}
    >
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x + 0.08}
          y={cell.y + 0.08}
          width={0.84}
          height={0.84}
          rx={0.18}
          fill="#F7F5F2"
        />
      ))}
    </svg>
  )
}

export function BookingSheet() {
  const bookingSheetOpen = useCinemaStore((state) => state.bookingSheetOpen)
  const bookingConfirmed = useCinemaStore((state) => state.bookingConfirmed)
  const bookingRef = useCinemaStore((state) => state.bookingRef)
  const selectedSeatIds = useCinemaStore((state) => state.selectedSeatIds)
  const lastConfirmedSeatIds = useCinemaStore((state) => state.lastConfirmedSeatIds)
  const lastConfirmedGuest = useCinemaStore((state) => state.lastConfirmedGuest)
  const lastConfirmedTotal = useCinemaStore((state) => state.lastConfirmedTotal)

  const setBookingSheetOpen = useCinemaStore((state) => state.setBookingSheetOpen)
  const toggleSelectSeat = useCinemaStore((state) => state.toggleSelectSeat)
  const enterSeatView = useCinemaStore((state) => state.enterSeatView)
  const confirmBooking = useCinemaStore((state) => state.confirmBooking)
  const resetBooking = useCinemaStore((state) => state.resetBooking)

  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const selectedSeats = selectedSeatIds
    .map((id) => SEAT_MAP[id])
    .filter((seat): seat is NonNullable<typeof seat> => Boolean(seat))

  const subtotal = selectedSeats.reduce((sum, s) => sum + s.price, 0)
  const convenienceFee = selectedSeats.length * CONVENIENCE_FEE_PER_SEAT
  const total = subtotal + convenienceFee

  const handleClose = () => {
    setFormError(null)
    if (bookingConfirmed) {
      resetBooking()
    } else {
      setBookingSheetOpen(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (selectedSeats.length === 0) return

    const trimmedName = guestName.trim()
    const trimmedEmail = guestEmail.trim()
    if (trimmedName.length === 0) {
      setFormError('Please enter your full name.')
      return
    }
    if (!trimmedEmail.includes('@') || trimmedEmail.length < 5) {
      setFormError('Please enter a valid email address.')
      return
    }

    setFormError(null)
    confirmBooking(trimmedName, trimmedEmail)
  }

  const handlePreviewMySeat = () => {
    const firstSeat = lastConfirmedSeatIds[0]
    resetBooking()
    if (firstSeat) {
      enterSeatView(firstSeat)
    }
  }

  const handleDone = () => {
    setGuestName('')
    setGuestEmail('')
    setFormError(null)
    resetBooking()
  }

  return (
    <div
      className={`fixed inset-0 z-40 transition-opacity duration-300 ease-out ${
        bookingSheetOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!bookingSheetOpen}
    >
      {/* Dimmed scrim */}
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-[3px]"
        onClick={handleClose}
      />

      {/* Right slide-over drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={bookingConfirmed ? 'Booking confirmed' : 'Booking summary'}
        className={`fixed top-0 right-0 bottom-0 z-50 flex w-full max-w-[400px] flex-col border-l border-white/12 bg-[#0F0D12]/94 text-[#F7F5F2] shadow-[-24px_0_64px_rgba(0,0,0,0.65)] backdrop-blur-2xl transition-transform duration-300 ease-out ${
          bookingSheetOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 pt-6 pb-4">
          <div>
            <h2 className="font-display text-[19px] font-bold tracking-tight text-[#F7F5F2]">
              {bookingConfirmed ? 'Digital Ticket Pass' : 'Booking Summary'}
            </h2>
            <p className="mt-1 font-mono text-[11px] text-[#A9A29E] tabular-nums">
              {CINEMA_META.movieTitle} · {CINEMA_META.screenLabel} · {CINEMA_META.showtime}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close booking sheet"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/4 text-[#A9A29E] transition-colors hover:bg-white/10 hover:text-[#F7F5F2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!bookingConfirmed ? (
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            {/* Scrollable body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Selected seats list */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="font-mono text-[10.5px] font-medium tracking-[0.12em] text-[#A9A29E] uppercase">
                    Selected Seats
                  </span>
                  <span className="font-mono text-[11px] text-[#A9A29E] tabular-nums">
                    {selectedSeats.length} / 6
                  </span>
                </div>

                {selectedSeats.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/12 bg-white/3 px-4 py-6 text-center text-[13px] text-[#A9A29E]">
                    Click any burgundy recliner in the hall to add seats to your reservation.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedSeats.map((seat) => (
                      <div
                        key={seat.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#17141C]/85 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-display text-[14px] font-bold text-[#F7F5F2] tabular-nums">
                              Seat {seat.id}
                            </span>
                            <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-[#D6D0C8]">
                              {seat.tier === 'executive' ? 'Executive Tier' : 'Front Tier'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11.5px] text-[#A9A29E]">
                            {getSeatSightlineNote(seat)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="mr-1 font-mono text-[13px] font-semibold text-[#FFB84D] tabular-nums">
                            {formatINR(seat.price)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setBookingSheetOpen(false)
                              enterSeatView(seat.id)
                            }}
                            title={`Preview Seat ${seat.id} in 3D`}
                            aria-label={`Preview Seat ${seat.id} in 3D`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/4 text-[#D6D0C8] transition-colors hover:border-[#F5A623]/40 hover:text-[#FFB84D]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSelectSeat(seat.id)}
                            title={`Remove Seat ${seat.id}`}
                            aria-label={`Remove Seat ${seat.id}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/4 text-[#A9A29E] transition-colors hover:border-[#E0685A]/45 hover:text-[#FFB4A8]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Minimalist guest details */}
              <div className="space-y-2.5">
                <span className="block font-mono text-[10.5px] font-medium tracking-[0.12em] text-[#A9A29E] uppercase">
                  Guest Details
                </span>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => {
                    setGuestName(e.target.value)
                    if (formError) setFormError(null)
                  }}
                  placeholder="Full Name"
                  autoComplete="name"
                  className="w-full rounded-xl border border-white/12 bg-[#17141C] px-3.5 py-2.5 text-[13px] text-[#F7F5F2] placeholder-[#A9A29E]/65 transition-colors outline-none focus:border-[#F5A623]/60"
                />
                <input
                  type="email"
                  value={guestEmail}
                  onChange={(e) => {
                    setGuestEmail(e.target.value)
                    if (formError) setFormError(null)
                  }}
                  placeholder="Email address"
                  autoComplete="email"
                  className="w-full rounded-xl border border-white/12 bg-[#17141C] px-3.5 py-2.5 text-[13px] text-[#F7F5F2] placeholder-[#A9A29E]/65 transition-colors outline-none focus:border-[#F5A623]/60"
                />
                {formError && (
                  <p className="text-[11.5px] text-[#FFB4A8]">{formError}</p>
                )}
              </div>

              {/* Price summary block */}
              <div className="rounded-2xl border border-white/10 bg-[#17141C]/65 p-4 text-[13px]">
                <div className="flex items-center justify-between text-[#D6D0C8]">
                  <span>
                    Tickets ({selectedSeats.length}{' '}
                    {selectedSeats.length === 1 ? 'seat' : 'seats'})
                  </span>
                  <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-[#A9A29E]">
                  <span>Convenience Fee (₹{CONVENIENCE_FEE_PER_SEAT} / seat)</span>
                  <span className="font-mono tabular-nums">{formatINR(convenienceFee)}</span>
                </div>
                <div className="my-3 h-px bg-white/10" />
                <div className="flex items-baseline justify-between">
                  <span className="font-medium text-[#F7F5F2]">Total</span>
                  <span className="font-display text-[19px] font-bold text-[#F7F5F2] tabular-nums">
                    {formatINR(total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Pinned footer */}
            <div className="border-t border-white/10 px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button
                type="submit"
                disabled={selectedSeats.length === 0}
                className="w-full rounded-2xl bg-[#F5A623] py-3 font-display text-[13.5px] font-semibold text-[#120E0A] tabular-nums transition-colors duration-200 hover:bg-[#FFB84D] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Confirm Booking · {formatINR(total)}
              </button>
              <p className="mt-2.5 text-center text-[11px] text-[#A9A29E]">
                Demo checkout — no real payment is charged.
              </p>
            </div>
          </form>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {/* Digital Ticket Pass Card */}
              <div className="overflow-hidden rounded-3xl border border-white/12 bg-[#17141C] shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
                {/* Top amber status strip */}
                <div className="flex items-center justify-center gap-2 bg-[#F5A623]/16 px-4 py-2.5 text-[#FFB84D]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="font-mono text-[11px] font-semibold tracking-[0.14em] uppercase">
                    Booking Confirmed
                  </span>
                </div>

                {/* Movie & Screen details */}
                <div className="px-6 pt-5 pb-4 text-center">
                  <h3 className="font-display text-[22px] font-bold tracking-tight text-[#F7F5F2]">
                    {CINEMA_META.movieTitle}
                  </h3>
                  <p className="mt-1 text-[12px] text-[#A9A29E]">{CINEMA_META.format}</p>
                  <p className="mt-2 font-mono text-[11px] text-[#D6D0C8] tabular-nums">
                    {CINEMA_META.screenLabel} · {CINEMA_META.showtime}
                  </p>
                </div>

                {/* Perforated dashed seam with semicircular notch cutouts */}
                <div className="relative flex items-center py-1">
                  <span className="h-5 w-2.5 rounded-r-full bg-[#0F0D12]" />
                  <div className="mx-2 flex-1 border-t border-dashed border-white/18" />
                  <span className="h-5 w-2.5 rounded-l-full bg-[#0F0D12]" />
                </div>

                {/* Pass metadata grid */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-4 px-6 py-4">
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.12em] text-[#A9A29E] uppercase">
                      Seats
                    </p>
                    <p className="mt-1 font-mono text-[13px] font-semibold text-[#FFB84D] tabular-nums">
                      {lastConfirmedSeatIds.join(', ')}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.12em] text-[#A9A29E] uppercase">
                      Guest
                    </p>
                    <p className="mt-1 truncate text-[13px] font-medium text-[#F7F5F2]">
                      {lastConfirmedGuest || 'Guest'}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.12em] text-[#A9A29E] uppercase">
                      Reference
                    </p>
                    <p className="mt-1 font-mono text-[13px] font-semibold text-[#F7F5F2] tabular-nums">
                      {bookingRef}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.12em] text-[#A9A29E] uppercase">
                      Total Paid
                    </p>
                    <p className="mt-1 font-mono text-[13px] font-semibold text-[#F7F5F2] tabular-nums">
                      {formatINR(lastConfirmedTotal)}
                    </p>
                  </div>
                </div>

                {/* Deterministic inline SVG QR code */}
                <div className="flex flex-col items-center gap-2.5 border-t border-white/8 bg-black/15 px-6 py-5">
                  <DeterministicQrSvg seed={bookingRef ?? 'NR-0000'} />
                  <p className="text-[10.5px] text-[#A9A29E]">
                    Present at Screen 01 entry (Demo)
                  </p>
                </div>
              </div>
            </div>

            {/* Footer actions */}
            <div className="space-y-2.5 border-t border-white/10 px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={handlePreviewMySeat}
                className="w-full rounded-2xl bg-[#F5A623] py-3 font-display text-[13.5px] font-semibold text-[#120E0A] transition-colors duration-200 hover:bg-[#FFB84D]"
              >
                Preview My Seat
              </button>
              <button
                type="button"
                onClick={handleDone}
                className="w-full rounded-2xl border border-white/14 bg-white/4 py-2.5 text-[13px] font-medium text-[#F7F5F2] transition-colors duration-200 hover:bg-white/10"
              >
                Done · Book More
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}
