"use client"

import { useEffect, useRef, useState } from "react"
import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { HitArea } from "@/components/site/hit-area"
import { cn } from "@/lib/utils"

function CopyButton({
  text,
  label = "Copy code",
  className,
}: {
  text: string
  label?: string
  className?: string
}) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const textarea = document.createElement("textarea")
      textarea.value = text
      textarea.setAttribute("readonly", "")
      textarea.style.position = "fixed"
      textarea.style.opacity = "0"
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand("copy")
      } finally {
        document.body.removeChild(textarea)
      }
    }

    setCopied(true)
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    timerRef.current = setTimeout(() => setCopied(false), 1800)
  }

  return (
    <button
      aria-label={copied ? "Copied to clipboard" : label}
      className={cn(
        "relative inline-flex items-center gap-1.5 font-mono text-xs text-graph-muted transition-colors duration-150 hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none",
        copied && "text-graph-accent",
        className
      )}
      onClick={onCopy}
      type="button"
    >
      <HitArea />
      <HugeiconsIcon
        aria-hidden="true"
        className="size-3.5 shrink-0"
        icon={copied ? Tick02Icon : Copy01Icon}
        size={14}
        strokeWidth={1.75}
      />
      <span>{copied ? "copied" : "copy"}</span>
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </button>
  )
}

export { CopyButton }
