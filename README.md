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
- **Select & Preview Seat:** Click any available burgundy recliner (max 6) to toggle it selected in burnt-amber. Click **Seat View** in the bottom-right corner (or double-click an available seat) to swoop directly inside at eye level.
- **360° Seated POV:** Drag horizontally or vertically inside a seat to look around the auditorium, sconces, cup holders, and rear doors without headrest clipping. Use `<` / `>` chevrons in the bottom-left corner to hop between multi-selected seats.
- **Lighting & Playback:** The movie loops automatically on startup with house lights ON; use the top-right **Lights** switch to dim or brighten the auditorium independently of playback.
- **Keyboard Shortcut:** `Escape` closes `BookingSheet` or exits Seated View.
- **Audio:** Trailer starts muted; toggle via the volume icon in the top-right corner.
- **Checkout:** Click **Book** to review tickets (`₹30 / seat` convenience fee), complete the demo reservation form, generate a digital ticket pass with an inline SVG QR matrix, and mark seats permanently booked in the 3D hall.
