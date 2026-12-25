# Noir Screen 01 — 3D Luxury Cinema Booking (`cinema-3d-booking`)

Standalone single-page 3D luxury recliner cinema seat booking experience featuring a stadium-raked 9×8 room, horizontal pillow-tufted burgundy leather recliners, fluted acoustic walls with architectural double-cone tungsten sconces, continuous spline seat-view camera swoops, live movie playback with real-time RGB bounce lighting, and a minimal dark frosted-glass HUD.

Built with React 19, Vite, TypeScript, Tailwind CSS v4, Three.js (`0.185.1`), React Three Fiber v9, Drei v10, `@react-three/postprocessing` v3, GSAP, Zustand, and Lucide React.

## Development & Build

```bash
npm install
npm run dev      # Start local dev server
npx tsc --noEmit # TypeScript check
npm run build    # Production bundle
npm run preview  # Serve dist/ locally
```

## Optional Movie Trailer Video

Drop a custom MP4 trailer at:

```text
public/videos/trailer.mp4
```

This maps to `/videos/trailer.mp4` configured in `src/data/cinema.ts`. If omitted, the screen seamlessly renders the built-in procedural **"Solstice"** anamorphic Canvas film loop (`854×380`, throttled to ~30 fps) with real-time `8×4` RGB screen bounce illumination across the auditorium.

## Controls

- **Orbit / Zoom:** Drag to orbit smoothly inside the auditorium bounds (`HALL_BOUNDS`); scroll or pinch to zoom without clipping walls or ceiling ribs.
- **Select & Inspect Seat:** Click any available burgundy recliner (max 6) to highlight it in burnt-amber and open its anchored `SeatPopover`. Double-click an available seat or click **Preview View** to swoop directly inside at eye level.
- **360° Seated POV:** Drag horizontally or vertically inside a seat to look around the auditorium, sconces, cup holders, and rear doors without headrest clipping. Use `<` / `>` chevrons to hop between multi-selected seats.
- **Keyboard Shortcuts:**
  - `Space` — Play / Pause movie when inside Seated View (auto-dims house lights on Play).
  - `Escape` — Close `BookingSheet` → Exit Seated View → Dismiss `SeatPopover` (in priority order).
- **Audio:** Trailer starts muted; toggle via the volume icon in the bottom control bar.
- **Checkout:** Click **Book** to review tickets (`₹30 / seat` convenience fee), complete the demo reservation form, generate a digital ticket pass with an inline SVG QR matrix, and mark seats permanently booked in the 3D hall.
