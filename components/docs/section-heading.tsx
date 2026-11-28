import { isValidElement, type ReactNode } from "react"

import { cn } from "@/lib/utils"

function plainText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(plainText).join(" ")
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return plainText(node.props.children)
  }
  return ""
}

/** `"box, untitled"` → `box-untitled`. Stable ids for docs section links. */
function sectionId(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

/**
 * A docs section title you can link to. The `#` sits in the left gutter on
 * wide screens and shows on hover or focus, so headings stay aligned.
 */
function SectionHeading({
  id,
  children,
  className,
}: {
  id: string
  children: ReactNode
  className?: string
}) {
  const label = plainText(children).trim() || id

  // The link sits beside the heading, not inside it, so the heading's
  // accessible name stays the title alone.
  return (
    <div className="group/heading relative">
      <a
        aria-label={`Link to ${label}`}
        className="absolute top-0 -left-5 hidden font-mono text-xl leading-7 text-graph-muted opacity-0 transition-opacity duration-150 ease-out group-hover/heading:opacity-100 hover:text-graph-accent focus-visible:opacity-100 sm:block"
        href={`#${id}`}
      >
        #
      </a>
      <h2
        className={cn(
          "scroll-mt-24 text-xl font-semibold tracking-tight text-balance",
          className
        )}
        id={id}
      >
        {children}
      </h2>
    </div>
  )
}

export { SectionHeading, sectionId }
