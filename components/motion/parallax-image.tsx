"use client"

import { useRef } from "react"
import Image from "next/image"
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react"

interface ParallaxImageProps {
  src: string
  alt: string
  sizes: string
  className: string
}

/** Fills its (positioned, overflow-hidden) parent with an image that drifts slightly as the page scrolls. */
export function ParallaxImage({ src, alt, sizes, className }: ParallaxImageProps) {
  const ref = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
  const y = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? ["0%", "0%"] : ["-8%", "8%"])

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      <motion.div style={{ y }} className="absolute inset-x-0 -top-[8%] -bottom-[8%]">
        <Image src={src} alt={alt} fill sizes={sizes} className={className} />
      </motion.div>
    </div>
  )
}
