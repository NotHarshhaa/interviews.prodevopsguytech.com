"use client"

import type { CSSProperties, KeyboardEvent } from "react"

import { MonoLabel } from "@/components/docs/mono-label"
import { HitArea } from "@/components/site/hit-area"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useAccent } from "@/hooks/use-accent"
import { accents, setAccent } from "@/lib/accent"
import { cn } from "@/lib/utils"

function Swatch({
  accent,
  selected,
  compact = false,
}: {
  accent: (typeof accents)[number]
  selected: boolean
  compact?: boolean
}) {
  const background =
    accent.id === "theme"
      ? "linear-gradient(135deg, oklch(0.92 0 0) 50%, oklch(0.24 0 0) 50%)"
      : accent.swatch

  const button = (
    <button
      aria-checked={selected}
      aria-label={accent.label}
      className={cn(
        "relative flex items-center justify-center rounded-md transition-colors duration-150 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none",
        compact ? "size-6" : "size-7",
        selected ? "bg-muted ring-1 ring-border/40" : "hover:bg-muted/60"
      )}
      onClick={() => setAccent(accent.id)}
      role="radio"
      tabIndex={selected ? 0 : -1}
      type="button"
    >
      <span
        aria-hidden="true"
        className={cn(
          "overflow-hidden rounded-full",
          compact ? "size-4" : "size-5",
          accent.id === "theme" && "border border-graph-frame"
        )}
        style={{ background } as CSSProperties}
      />
      <HitArea />
    </button>
  )

  return (
    <Tooltip>
      <TooltipTrigger render={button} />
      <TooltipContent side="bottom">{accent.label}</TooltipContent>
    </Tooltip>
  )
}

/**
 * `inline` puts every swatch on one wrapping row. `stacked` gives solids and
 * gradients a row each, for narrow columns like the docs rail.
 */
function AccentPicker({
  layout = "inline",
}: {
  layout?: "inline" | "stacked"
}) {
  const current = useAccent()
  const solids = accents.filter((item) => item.kind === "solid")
  const gradients = accents.filter((item) => item.kind === "gradient")
  const ordered = [...solids, ...gradients]

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : null

    let target: number | null = null
    if (event.key === "Home") {
      target = 0
    } else if (event.key === "End") {
      target = ordered.length - 1
    } else if (step !== null) {
      const idx = ordered.findIndex((item) => item.id === current.id)
      target = (Math.max(idx, 0) + step + ordered.length) % ordered.length
    }

    if (target === null) {
      return
    }

    event.preventDefault()
    const next = ordered[target]
    if (!next) {
      return
    }
    setAccent(next.id)
    const radios =
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')
    radios[target]?.focus()
  }

  if (layout === "stacked") {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <MonoLabel>accent</MonoLabel>
          <span className="font-mono text-xs text-graph-muted">
            {current.label}
          </span>
        </div>
        <TooltipProvider delay={250}>
          <div
            aria-label="accent color"
            className="flex flex-col gap-1"
            onKeyDown={onKeyDown}
            role="radiogroup"
          >
            {[solids, gradients].map((group) => (
              <div className="flex flex-wrap gap-0.5" key={group[0]?.kind}>
                {group.map((accent) => (
                  <Swatch
                    accent={accent}
                    compact
                    key={accent.id}
                    selected={accent.id === current.id}
                  />
                ))}
              </div>
            ))}
          </div>
        </TooltipProvider>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2">
        <MonoLabel>accent</MonoLabel>
        <span className="font-mono text-xs text-graph-muted">
          {current.label}
        </span>
      </div>
      <TooltipProvider delay={250}>
        <div
          aria-label="accent color"
          className="flex flex-wrap items-center gap-1"
          onKeyDown={onKeyDown}
          role="radiogroup"
        >
          {solids.map((accent) => (
            <Swatch
              accent={accent}
              key={accent.id}
              selected={accent.id === current.id}
            />
          ))}
          <span aria-hidden="true" className="mx-1 h-4 w-px bg-graph-frame" />
          {gradients.map((accent) => (
            <Swatch
              accent={accent}
              key={accent.id}
              selected={accent.id === current.id}
            />
          ))}
        </div>
      </TooltipProvider>
    </div>
  )
}

export { AccentPicker }
