import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { CINEMA_META, ROOM } from '../../data/cinema'
import { useCinemaStore } from '../../store/useCinemaStore'
import { ScreenColorSampler } from '../../three/screenSampler'

const SCREEN_COLOR_ON = new THREE.Color('#E8E3DC')
const SCREEN_COLOR_OFF = new THREE.Color('#48444E')
const SCREEN_EMISSIVE_ON = new THREE.Color('#D9D3CA')
const SCREEN_EMISSIVE_OFF = new THREE.Color('#2E2B34')

const ACTUAL_W = 854
const ACTUAL_H = 380
const FILM_W = 1280
const FILM_H = 570
const LOOP_DURATION = 16.0
const OUTRO_DURATION_THRESHOLD = 32.2
const OUTRO_JUMP_TIME = 31.5
const FADE_EDGE_SEC = 0.25

function hash1(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

function drawEclipseScene(ctx: CanvasRenderingContext2D, t: number, alpha: number) {
  if (alpha <= 0.005) return
  ctx.save()
  ctx.globalAlpha = alpha

  const sky = ctx.createLinearGradient(0, 0, 0, FILM_H)
  sky.addColorStop(0.0, '#0C1224')
  sky.addColorStop(0.32, '#1A263E')
  sky.addColorStop(0.62, '#9A4818')
  sky.addColorStop(0.76, '#F29A32')
  sky.addColorStop(0.84, '#241822')
  sky.addColorStop(1.0, '#07090F')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, FILM_W, FILM_H)

  const sunX = FILM_W * (0.48 + Math.sin(t * 0.25) * 0.03)
  const sunY = FILM_H * (0.58 - t * 0.015)

  const corona = ctx.createRadialGradient(sunX, sunY, 36, sunX, sunY, 420)
  corona.addColorStop(0.0, 'rgba(255, 240, 195, 0.95)')
  corona.addColorStop(0.18, 'rgba(255, 178, 72, 0.75)')
  corona.addColorStop(0.45, 'rgba(218, 96, 24, 0.28)')
  corona.addColorStop(1.0, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = corona
  ctx.fillRect(0, 0, FILM_W, FILM_H)

  const flare = ctx.createLinearGradient(sunX - 540, sunY, sunX + 540, sunY)
  flare.addColorStop(0.0, 'rgba(255, 196, 110, 0)')
  flare.addColorStop(0.42, 'rgba(255, 212, 140, 0.18)')
  flare.addColorStop(0.5, 'rgba(255, 244, 212, 0.72)')
  flare.addColorStop(0.58, 'rgba(255, 212, 140, 0.18)')
  flare.addColorStop(1.0, 'rgba(255, 196, 110, 0)')
  ctx.fillStyle = flare
  ctx.fillRect(0, sunY - 6, FILM_W, 12)

  ctx.beginPath()
  ctx.arc(sunX, sunY, 74, 0, Math.PI * 2)
  ctx.fillStyle = '#0A0910'
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(255, 224, 150, 0.82)'
  ctx.stroke()

  const layers = [
    { base: 0.72, amp: 52, freq: 0.0042, phase: 0.4, color: '#1B2234' },
    { base: 0.77, amp: 38, freq: 0.0065, phase: 2.1, color: '#111622' },
  ]
  for (const layer of layers) {
    ctx.beginPath()
    ctx.moveTo(0, FILM_H)
    for (let x = 0; x <= FILM_W; x += 24) {
      const y =
        FILM_H * layer.base -
        Math.sin(x * layer.freq + layer.phase) * layer.amp -
        Math.cos(x * layer.freq * 2.3 + layer.phase) * (layer.amp * 0.35)
      ctx.lineTo(x, y)
    }
    ctx.lineTo(FILM_W, FILM_H)
    ctx.closePath()
    ctx.fillStyle = layer.color
    ctx.fill()
  }

  const waterY = FILM_H * 0.79
  const waterGrad = ctx.createLinearGradient(0, waterY, 0, FILM_H)
  waterGrad.addColorStop(0.0, '#1D1824')
  waterGrad.addColorStop(1.0, '#05070B')
  ctx.fillStyle = waterGrad
  ctx.fillRect(0, waterY, FILM_W, FILM_H - waterY)

  for (let i = 0; i < 24; i++) {
    const ry = waterY + 6 + i * 5.2
    const w = 180 - i * 4 + Math.sin(t * 2.2 + i) * 32
    const shimmerAlpha = (1 - i / 24) * 0.42
    ctx.fillStyle = `rgba(255, 192, 96, ${shimmerAlpha})`
    ctx.fillRect(sunX - w * 0.5 + Math.sin(t * 1.4 + i * 0.8) * 14, ry, w, 2)
  }

  ctx.restore()
}

function drawTwilightScene(ctx: CanvasRenderingContext2D, t: number, alpha: number) {
  if (alpha <= 0.005) return
  ctx.save()
  ctx.globalAlpha = alpha

  const sky = ctx.createLinearGradient(0, 0, 0, FILM_H)
  sky.addColorStop(0.0, '#041226')
  sky.addColorStop(0.42, '#0A2F56')
  sky.addColorStop(0.7, '#167B9C')
  sky.addColorStop(0.8, '#0D3B56')
  sky.addColorStop(1.0, '#040B14')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, FILM_W, FILM_H)

  for (let band = 0; band < 3; band++) {
    ctx.beginPath()
    const baseY = FILM_H * (0.24 + band * 0.14)
    ctx.moveTo(0, baseY)
    for (let x = 0; x <= FILM_W; x += 28) {
      const wave =
        Math.sin(x * 0.004 + t * (0.65 + band * 0.18) + band * 1.7) * (36 - band * 6) +
        Math.cos(x * 0.009 - t * 0.45 + band) * 18
      ctx.lineTo(x, baseY + wave)
    }
    ctx.lineTo(FILM_W, baseY + 130)
    ctx.lineTo(0, baseY + 130)
    ctx.closePath()
    const auroraGrad = ctx.createLinearGradient(0, baseY - 40, 0, baseY + 130)
    auroraGrad.addColorStop(0.0, 'rgba(64, 232, 240, 0)')
    auroraGrad.addColorStop(
      0.45,
      band === 1 ? 'rgba(56, 198, 255, 0.36)' : 'rgba(64, 245, 224, 0.28)',
    )
    auroraGrad.addColorStop(1.0, 'rgba(10, 60, 110, 0)')
    ctx.fillStyle = auroraGrad
    ctx.fill()
  }

  const horizonGlow = ctx.createRadialGradient(
    FILM_W * 0.5,
    FILM_H * 0.72,
    20,
    FILM_W * 0.5,
    FILM_H * 0.72,
    560,
  )
  horizonGlow.addColorStop(0.0, 'rgba(125, 235, 255, 0.55)')
  horizonGlow.addColorStop(0.55, 'rgba(28, 130, 185, 0.22)')
  horizonGlow.addColorStop(1.0, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = horizonGlow
  ctx.fillRect(0, 0, FILM_W, FILM_H)

  ctx.fillStyle = '#04111E'
  ctx.fillRect(0, FILM_H * 0.76, FILM_W, FILM_H * 0.24)
  for (let i = 0; i < 20; i++) {
    const ry = FILM_H * 0.78 + i * 6.5
    const shift = Math.sin(t * 1.1 + i * 0.9) * 35
    const alphaLine = (1 - i / 20) * 0.32
    ctx.fillStyle = `rgba(92, 218, 255, ${alphaLine})`
    ctx.fillRect(FILM_W * 0.25 + shift, ry, FILM_W * 0.5, 2)
  }

  ctx.restore()
}

function drawTitleSlate(ctx: CanvasRenderingContext2D, t: number, alpha: number) {
  if (alpha <= 0.005) return
  ctx.save()
  ctx.globalAlpha = alpha

  const bg = ctx.createRadialGradient(
    FILM_W * 0.5,
    FILM_H * 0.5,
    40,
    FILM_W * 0.5,
    FILM_H * 0.5,
    720,
  )
  bg.addColorStop(0.0, '#1B223C')
  bg.addColorStop(0.6, '#0E1224')
  bg.addColorStop(1.0, '#05060C')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, FILM_W, FILM_H)

  const sweepX = (((t * 0.22) % 1.4) - 0.2) * FILM_W
  const sweep = ctx.createRadialGradient(sweepX, FILM_H * 0.5, 10, sweepX, FILM_H * 0.5, 320)
  sweep.addColorStop(0.0, 'rgba(255, 198, 120, 0.22)')
  sweep.addColorStop(1.0, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = sweep
  ctx.fillRect(0, 0, FILM_W, FILM_H)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#F7F3EC'
  ctx.font = '600 84px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.letterSpacing = '24px'
  ctx.fillText(CINEMA_META.movieTitle.toUpperCase(), FILM_W * 0.5 + 12, FILM_H * 0.47)

  ctx.fillStyle = 'rgba(245, 182, 92, 0.85)'
  ctx.font = '500 18px "JetBrains Mono", monospace'
  ctx.letterSpacing = '8px'
  ctx.fillText(CINEMA_META.screenLabel.toUpperCase(), FILM_W * 0.5 + 4, FILM_H * 0.62)

  ctx.restore()
}

function drawDuskCloudsScene(ctx: CanvasRenderingContext2D, t: number, alpha: number) {
  if (alpha <= 0.005) return
  ctx.save()
  ctx.globalAlpha = alpha

  const sky = ctx.createLinearGradient(0, 0, 0, FILM_H)
  sky.addColorStop(0.0, '#1B0E1A')
  sky.addColorStop(0.35, '#591F20')
  sky.addColorStop(0.65, '#C85A18')
  sky.addColorStop(0.82, '#F09D3C')
  sky.addColorStop(1.0, '#1D0F14')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, FILM_W, FILM_H)

  for (let i = 0; i < 8; i++) {
    const cx = ((i * 220 + t * 28 * (i % 2 === 0 ? 1 : -0.6) + 1600) % 1600) - 160
    const cy = FILM_H * (0.28 + (i % 3) * 0.18)
    const cloud = ctx.createRadialGradient(cx, cy, 20, cx, cy, 240 + (i % 2) * 80)
    cloud.addColorStop(0.0, 'rgba(255, 210, 128, 0.34)')
    cloud.addColorStop(0.5, 'rgba(218, 92, 32, 0.18)')
    cloud.addColorStop(1.0, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = cloud
    ctx.fillRect(cx - 320, cy - 200, 640, 400)
  }

  ctx.restore()
}

function drawSolsticeFrame(ctx: CanvasRenderingContext2D, elapsed: number) {
  const t = elapsed % LOOP_DURATION
  ctx.save()
  ctx.setTransform(ACTUAL_W / FILM_W, 0, 0, ACTUAL_H / FILM_H, 0, 0)
  ctx.fillStyle = '#050609'
  ctx.fillRect(0, 0, FILM_W, FILM_H)

  const fade = 1.2
  const wEclipse =
    t < 4.5
      ? t < fade
        ? t / fade
        : t > 4.5 - fade
          ? (4.5 - t) / fade
          : 1
      : t > LOOP_DURATION - fade
        ? (t - (LOOP_DURATION - fade)) / fade
        : 0
  const wTwilight =
    t >= 3.3 && t < 8.8
      ? t < 3.3 + fade
        ? (t - 3.3) / fade
        : t > 8.8 - fade
          ? (8.8 - t) / fade
          : 1
      : 0
  const wTitle =
    t >= 7.6 && t < 12.6
      ? t < 7.6 + fade
        ? (t - 7.6) / fade
        : t > 12.6 - fade
          ? (12.6 - t) / fade
          : 1
      : 0
  const wDusk =
    t >= 11.4 && t <= LOOP_DURATION
      ? t < 11.4 + fade
        ? (t - 11.4) / fade
        : t > LOOP_DURATION - fade
          ? (LOOP_DURATION - t) / fade
          : 1
      : 0

  drawEclipseScene(ctx, t, Math.max(0, Math.min(1, wEclipse)))
  drawTwilightScene(ctx, t, Math.max(0, Math.min(1, wTwilight)))
  drawTitleSlate(ctx, t, Math.max(0, Math.min(1, wTitle)))
  drawDuskCloudsScene(ctx, t, Math.max(0, Math.min(1, wDusk)))

  ctx.fillStyle = 'rgba(255, 244, 224, 0.38)'
  for (let i = 0; i < 42; i++) {
    const px = (hash1(i) * FILM_W + elapsed * (6 + hash1(i + 17) * 14)) % FILM_W
    const py =
      (hash1(i + 91) * FILM_H * 0.78 + Math.sin(elapsed * 0.5 + i) * 12 + FILM_H) % FILM_H
    const r = 0.8 + hash1(i + 41) * 1.6
    ctx.beginPath()
    ctx.arc(px, py, r, 0, Math.PI * 2)
    ctx.fill()
  }

  const vig = ctx.createRadialGradient(
    FILM_W * 0.5,
    FILM_H * 0.5,
    FILM_H * 0.42,
    FILM_W * 0.5,
    FILM_H * 0.5,
    FILM_W * 0.62,
  )
  vig.addColorStop(0.0, 'rgba(0, 0, 0, 0)')
  vig.addColorStop(1.0, 'rgba(0, 0, 0, 0.42)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, FILM_W, FILM_H)
  ctx.restore()
}

function applyCoverFit(tex: THREE.VideoTexture, video: HTMLVideoElement) {
  if (!video.videoWidth || !video.videoHeight) return
  const videoAspect = video.videoWidth / video.videoHeight
  const screenAspect = ROOM.screenWidth / ROOM.screenHeight

  if (videoAspect > screenAspect) {
    const rx = screenAspect / videoAspect
    tex.repeat.set(rx, 1)
    tex.offset.set((1 - rx) * 0.5, 0)
  } else {
    const ry = videoAspect / screenAspect
    tex.repeat.set(1, ry)
    tex.offset.set(0, (1 - ry) * 0.5)
  }
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.needsUpdate = true
}

export function MovieScreen() {
  const lightsDimmed = useCinemaStore((state) => state.lightsDimmed)
  const moviePlaying = useCinemaStore((state) => state.moviePlaying)
  const videoMuted = useCinemaStore((state) => state.videoMuted)

  const screenZ = ROOM.screenZ - ROOM.screenRecessDepth + 0.04

  const blankMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const movieMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const primaryBounceRef = useRef<THREE.PointLight>(null)
  const rearBounceRef = useRef<THREE.PointLight>(null)
  const tintAmbientRef = useRef<THREE.AmbientLight>(null)

  const dimFactorRef = useRef(lightsDimmed ? 0 : 1)
  const playMixRef = useRef(1)
  const elapsedRef = useRef(0.6)
  const canvasAccumRef = useRef(0)
  const sampleAccumRef = useRef(0)

  const targetBounceColorRef = useRef(new THREE.Color('#4B6B64'))
  const currentBounceColorRef = useRef(new THREE.Color('#4B6B64'))
  const samplerRef = useRef<ScreenColorSampler | null>(null)

  const videoReadyRef = useRef(false)
  const videoErrorRef = useRef(false)
  const videoElRef = useRef<HTMLVideoElement | null>(null)
  const canvasElRef = useRef<HTMLCanvasElement | null>(null)
  const canvasTexRef = useRef<THREE.CanvasTexture | null>(null)
  const videoTexRef = useRef<THREE.VideoTexture | null>(null)

  // Fallback canvas texture (paused immediately once /videos/trailer.mp4 reaches readyState >= 2)
  const filmCanvas = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = ACTUAL_W
    canvas.height = ACTUAL_H
    const ctx = canvas.getContext('2d')
    if (ctx) drawSolsticeFrame(ctx, 0.6)
    return canvas
  }, [])

  const canvasTexture = useMemo(() => {
    const tex = new THREE.CanvasTexture(filmCanvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.generateMipmaps = false
    tex.wrapS = THREE.ClampToEdgeWrapping
    tex.wrapT = THREE.ClampToEdgeWrapping
    tex.needsUpdate = true
    return tex
  }, [filmCanvas])

  useEffect(() => {
    samplerRef.current = new ScreenColorSampler()
    canvasElRef.current = filmCanvas
    canvasTexRef.current = canvasTexture

    const video = document.createElement('video')
    video.src = CINEMA_META.videoUrl
    video.crossOrigin = 'anonymous'
    video.autoplay = true
    video.loop = true
    video.playsInline = true
    video.muted = useCinemaStore.getState().videoMuted
    video.preload = 'auto'
    videoElRef.current = video

    const videoTex = new THREE.VideoTexture(video)
    videoTex.colorSpace = THREE.SRGBColorSpace
    videoTex.minFilter = THREE.LinearFilter
    videoTex.magFilter = THREE.LinearFilter
    videoTex.generateMipmaps = false
    videoTex.wrapS = THREE.ClampToEdgeWrapping
    videoTex.wrapT = THREE.ClampToEdgeWrapping
    videoTexRef.current = videoTex

    const tryPlay = () => {
      if (useCinemaStore.getState().moviePlaying) {
        const p = video.play()
        if (p) p.catch(() => {})
      }
    }

    const handleMetadata = () => {
      applyCoverFit(videoTex, video)
      tryPlay()
    }

    const handleReady = () => {
      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        videoReadyRef.current = true
        videoErrorRef.current = false
        applyCoverFit(videoTex, video)
        if (movieMatRef.current) {
          movieMatRef.current.emissiveMap = videoTex
          movieMatRef.current.needsUpdate = true
        }
        tryPlay()
      }
    }

    const handleError = () => {
      videoReadyRef.current = false
      videoErrorRef.current = true
      if (movieMatRef.current) {
        movieMatRef.current.emissiveMap = canvasTexture
        movieMatRef.current.needsUpdate = true
      }
    }

    video.addEventListener('loadedmetadata', handleMetadata)
    video.addEventListener('loadeddata', handleReady)
    video.addEventListener('canplay', handleReady)
    video.addEventListener('error', handleError)
    tryPlay()

    return () => {
      video.removeEventListener('loadedmetadata', handleMetadata)
      video.removeEventListener('loadeddata', handleReady)
      video.removeEventListener('canplay', handleReady)
      video.removeEventListener('error', handleError)
      video.pause()
      video.removeAttribute('src')
      video.load()
      videoTex.dispose()
      canvasTexture.dispose()
      videoReadyRef.current = false
      videoErrorRef.current = false
      videoElRef.current = null
      videoTexRef.current = null
      canvasTexRef.current = null
      canvasElRef.current = null
    }
  }, [filmCanvas, canvasTexture])

  // Sync audio mute & playback without interrupting video
  useEffect(() => {
    const video = videoElRef.current
    if (!video) return
    video.muted = videoMuted
    if (moviePlaying) {
      const p = video.play()
      if (p) p.catch(() => {})
    } else {
      video.pause()
    }
  }, [moviePlaying, videoMuted])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)

    const lightTarget = lightsDimmed ? 0 : 1
    dimFactorRef.current = THREE.MathUtils.damp(dimFactorRef.current, lightTarget, 3.0, dt)
    const f = dimFactorRef.current

    const playTarget = moviePlaying ? 1 : 0
    playMixRef.current = THREE.MathUtils.damp(playMixRef.current, playTarget, 2.8, dt)
    const mix = playMixRef.current

    const video = videoElRef.current
    const usingVideo = Boolean(videoReadyRef.current && video && !videoErrorRef.current)

    // Outro guard for untrimmed 35.166s file: jump cleanly back to 0 before 0:32 black credit/SUBSCRIBE card
    let edgeFade = 1.0
    if (usingVideo && video) {
      const hasDuration = Number.isFinite(video.duration) && video.duration > 0
      const isUntrimmed = hasDuration && video.duration > OUTRO_DURATION_THRESHOLD
      const loopEnd = isUntrimmed ? OUTRO_JUMP_TIME : hasDuration ? video.duration : 0

      if (isUntrimmed && video.currentTime >= OUTRO_JUMP_TIME) {
        video.currentTime = 0
      }

      if (loopEnd > 1.0) {
        const ct = video.currentTime
        if (ct < FADE_EDGE_SEC) {
          edgeFade = THREE.MathUtils.lerp(0.85, 1.0, ct / FADE_EDGE_SEC)
        } else if (ct > loopEnd - FADE_EDGE_SEC) {
          edgeFade = THREE.MathUtils.lerp(0.85, 1.0, Math.max(0, (loopEnd - ct) / FADE_EDGE_SEC))
        }
      }
    }

    // Blank matte screen base (visible only if movie is faded out)
    if (blankMatRef.current) {
      blankMatRef.current.color.lerpColors(SCREEN_COLOR_OFF, SCREEN_COLOR_ON, f)
      blankMatRef.current.emissive.lerpColors(SCREEN_EMISSIVE_OFF, SCREEN_EMISSIVE_ON, f)
      blankMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(0.2, 0.42, f) * (1 - mix)
    }

    // Only animate Solstice fallback canvas when trailer video failed to load / isn't ready
    if (
      moviePlaying &&
      !usingVideo &&
      canvasElRef.current &&
      canvasTexRef.current
    ) {
      elapsedRef.current += dt
      canvasAccumRef.current += dt
      if (canvasAccumRef.current >= 0.033) {
        canvasAccumRef.current = 0
        const ctx = canvasElRef.current.getContext('2d')
        if (ctx) {
          drawSolsticeFrame(ctx, elapsedRef.current)
          canvasTexRef.current.needsUpdate = true
        }
      }
    }

    // Keep peak brightness below Bloom threshold (1.15) so bright 0:30 close-ups stay sharp
    if (movieMatRef.current) {
      const targetTex = usingVideo ? videoTexRef.current : canvasTexRef.current
      if (targetTex && movieMatRef.current.emissiveMap !== targetTex) {
        movieMatRef.current.emissiveMap = targetTex
        movieMatRef.current.needsUpdate = true
      }
      movieMatRef.current.opacity = mix * edgeFade
      movieMatRef.current.emissiveIntensity = mix * THREE.MathUtils.lerp(0.96, 0.84, f)
    }

    // Sample screen bounce RGB at ~10 Hz
    if (mix > 0.02 && samplerRef.current) {
      sampleAccumRef.current += dt
      if (sampleAccumRef.current >= 0.1) {
        sampleAccumRef.current = 0
        const source = usingVideo ? video : canvasElRef.current
        if (source) {
          samplerRef.current.sample(source, targetBounceColorRef.current)
        }
      }
    }

    currentBounceColorRef.current.lerp(targetBounceColorRef.current, 1 - Math.exp(-4.5 * dt))

    if (primaryBounceRef.current) {
      primaryBounceRef.current.color.copy(currentBounceColorRef.current)
      primaryBounceRef.current.intensity = mix * THREE.MathUtils.lerp(24.0, 5.0, f)
    }
    if (rearBounceRef.current) {
      rearBounceRef.current.color.copy(currentBounceColorRef.current)
      rearBounceRef.current.intensity = mix * THREE.MathUtils.lerp(7.5, 1.5, f)
    }
    if (tintAmbientRef.current) {
      tintAmbientRef.current.color.copy(currentBounceColorRef.current)
      tintAmbientRef.current.intensity = mix * THREE.MathUtils.lerp(0.22, 0.05, f)
    }
  })

  return (
    <group name="movie-screen-group">
      <group position={[0, ROOM.screenCenterY, screenZ]}>
        {/* Matte-black shadow gap border */}
        <mesh position={[0, 0, -0.015]} receiveShadow={false} castShadow={false}>
          <planeGeometry args={[ROOM.screenWidth + 0.16, ROOM.screenHeight + 0.16]} />
          <meshBasicMaterial color="#070609" />
        </mesh>

        {/* Blank dark backing surface */}
        <mesh receiveShadow={false} castShadow={false}>
          <planeGeometry args={[ROOM.screenWidth, ROOM.screenHeight]} />
          <meshStandardMaterial
            ref={blankMatRef}
            color="#0B0A0D"
            emissive="#101014"
            emissiveIntensity={0.0}
            roughness={1}
            metalness={0}
          />
        </mesh>

        {/* Active live video projection layer (cover-fit, toneMapped below Bloom threshold) */}
        <mesh position={[0, 0, 0.008]} receiveShadow={false} castShadow={false}>
          <planeGeometry args={[ROOM.screenWidth, ROOM.screenHeight]} />
          <meshStandardMaterial
            ref={movieMatRef}
            color="#000000"
            emissive="#FFFFFF"
            emissiveMap={canvasTexture}
            emissiveIntensity={0.84}
            roughness={1}
            metalness={0}
            toneMapped
            transparent
            opacity={1}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Real-time RGB screen bounce illumination across burgundy recliners */}
      <pointLight
        ref={primaryBounceRef}
        position={[0, ROOM.screenCenterY + 0.15, ROOM.screenZ + 1.8]}
        color="#4B6B64"
        intensity={5}
        distance={15}
        decay={1.4}
      />
      <pointLight
        ref={rearBounceRef}
        position={[0, ROOM.screenCenterY + 0.8, -0.5]}
        color="#4B6B64"
        intensity={1.5}
        distance={12}
        decay={1.6}
      />
      <ambientLight ref={tintAmbientRef} color="#1B222F" intensity={0.05} />
    </group>
  )
}
