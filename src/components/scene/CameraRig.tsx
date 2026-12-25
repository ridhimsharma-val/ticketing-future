import { useEffect, useRef, type ComponentRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import gsap from 'gsap'
import { ROOM, SEAT_EYE_HEIGHT, SEAT_MAP } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'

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

function applyOverviewLimits(controls: ComponentRef<typeof OrbitControls>) {
  controls.enablePan = false
  controls.enableZoom = true
  controls.minDistance = 2.8
  controls.maxDistance = 11.8
  controls.minPolarAngle = 0.28
  controls.maxPolarAngle = Math.PI * 0.49
  controls.rotateSpeed = 0.7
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
    0 - eye.x,
    ROOM.screenCenterY - eye.y,
    ROOM.screenZ - eye.z,
  ).normalize()
  const camEnd = eye.clone().sub(lookDir.clone().multiplyScalar(SEAT_ORBIT_RADIUS))
  return { sx, floorY, sz, camEnd, targetEnd: eye }
}

export function CameraRig() {
  const getThree = useThree((state) => state.get)

  const viewMode = useCinemaStore((state) => state.viewMode)
  const activeSeatId = useCinemaStore((state) => state.activeSeatId)
  const isTransitioningCamera = useCinemaStore((state) => state.isTransitioningCamera)
  const setTransitioningCamera = useCinemaStore((state) => state.setTransitioningCamera)

  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const introActiveRef = useRef(false)
  const introCancelledRef = useRef(false)
  const introCompletedRef = useRef(false)
  const introMutatingTierRef = useRef(false)

  const savedOverviewRef = useRef({
    pos: new THREE.Vector3(...POSE_B.pos),
    target: new THREE.Vector3(...POSE_B.target),
    fov: POSE_B.fov,
  })
  const prevViewModeRef = useRef<'overview' | 'seat'>('overview')
  const prevSeatIdRef = useRef<string | null>(null)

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

    // Cancel intro if user clicks a seat or tier pill during intro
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
          perspCam.fov = camProxy.fov
          perspCam.updateProjectionMatrix()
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
    }
  }, [getThree, setTransitioningCamera])

  // Mode transitions: overview <-> seat (2-beat swoop-in), seat-to-seat hop, and smooth exit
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

    // Cancel intro immediately on any view transition
    introCancelledRef.current = true
    introCompletedRef.current = true
    introActiveRef.current = false
    if (timelineRef.current) {
      timelineRef.current.kill()
      timelineRef.current = null
    }

    if (viewMode === 'seat' && activeSeatId && SEAT_MAP[activeSeatId]) {
      const pose = computeSeatedPose(activeSeatId)

      if (prevMode === 'overview') {
        savedOverviewRef.current = {
          pos: perspCam.position.clone(),
          target: controls.target.clone(),
          fov: perspCam.fov,
        }

        const sideSign = pose.sx >= 0 ? -1 : 1
        const beat1Pos = new THREE.Vector3(
          THREE.MathUtils.clamp(pose.sx + sideSign * 0.52, -4.6, 4.6),
          THREE.MathUtils.clamp(pose.floorY + 1.82, 0.9, 5.7),
          THREE.MathUtils.clamp(pose.sz - 2.05, -6.8, 8.9),
        )
        const beat1Target = new THREE.Vector3(pose.sx, pose.floorY + 0.68, pose.sz)

        controls.enabled = false
        setTransitioningCamera(true)

        const proxy = {
          px: perspCam.position.x,
          py: perspCam.position.y,
          pz: perspCam.position.z,
          tx: controls.target.x,
          ty: controls.target.y,
          tz: controls.target.z,
          fov: perspCam.fov,
        }

        const syncCamera = () => {
          perspCam.position.set(proxy.px, proxy.py, proxy.pz)
          perspCam.fov = proxy.fov
          perspCam.updateProjectionMatrix()
          perspCam.lookAt(proxy.tx, proxy.ty, proxy.tz)
        }

        const tl = gsap.timeline({
          onComplete: () => {
            timelineRef.current = null
            perspCam.position.copy(pose.camEnd)
            controls.target.copy(pose.targetEnd)
            perspCam.fov = SEAT_FOV
            perspCam.updateProjectionMatrix()
            applySeatLimits(controls)
            controls.enabled = true
            controls.update()
            setTransitioningCamera(false)
          },
        })

        tl.to(proxy, {
          px: beat1Pos.x,
          py: beat1Pos.y,
          pz: beat1Pos.z,
          tx: beat1Target.x,
          ty: beat1Target.y,
          tz: beat1Target.z,
          fov: 48,
          duration: 0.95,
          ease: 'power2.inOut',
          onUpdate: syncCamera,
        })

        tl.to(proxy, {
          px: pose.camEnd.x,
          py: pose.camEnd.y,
          pz: pose.camEnd.z,
          tx: pose.targetEnd.x,
          ty: pose.targetEnd.y,
          tz: pose.targetEnd.z,
          fov: SEAT_FOV,
          duration: 0.9,
          ease: 'power3.inOut',
          onUpdate: syncCamera,
        })

        timelineRef.current = tl
      } else {
        controls.enabled = false
        setTransitioningCamera(true)

        const proxy = {
          px: perspCam.position.x,
          py: perspCam.position.y,
          pz: perspCam.position.z,
          tx: controls.target.x,
          ty: controls.target.y,
          tz: controls.target.z,
          fov: perspCam.fov,
        }

        const tl = gsap.timeline({
          onComplete: () => {
            timelineRef.current = null
            perspCam.position.copy(pose.camEnd)
            controls.target.copy(pose.targetEnd)
            perspCam.fov = SEAT_FOV
            perspCam.updateProjectionMatrix()
            applySeatLimits(controls)
            controls.enabled = true
            controls.update()
            setTransitioningCamera(false)
          },
        })

        tl.to(proxy, {
          px: pose.camEnd.x,
          py: pose.camEnd.y,
          pz: pose.camEnd.z,
          tx: pose.targetEnd.x,
          ty: pose.targetEnd.y,
          tz: pose.targetEnd.z,
          fov: SEAT_FOV,
          duration: 0.8,
          ease: 'power2.inOut',
          onUpdate: () => {
            perspCam.position.set(proxy.px, proxy.py, proxy.pz)
            perspCam.fov = proxy.fov
            perspCam.updateProjectionMatrix()
            perspCam.lookAt(proxy.tx, proxy.ty, proxy.tz)
          },
        })

        timelineRef.current = tl
      }
      return
    }

    if (prevMode === 'seat' && viewMode === 'overview') {
      const dest = savedOverviewRef.current
      controls.enabled = false
      setTransitioningCamera(true)

      const proxy = {
        px: perspCam.position.x,
        py: perspCam.position.y,
        pz: perspCam.position.z,
        tx: controls.target.x,
        ty: controls.target.y,
        tz: controls.target.z,
        fov: perspCam.fov,
      }

      const syncCamera = () => {
        perspCam.position.set(proxy.px, proxy.py, proxy.pz)
        perspCam.fov = proxy.fov
        perspCam.updateProjectionMatrix()
        perspCam.lookAt(proxy.tx, proxy.ty, proxy.tz)
      }

      const tl = gsap.timeline({
        onComplete: () => {
          timelineRef.current = null
          perspCam.position.copy(dest.pos)
          controls.target.copy(dest.target)
          perspCam.fov = dest.fov
          perspCam.updateProjectionMatrix()
          applyOverviewLimits(controls)
          controls.enabled = true
          controls.update()
          setTransitioningCamera(false)
        },
      })

      const originSeat = prevSeatId ? SEAT_MAP[prevSeatId] : null
      if (originSeat) {
        const [sx, floorY, sz] = originSeat.position
        const sideSign = sx >= 0 ? -1 : 1
        const liftPos = new THREE.Vector3(
          THREE.MathUtils.clamp(sx + sideSign * 0.45, -4.6, 4.6),
          THREE.MathUtils.clamp(floorY + 2.35, 1.0, 5.7),
          THREE.MathUtils.clamp(sz - 1.55, -6.8, 8.9),
        )
        const liftTarget = new THREE.Vector3(sx, floorY + 0.72, sz)

        // Beat 1: lift smoothly UP above headrests so exit never slices cushions
        tl.to(proxy, {
          px: liftPos.x,
          py: liftPos.y,
          pz: liftPos.z,
          tx: liftTarget.x,
          ty: liftTarget.y,
          tz: liftTarget.z,
          fov: 52,
          duration: 0.48,
          ease: 'power2.out',
          onUpdate: syncCamera,
        })

        // Beat 2: glide cleanly to saved overview pose
        tl.to(proxy, {
          px: dest.pos.x,
          py: dest.pos.y,
          pz: dest.pos.z,
          tx: dest.target.x,
          ty: dest.target.y,
          tz: dest.target.z,
          fov: dest.fov,
          duration: 0.87,
          ease: 'power3.inOut',
          onUpdate: syncCamera,
        })
      } else {
        tl.to(proxy, {
          px: dest.pos.x,
          py: dest.pos.y,
          pz: dest.pos.z,
          tx: dest.target.x,
          ty: dest.target.y,
          tz: dest.target.z,
          fov: dest.fov,
          duration: 1.35,
          ease: 'power3.inOut',
          onUpdate: syncCamera,
        })
      }

      timelineRef.current = tl
    }
  }, [viewMode, activeSeatId, getThree, setTransitioningCamera])

  // Keep overview camera strictly inside the auditorium walls & ceiling slab
  useFrame((state) => {
    if (viewMode === 'overview' && !isTransitioningCamera && !introActiveRef.current) {
      state.camera.position.x = THREE.MathUtils.clamp(state.camera.position.x, -4.65, 4.65)
      state.camera.position.y = THREE.MathUtils.clamp(state.camera.position.y, 0.85, 5.75)
      state.camera.position.z = THREE.MathUtils.clamp(state.camera.position.z, -7.0, 9.1)
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      enablePan={false}
      enableZoom
      minDistance={2.8}
      maxDistance={11.8}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI * 0.49}
      rotateSpeed={0.7}
      target={[...POSE_A.target]}
    />
  )
}
