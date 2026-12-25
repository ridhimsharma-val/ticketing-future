import { useEffect, useRef, type ComponentRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import gsap from 'gsap'
import { ROOM, SEAT_EYE_HEIGHT, SEAT_MAP } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'
import { interactionState } from '../../three/interactionState'

const POSE_A = {
  pos: [0, 5.55, -5.85] as const,
  target: [0, 1.05, 2.25] as const,
  fov: 58,
}

const POSE_B = {
  pos: [-3.45, 4.75, -4.85] as const,
  target: [0.25, 1.25, 2.15] as const,
  fov: 50,
}

const SEAT_ORBIT_RADIUS = 0.08
const SEAT_FOV = 64

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function applyOverviewLimits(controls: ComponentRef<typeof OrbitControls>) {
  controls.enablePan = false
  controls.enableZoom = true
  controls.minDistance = 2.8
  controls.maxDistance = 9.6
  controls.minPolarAngle = 0.32
  controls.maxPolarAngle = Math.PI * 0.47
  controls.rotateSpeed = 0.62
}

function applySeatLimits(controls: ComponentRef<typeof OrbitControls>) {
  controls.enablePan = false
  controls.enableZoom = false
  controls.minDistance = SEAT_ORBIT_RADIUS
  controls.maxDistance = SEAT_ORBIT_RADIUS
  controls.minPolarAngle = Math.PI * 0.24
  controls.maxPolarAngle = Math.PI * 0.78
  controls.rotateSpeed = -0.45
}

function computeSeatedPose(seatId: string) {
  const seat = SEAT_MAP[seatId]
  const [sx, floorY, sz] = seat.position
  const eye = new THREE.Vector3(sx, floorY + SEAT_EYE_HEIGHT, sz + 0.02)
  const lookDir = new THREE.Vector3(
    -eye.x,
    ROOM.screenCenterY - eye.y,
    ROOM.screenZ - eye.z,
  ).normalize()
  const camEnd = eye.clone().sub(lookDir.clone().multiplyScalar(SEAT_ORBIT_RADIUS))
  return { sx, floorY, sz, eye, lookDir, camEnd }
}

export function CameraRig() {
  const getThree = useThree((state) => state.get)

  const viewMode = useCinemaStore((state) => state.viewMode)
  const activeSeatId = useCinemaStore((state) => state.activeSeatId)
  const setTransitioningCamera = useCinemaStore((state) => state.setTransitioningCamera)

  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const introActiveRef = useRef(false)
  const introCancelledRef = useRef(false)
  const introCompletedRef = useRef(false)
  const introMutatingTierRef = useRef(false)

  // Reusable scratch PerspectiveCamera (-Z forward convention matches camera.lookAt!)
  const tempObjRef = useRef(new THREE.PerspectiveCamera())
  const qTempRef = useRef(new THREE.Quaternion())
  const pointScratchRef = useRef(new THREE.Vector3())

  const savedOverviewRef = useRef({
    pos: new THREE.Vector3(...POSE_B.pos),
    target: new THREE.Vector3(...POSE_B.target),
    fov: POSE_B.fov,
  })
  const prevViewModeRef = useRef<'overview' | 'seat'>('overview')
  const prevSeatIdRef = useRef<string | null>(null)

  const handleOrbitStart = () => {
    interactionState.isOrbitDragging = true
    document.body.style.cursor = 'auto'
    if (useCinemaStore.getState().hoveredSeatId !== null) {
      useCinemaStore.getState().setHoveredSeat(null)
    }
  }

  const handleOrbitEnd = () => {
    interactionState.isOrbitDragging = false
  }

  // Opening overhead establishing intro with subtle Executive tier wave -> Pose B
  useEffect(() => {
    const controls = controlsRef.current
    if (!controls || introCompletedRef.current || introCancelledRef.current) return

    const { camera: rawCam, gl } = getThree()
    const perspCam = rawCam as THREE.PerspectiveCamera

    const cancelIntro = () => {
      if (!introActiveRef.current) return
      introCancelledRef.current = true
      introCompletedRef.current = true
      introActiveRef.current = false
      if (timelineRef.current) {
        timelineRef.current.kill()
        timelineRef.current = null
      }
      controls.enabled = true
      setTransitioningCamera(false)
    }

    // Set initial Pose A immediately
    perspCam.position.set(...POSE_A.pos)
    perspCam.fov = POSE_A.fov
    perspCam.updateProjectionMatrix()
    controls.target.set(...POSE_A.target)
    applyOverviewLimits(controls)
    controls.enabled = true
    controls.update()

    introActiveRef.current = true

    const domEl = gl.domElement
    domEl.addEventListener('pointerdown', cancelIntro, { passive: true })
    domEl.addEventListener('wheel', cancelIntro, { passive: true })

    const unsubscribe = useCinemaStore.subscribe((state, prevState) => {
      if (!introActiveRef.current) return
      const tierChangedByUser =
        !introMutatingTierRef.current && state.highlightedTier !== prevState.highlightedTier
      const seatChangedByUser =
        state.selectedSeatIds.length !== prevState.selectedSeatIds.length ||
        state.viewMode !== prevState.viewMode
      if (tierChangedByUser || seatChangedByUser) {
        cancelIntro()
      }
    })

    const camProxy = {
      px: POSE_A.pos[0],
      py: POSE_A.pos[1],
      pz: POSE_A.pos[2],
      tx: POSE_A.target[0],
      ty: POSE_A.target[1],
      tz: POSE_A.target[2],
      fov: POSE_A.fov,
    }
    let lastFov = POSE_A.fov

    const tl = gsap.timeline({
      onComplete: () => {
        introActiveRef.current = false
        introCompletedRef.current = true
        timelineRef.current = null
        applyOverviewLimits(controls)
        controls.enabled = true
        controls.update()
      },
    })

    tl.call(
      () => {
        if (introCancelledRef.current) return
        introMutatingTierRef.current = true
        useCinemaStore.getState().setHighlightedTier('executive')
        introMutatingTierRef.current = false
      },
      undefined,
      0.55,
    )

    tl.call(
      () => {
        if (introCancelledRef.current) return
        introMutatingTierRef.current = true
        useCinemaStore.getState().setHighlightedTier('all')
        introMutatingTierRef.current = false
      },
      undefined,
      1.65,
    )

    tl.to(
      camProxy,
      {
        px: POSE_B.pos[0],
        py: POSE_B.pos[1],
        pz: POSE_B.pos[2],
        tx: POSE_B.target[0],
        ty: POSE_B.target[1],
        tz: POSE_B.target[2],
        fov: POSE_B.fov,
        duration: 1.1,
        ease: 'power3.inOut',
        onUpdate: () => {
          if (introCancelledRef.current) return
          perspCam.position.set(camProxy.px, camProxy.py, camProxy.pz)
          controls.target.set(camProxy.tx, camProxy.ty, camProxy.tz)
          if (Math.abs(camProxy.fov - lastFov) > 0.001) {
            perspCam.fov = camProxy.fov
            perspCam.updateProjectionMatrix()
            lastFov = camProxy.fov
          }
          perspCam.lookAt(controls.target)
        },
      },
      1.85,
    )

    timelineRef.current = tl

    return () => {
      domEl.removeEventListener('pointerdown', cancelIntro)
      domEl.removeEventListener('wheel', cancelIntro)
      unsubscribe()
      if (timelineRef.current) {
        timelineRef.current.kill()
        timelineRef.current = null
      }
      introActiveRef.current = false
      interactionState.isOrbitDragging = false
    }
  }, [getThree, setTransitioningCamera])

  // Continuous CatmullRomCurve3 + overlapping quaternion slerp transitions
  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return

    const prevMode = prevViewModeRef.current
    const prevSeatId = prevSeatIdRef.current
    prevViewModeRef.current = viewMode
    prevSeatIdRef.current = activeSeatId

    if (prevMode === viewMode && (viewMode === 'overview' || prevSeatId === activeSeatId)) {
      return
    }

    const perspCam = getThree().camera as THREE.PerspectiveCamera
    const tempObj = tempObjRef.current
    const qTemp = qTempRef.current
    const pointScratch = pointScratchRef.current

    introCancelledRef.current = true
    introCompletedRef.current = true
    introActiveRef.current = false
    if (timelineRef.current) {
      timelineRef.current.kill()
      timelineRef.current = null
    }

    if (viewMode === 'seat' && activeSeatId && SEAT_MAP[activeSeatId]) {
      const pose = computeSeatedPose(activeSeatId)
      const qStart = perspCam.quaternion.clone()
      const startFov = perspCam.fov
      let lastFov = startFov

      // End quaternion looking straight along lookDir toward screen center
      tempObj.position.copy(pose.camEnd)
      tempObj.lookAt(0, ROOM.screenCenterY, ROOM.screenZ)
      const qEnd = tempObj.quaternion.clone()

      controls.enabled = false
      setTransitioningCamera(true)

      if (prevMode === 'overview') {
        savedOverviewRef.current = {
          pos: perspCam.position.clone(),
          target: controls.target.clone(),
          fov: perspCam.fov,
        }

        const sideSign = pose.sx >= 0 ? -1 : 1
        const p0 = perspCam.position.clone()
        const p1 = new THREE.Vector3(
          THREE.MathUtils.clamp(pose.sx + sideSign * 1.15, -4.55, 4.55),
          THREE.MathUtils.clamp(pose.floorY + 2.25, 1.0, 5.65),
          THREE.MathUtils.clamp(pose.sz - 2.35, -6.7, 8.8),
        )
        const p2 = new THREE.Vector3(
          THREE.MathUtils.clamp(pose.sx + sideSign * 0.45, -4.55, 4.55),
          THREE.MathUtils.clamp(pose.floorY + 1.56, pose.floorY + 1.42, 5.65),
          THREE.MathUtils.clamp(pose.sz - 0.58, -6.5, 8.9),
        )
        const posCurve = new THREE.CatmullRomCurve3([p0, p1, p2, pose.camEnd], false, 'centripetal', 0.5)

        // Mid quaternion calmly revealing tufted backrest + dual cup holders from P1
        tempObj.position.copy(p1)
        tempObj.lookAt(pose.sx, pose.floorY + 0.72, pose.sz)
        const qMid = tempObj.quaternion.clone()

        const progress = { u: 0 }
        const tl = gsap.timeline({
          onComplete: () => {
            timelineRef.current = null
            perspCam.position.copy(pose.camEnd)
            perspCam.quaternion.copy(qEnd)
            controls.target.copy(pose.eye)
            perspCam.fov = SEAT_FOV
            perspCam.updateProjectionMatrix()
            applySeatLimits(controls)
            controls.enabled = true
            controls.update()
            setTransitioningCamera(false)
          },
        })

        tl.to(progress, {
          u: 1,
          duration: 1.65,
          ease: 'power2.inOut',
          onUpdate: () => {
            const u = progress.u
            posCurve.getPoint(u, pointScratch)
            perspCam.position.copy(pointScratch)

            // Continuous overlapping quaternion slerp (zero pause or last-frame whip)
            const t1 = smoothstep(0.0, 0.52, u)
            const t2 = smoothstep(0.28, 1.0, u)
            qTemp.slerpQuaternions(qStart, qMid, t1)
            perspCam.quaternion.slerpQuaternions(qTemp, qEnd, t2)

            const nextFov = THREE.MathUtils.lerp(startFov, SEAT_FOV, u)
            if (Math.abs(nextFov - lastFov) > 0.001) {
              perspCam.fov = nextFov
              perspCam.updateProjectionMatrix()
              lastFov = nextFov
            }
          },
        })

        timelineRef.current = tl
      } else {
        // Smooth seat-to-seat arc glide at eye level
        const p0 = perspCam.position.clone()
        const mid = p0.clone().lerp(pose.camEnd, 0.5)
        mid.y = Math.max(p0.y, pose.camEnd.y) + 0.18
        const posCurve = new THREE.CatmullRomCurve3([p0, mid, pose.camEnd], false, 'centripetal', 0.5)

        const progress = { u: 0 }
        const tl = gsap.timeline({
          onComplete: () => {
            timelineRef.current = null
            perspCam.position.copy(pose.camEnd)
            perspCam.quaternion.copy(qEnd)
            controls.target.copy(pose.eye)
            perspCam.fov = SEAT_FOV
            perspCam.updateProjectionMatrix()
            applySeatLimits(controls)
            controls.enabled = true
            controls.update()
            setTransitioningCamera(false)
          },
        })

        tl.to(progress, {
          u: 1,
          duration: 0.85,
          ease: 'power2.inOut',
          onUpdate: () => {
            const u = progress.u
            posCurve.getPoint(u, pointScratch)
            perspCam.position.copy(pointScratch)
            perspCam.quaternion.slerpQuaternions(qStart, qEnd, smoothstep(0, 1, u))
            const nextFov = THREE.MathUtils.lerp(startFov, SEAT_FOV, u)
            if (Math.abs(nextFov - lastFov) > 0.001) {
              perspCam.fov = nextFov
              perspCam.updateProjectionMatrix()
              lastFov = nextFov
            }
          },
        })

        timelineRef.current = tl
      }
      return
    }

    if (prevMode === 'seat' && viewMode === 'overview') {
      const dest = savedOverviewRef.current
      const qStart = perspCam.quaternion.clone()
      const startFov = perspCam.fov
      let lastFov = startFov

      tempObj.position.copy(dest.pos)
      tempObj.lookAt(dest.target)
      const qEnd = tempObj.quaternion.clone()

      const p0 = perspCam.position.clone()
      const originSeat = prevSeatId ? SEAT_MAP[prevSeatId] : null
      const curvePoints: THREE.Vector3[] = [p0]
      if (originSeat) {
        const [sx, floorY, sz] = originSeat.position
        const sideSign = sx >= 0 ? -1 : 1
        curvePoints.push(
          new THREE.Vector3(
            THREE.MathUtils.clamp(sx + sideSign * 0.45, -4.55, 4.55),
            THREE.MathUtils.clamp(floorY + 2.25, 1.0, 5.65),
            THREE.MathUtils.clamp(sz - 0.95, -6.5, 8.8),
          ),
        )
      }
      curvePoints.push(dest.pos.clone())

      const posCurve = new THREE.CatmullRomCurve3(curvePoints, false, 'centripetal', 0.5)

      controls.enabled = false
      setTransitioningCamera(true)

      const progress = { u: 0 }
      const tl = gsap.timeline({
        onComplete: () => {
          timelineRef.current = null
          perspCam.position.copy(dest.pos)
          perspCam.quaternion.copy(qEnd)
          controls.target.copy(dest.target)
          perspCam.fov = dest.fov
          perspCam.updateProjectionMatrix()
          applyOverviewLimits(controls)
          controls.enabled = true
          controls.update()
          setTransitioningCamera(false)
        },
      })

      tl.to(progress, {
        u: 1,
        duration: 1.35,
        ease: 'power2.inOut',
        onUpdate: () => {
          const u = progress.u
          posCurve.getPoint(u, pointScratch)
          perspCam.position.copy(pointScratch)
          perspCam.quaternion.slerpQuaternions(qStart, qEnd, smoothstep(0, 1, u))

          const nextFov = THREE.MathUtils.lerp(startFov, dest.fov, u)
          if (Math.abs(nextFov - lastFov) > 0.001) {
            perspCam.fov = nextFov
            perspCam.updateProjectionMatrix()
            lastFov = nextFov
          }
        },
      })

      timelineRef.current = tl
    }
  }, [viewMode, activeSeatId, getThree, setTransitioningCamera])

  // Soft target bounds only (never hard-clamping camera.position during OrbitControls damping)
  useFrame(() => {
    const controls = controlsRef.current
    if (!controls) return
    if (viewMode === 'overview' && !useCinemaStore.getState().isTransitioningCamera && !introActiveRef.current) {
      const t = controls.target
      t.x = THREE.MathUtils.clamp(t.x, -2.2, 2.2)
      t.y = THREE.MathUtils.clamp(t.y, 0.5, 2.0)
      t.z = THREE.MathUtils.clamp(t.z, -3.5, 5.0)
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.085}
      enablePan={false}
      enableZoom
      minDistance={2.8}
      maxDistance={9.6}
      minPolarAngle={0.32}
      maxPolarAngle={Math.PI * 0.47}
      rotateSpeed={0.62}
      target={[...POSE_A.target]}
      onStart={handleOrbitStart}
      onEnd={handleOrbitEnd}
    />
  )
}
