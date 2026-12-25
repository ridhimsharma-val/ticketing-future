/**
 * Non-reactive interaction flags shared across CameraRig and SeatingGrid
 * to prevent mid-drag hover churn and React re-renders.
 */
export const interactionState = {
  isOrbitDragging: false,
}
