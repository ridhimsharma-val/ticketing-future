type DragListener = (dragging: boolean) => void

const listeners = new Set<DragListener>()
let dragging = false

/**
 * Non-reactive interaction flags shared across CameraRig, SeatingGrid, and SeatPopover
 * to prevent mid-drag hover churn and unnecessary React re-renders across the 72 seats.
 */
export const interactionState = {
  get isOrbitDragging(): boolean {
    return dragging
  },
  set isOrbitDragging(value: boolean) {
    if (dragging === value) return
    dragging = value
    for (const listener of listeners) {
      listener(value)
    }
  },
  subscribeDrag(listener: DragListener): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
