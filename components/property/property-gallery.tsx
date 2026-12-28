"use client"

import { useState } from "react"
import Image from "next/image"
import { AnimatePresence, motion } from "motion/react"

export function PropertyGallery({ images, title }: { images: string[]; title: string }) {
  const [active, setActive] = useState(0)

  return (
    <div>
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={images[active]}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0"
          >
            <Image
              src={images[active]}
              alt={title}
              fill
              priority={active === 0}
              sizes="(min-width: 1024px) 66vw, 100vw"
              className="object-cover"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-3 gap-3">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Ver foto ${index + 1} de ${images.length}`}
              aria-current={active === index}
              className={`relative aspect-[4/3] overflow-hidden rounded-2xl ring-offset-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                active === index ? "ring-2 ring-gold" : "opacity-70 hover:opacity-100"
              }`}
            >
              <Image src={image} alt="" fill sizes="33vw" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
