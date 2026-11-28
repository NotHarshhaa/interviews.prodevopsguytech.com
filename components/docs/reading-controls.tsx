"use client"

import { useEffect, useState } from "react"
import { ArrowUp02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { HitArea } from "@/components/site/hit-area"
import { cn } from "@/lib/utils"

function ReadingControls() {
  const [progress, setProgress] = useState(0)
  const [showTop, setShowTop] = useState(false)

  useEffect(() => {
    let frame = 0

    const update = () => {
      const doc = document.documentElement
      const maxScroll = doc.scrollHeight - window.innerHeight
      if (maxScroll <= 120) {
        setProgress(0)
        setShowTop(false)
        return
      }
      const y = window.scrollY
      setProgress(Math.min(1, Math.max(0, y / maxScroll)))
      setShowTop(y > 480)
    }

    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [])

  return (
    <>
      {progress > 0 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-16 right-0 left-0 z-30 h-0.5 bg-transparent"
        >
          <div
            className="h-full origin-left bg-graph-accent transition-[transform] duration-75 ease-out"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
      ) : null}

      <button
        aria-label="Back to top"
        className={cn(
          "fixed right-3 bottom-3 z-30 inline-flex items-center gap-1.5 border border-graph-frame bg-background/95 px-2.5 py-1.5 font-mono text-xs text-muted-foreground backdrop-blur-sm transition-[opacity,transform,color,border-color] duration-150 hover:border-foreground/50 hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none sm:right-5 sm:bottom-5 xl:right-8 xl:bottom-6",
          showTop
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-2 opacity-0"
        )}
        onClick={() => {
          const reduce = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches
          window.scrollTo({
            top: 0,
            behavior: reduce ? "auto" : "smooth",
          })
        }}
        tabIndex={showTop ? 0 : -1}
        type="button"
      >
        <HitArea />
        <HugeiconsIcon
          aria-hidden="true"
          className="size-3.5 shrink-0"
          icon={ArrowUp02Icon}
          size={14}
          strokeWidth={1.75}
        />
        <span>top</span>
      </button>
    </>
  )
}

export { ReadingControls }
