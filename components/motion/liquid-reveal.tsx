"use client"

import { useEffect, useRef } from "react"
import Image, { getImageProps } from "next/image"

// Brush size in CSS pixels, and how much of the trail fades on each frame.
const BRUSH_RADIUS = 150
const DECAY = 0.018

interface LiquidRevealProps {
  /** Always-visible base image. */
  beforeSrc: string
  /** Image painted under the cursor trail. */
  afterSrc: string
  alt: string
}

/**
 * Full-bleed image with a soft cursor-reveal "brush": moving the pointer
 * paints a decaying trail that uncovers a second image over the base one.
 * Disabled on touch devices and when the user prefers reduced motion.
 */
export function LiquidReveal({
  beforeSrc,
  afterSrc,
  alt,
}: LiquidRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches
    if (prefersReducedMotion || isCoarsePointer) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const radius = BRUSH_RADIUS * dpr
    const diameter = Math.ceil(radius * 2)

    let width = 0
    let height = 0
    let ready = false
    let rafId = 0
    let idle = 0
    let last: { x: number; y: number } | null = null
    let points: { x: number; y: number }[] = []
    // Raw pointer positions since the last frame; mapped onto the canvas once per frame, so a fast mouse
    // never forces a layout read per event (that made the buttons over the hero stutter).
    let pending: { clientX: number; clientY: number }[] = []

    const coverCanvas = document.createElement("canvas")
    const coverCtx = coverCanvas.getContext("2d")
    const brushCanvas = document.createElement("canvas")
    brushCanvas.width = diameter
    brushCanvas.height = diameter
    const brushCtx = brushCanvas.getContext("2d")

    // The soft round brush tip, drawn once and reused by every stamp.
    const tipCanvas = document.createElement("canvas")
    tipCanvas.width = diameter
    tipCanvas.height = diameter
    const tipCtx = tipCanvas.getContext("2d")
    if (tipCtx) {
      const c = diameter / 2
      const gradient = tipCtx.createRadialGradient(c, c, 0, c, c, c)
      gradient.addColorStop(0, "rgba(255,255,255,1)")
      gradient.addColorStop(0.55, "rgba(255,255,255,0.82)")
      gradient.addColorStop(1, "rgba(255,255,255,0)")
      tipCtx.fillStyle = gradient
      tipCtx.fillRect(0, 0, diameter, diameter)
    }

    const afterImage = new window.Image()
    // Through our own image optimizer, like every other photo: loading it straight from Unsplash would hand
    // them the visitor's IP, and the CSP only allows images from this site.
    afterImage.src = getImageProps({ src: afterSrc, alt: "", fill: true, sizes: "100vw" }).props.src

    function drawCover() {
      if (!coverCtx || !afterImage.complete || afterImage.naturalWidth === 0) return
      coverCanvas.width = width
      coverCanvas.height = height
      const scale = Math.max(width / afterImage.naturalWidth, height / afterImage.naturalHeight)
      const w = afterImage.naturalWidth * scale
      const h = afterImage.naturalHeight * scale
      coverCtx.drawImage(afterImage, (width - w) / 2, (height - h) / 2, w, h)
    }

    function resize() {
      const rect = container!.getBoundingClientRect()
      width = Math.round(rect.width * dpr)
      height = Math.round(rect.height * dpr)
      canvas!.width = width
      canvas!.height = height
      canvas!.style.width = `${rect.width}px`
      canvas!.style.height = `${rect.height}px`
      drawCover()
    }

    afterImage.onload = () => {
      ready = true
      resize()
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(container)
    resize()

    function pushPoint(x: number, y: number) {
      if (last) {
        const dx = x - last.x
        const dy = y - last.y
        const dist = Math.hypot(dx, dy)
        const step = Math.max(radius * 0.3, 1)
        const n = Math.min(Math.ceil(dist / step), 60)
        for (let i = 1; i <= n; i++) {
          points.push({ x: last.x + (dx * i) / n, y: last.y + (dy * i) / n })
        }
      } else {
        points.push({ x, y })
      }
      last = { x, y }
    }

    function handlePointerMove(event: PointerEvent) {
      // The brush rests while the cursor is on a link or button, so their hover and press stay crisp.
      if (event.target instanceof Element && event.target.closest("a, button")) {
        last = null
        return
      }
      pending.push({ clientX: event.clientX, clientY: event.clientY })
      start()
    }

    function consumePending() {
      if (pending.length === 0) return
      const rect = canvas!.getBoundingClientRect()
      for (const { clientX, clientY } of pending) {
        const x = (clientX - rect.left) * dpr
        const y = (clientY - rect.top) * dpr
        if (x < -radius || x > width + radius || y < -radius || y > height + radius) {
          last = null
        } else {
          pushPoint(x, y)
        }
      }
      pending = []
    }

    window.addEventListener("pointermove", handlePointerMove)

    function stamp(x: number, y: number) {
      if (!brushCtx || !coverCtx || width === 0 || height === 0) return
      const c = diameter / 2
      brushCtx.clearRect(0, 0, diameter, diameter)
      brushCtx.globalCompositeOperation = "source-over"
      brushCtx.drawImage(tipCanvas, 0, 0)
      brushCtx.globalCompositeOperation = "source-in"
      brushCtx.drawImage(coverCanvas, x - c, y - c, diameter, diameter, 0, 0, diameter, diameter)

      ctx!.globalCompositeOperation = "source-over"
      ctx!.drawImage(brushCanvas, x - c, y - c)
    }

    // The loop only runs while there is a trail to paint or fade; it stops once the canvas is clear and
    // the next pointer move restarts it.
    function start() {
      if (rafId === 0) rafId = requestAnimationFrame(tick)
    }

    function tick() {
      rafId = 0
      if (!ready || width === 0) return
      consumePending()

      if (points.length > 0) {
        idle = 0
      } else {
        idle += 1
        if (idle > 120) return
      }
      rafId = requestAnimationFrame(tick)

      const fade = points.length > 0 ? DECAY : Math.min(DECAY + idle * 0.004, 0.5)
      ctx!.globalCompositeOperation = "destination-out"
      ctx!.fillStyle = `rgba(0,0,0,${fade})`
      ctx!.fillRect(0, 0, width, height)

      if (points.length > 0) {
        for (const point of points) stamp(point.x, point.y)
        points = []
      }

      if (idle === 120) {
        ctx!.clearRect(0, 0, width, height)
      }
    }

    return () => {
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      window.removeEventListener("pointermove", handlePointerMove)
    }
  }, [afterSrc])

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <Image
        src={beforeSrc}
        alt={alt}
        fill
        priority
        // Phones get the 1200px file instead of the 1920px one: sharp enough at that size, and quicker to show.
        sizes="(max-width: 639px) 90vw, 100vw"
        className="object-cover max-sm:object-[30%_50%]"
      />
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
    </div>
  )
}
