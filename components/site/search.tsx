"use client"

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react"
import { useRouter } from "next/navigation"
import { Dialog } from "@base-ui/react/dialog"
import { Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { HeaderButton } from "@/components/site/header-button"
import { SiteCorners } from "@/components/site/corners"
import type { SearchHit } from "@/lib/docs/content"
import { cn } from "@/lib/utils"
import { HitArea } from "@/components/site/hit-area"

function normalizeText(value: string) {
  return value.toLowerCase().replace(/[/\-_]+/g, " ")
}

type RankedHit = {
  hit: SearchHit
  score: number
  matchedHeading?: string
}

function scoreHit(hit: SearchHit, tokens: string[]): RankedHit | null {
  const titleNorm = normalizeText(hit.title)
  const groupNorm = normalizeText(hit.group)
  const detailNorm = normalizeText(hit.detail)
  const haystackNorm = normalizeText(hit.haystack)

  for (const token of tokens) {
    if (!haystackNorm.includes(token)) {
      return null
    }
  }

  let score = 0
  const joined = tokens.join(" ")
  if (titleNorm === joined) score += 100
  else if (titleNorm.startsWith(joined)) score += 60
  else if (titleNorm.includes(joined)) score += 40

  for (const token of tokens) {
    if (titleNorm.includes(token)) score += 16
    if (groupNorm.includes(token)) score += 10
    if (detailNorm.includes(token)) score += 8
  }

  const matchedHeading = hit.headings.find((heading) => {
    const headingNorm = normalizeText(heading)
    return tokens.some((token) => headingNorm.includes(token))
  })
  if (matchedHeading) {
    score += 12
  }

  return { hit, score, matchedHeading }
}

function HighlightText({
  text,
  tokens,
}: {
  text: string
  tokens: string[]
}) {
  if (tokens.length === 0) {
    return <>{text}</>
  }

  const escaped = tokens
    .filter((token) => token.length >= 2)
    .map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  if (escaped.length === 0) {
    return <>{text}</>
  }

  const regex = new RegExp(`(${escaped.join("|")})`, "gi")
  const parts = text.split(regex)

  return (
    <>
      {parts.map((part, idx) =>
        idx % 2 === 1 ? (
          <mark
            className="bg-graph-accent/20 text-foreground px-0.5"
            key={idx}
          >
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        )
      )}
    </>
  )
}

function SiteSearch({ hits }: { hits: SearchHit[] }) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.defaultPrevented) {
        return
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen((current) => !current)
        setQuery("")
        setActive(0)
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const tokens = useMemo(
    () =>
      normalizeText(query.trim())
        .split(/\s+/)
        .filter(Boolean),
    [query]
  )

  const results = useMemo<RankedHit[]>(() => {
    if (tokens.length === 0) {
      return hits.map((hit) => ({ hit, score: 0 }))
    }

    return hits
      .map((hit) => scoreHit(hit, tokens))
      .filter((entry): entry is RankedHit => entry !== null)
      .sort((a, b) => b.score - a.score)
  }, [hits, tokens])

  useEffect(() => {
    if (!open) {
      return
    }

    requestAnimationFrame(() => inputRef.current?.focus())
  }, [open])

  useEffect(() => {
    if (!open) {
      return
    }

    document
      .getElementById(`search-hit-${active}`)
      ?.scrollIntoView({ block: "nearest" })
  }, [active, open])

  function go(href: string) {
    setOpen(false)
    setQuery("")
    router.push(href)
  }

  function onInputKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (results.length === 0) {
      return
    }

    if (event.key === "ArrowDown") {
      event.preventDefault()
      setActive((index) => (index + 1) % results.length)
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setActive((index) => (index - 1 + results.length) % results.length)
    } else if (event.key === "Home") {
      event.preventDefault()
      setActive(0)
    } else if (event.key === "End") {
      event.preventDefault()
      setActive(results.length - 1)
    } else if (event.key === "Enter") {
      event.preventDefault()
      const entry = results[active]
      if (entry) {
        go(entry.hit.href)
      }
    }
  }

  const groups = useMemo(() => {
    const seen: {
      label: string
      items: { entry: RankedHit; index: number }[]
    }[] = []

    results.forEach((entry, index) => {
      const last = seen[seen.length - 1]
      if (last?.label === entry.hit.group) {
        last.items.push({ entry, index })
        return
      }

      seen.push({ label: entry.hit.group, items: [{ entry, index }] })
    })

    return seen
  }, [results])

  return (
    <Dialog.Root
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) {
          setQuery("")
          setActive(0)
        }
      }}
      open={open}
    >
      <Dialog.Trigger
        render={
          <HeaderButton
            aria-keyshortcuts="Meta+K Control+K"
            className="lg:w-auto lg:gap-2 lg:border lg:border-graph-frame/70 lg:px-2.5 lg:text-xs"
            label="Search"
          />
        }
      >
        <HugeiconsIcon
          className="size-5 shrink-0 sm:size-4"
          icon={Search01Icon}
          size={20}
          strokeWidth={1.5}
        />
        <span className="hidden text-muted-foreground lg:inline">Search</span>
        <kbd className="hidden font-mono text-[11px] text-graph-muted lg:inline">
          ⌘K
        </kbd>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn(
            "graph-motion fixed inset-0 z-50 bg-background/80 backdrop-blur-[2px]",
            "transition-opacity duration-200 ease-out-cubic",
            "data-ending-style:opacity-0 data-starting-style:opacity-0"
          )}
        />
        <Dialog.Popup
          className={cn(
            "graph-motion fixed inset-0 z-50 flex flex-col bg-background",
            "sm:inset-auto sm:top-[16%] sm:left-1/2 sm:w-full sm:max-w-lg sm:-translate-x-1/2",
            "sm:site-rail",
            "origin-top transition-[opacity,transform] duration-200 ease-out-cubic",
            "data-starting-style:scale-95 data-starting-style:opacity-0",
            "data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-150"
          )}
        >
          <SiteCorners className="max-sm:hidden" />
          <Dialog.Title className="sr-only">Search documentation</Dialog.Title>
          <div className="flex items-center gap-3 border-b border-dashed border-site-rail px-4">
            <HugeiconsIcon
              className="size-5 shrink-0 text-graph-muted sm:size-4"
              icon={Search01Icon}
              size={20}
              strokeWidth={1.5}
            />
            <input
              aria-activedescendant={
                results[active] ? `search-hit-${active}` : undefined
              }
              aria-autocomplete="list"
              aria-controls="search-results"
              aria-expanded={open}
              aria-label="Search topics, sections, and guides"
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              className="h-14 min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-graph-muted outline-none sm:h-12"
              onChange={(event) => {
                setQuery(event.target.value)
                setActive(0)
              }}
              onKeyDown={onInputKeyDown}
              placeholder="Search topics, sections, concepts..."
              ref={inputRef}
              role="combobox"
              spellCheck={false}
              type="text"
              value={query}
            />
            {query ? (
              <button
                aria-label="Clear search query"
                className="relative flex size-7 shrink-0 items-center justify-center text-graph-muted hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                onClick={() => {
                  setQuery("")
                  setActive(0)
                  inputRef.current?.focus()
                }}
                type="button"
              >
                <HitArea />
                <HugeiconsIcon
                  aria-hidden="true"
                  className="size-4"
                  icon={Cancel01Icon}
                  size={16}
                  strokeWidth={1.5}
                />
              </button>
            ) : null}
            <Dialog.Close className="relative shrink-0 py-2 text-muted-foreground hover:text-foreground sm:hidden">
              <HitArea />
              Cancel
            </Dialog.Close>
          </div>
          <div
            className="scrollbar-graph min-h-0 flex-1 overflow-y-auto p-2 sm:max-h-[min(25rem,60vh)]"
            id="search-results"
            role="listbox"
          >
            {results.length === 0 ? (
              <div className="flex flex-col items-start gap-2 px-3 py-6">
                <p className="text-muted-foreground">
                  Nothing matches &ldquo;{query.trim()}&rdquo;.
                </p>
                <button
                  className="font-mono text-xs text-graph-accent underline-offset-4 hover:underline"
                  onClick={() => {
                    setQuery("")
                    setActive(0)
                    inputRef.current?.focus()
                  }}
                  type="button"
                >
                  Clear search
                </button>
              </div>
            ) : (
              groups.map((group) => (
                <div className="flex flex-col gap-1 py-2" key={group.label}>
                  <p className="px-3 font-mono text-xs tracking-wide text-graph-muted">
                    {group.label}
                  </p>
                  <ul className="flex flex-col" role="presentation">
                    {group.items.map(({ entry, index }) => {
                      const { hit, matchedHeading } = entry
                      const selected = index === active

                      return (
                        <li key={hit.href} role="presentation">
                          <button
                            aria-selected={selected}
                            className={cn(
                              "flex w-full flex-col gap-0.5 px-3 py-2.5 text-left transition-colors duration-100 focus-visible:outline-none sm:py-2",
                              selected
                                ? "bg-muted text-foreground"
                                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                            )}
                            id={`search-hit-${index}`}
                            onClick={() => go(hit.href)}
                            onMouseEnter={() => setActive(index)}
                            role="option"
                            type="button"
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="min-w-0 truncate text-foreground">
                                <HighlightText
                                  text={hit.title}
                                  tokens={tokens}
                                />
                              </span>
                              {hit.questionCount > 0 ? (
                                <span className="shrink-0 font-mono text-xs text-graph-muted tabular-nums">
                                  {hit.questionCount}q
                                </span>
                              ) : null}
                            </div>
                            <span className="truncate font-mono text-xs text-graph-muted">
                              {matchedHeading ? (
                                <>
                                  {hit.detail} ·{" "}
                                  <HighlightText
                                    text={matchedHeading}
                                    tokens={tokens}
                                  />
                                </>
                              ) : (
                                hit.detail
                              )}
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))
            )}
          </div>
          <div className="flex items-center justify-between border-t border-dashed border-site-rail px-4 py-2 font-mono text-[11px] text-graph-muted max-sm:hidden">
            <span>
              <kbd>↑</kbd> <kbd>↓</kbd> navigate · <kbd>↵</kbd> open ·{" "}
              <kbd>esc</kbd> close
            </span>
            <span className="tabular-nums">
              {results.length} {results.length === 1 ? "page" : "pages"}
            </span>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export { SiteSearch }
