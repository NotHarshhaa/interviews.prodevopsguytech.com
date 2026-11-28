"use client"

import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { motion, useReducedMotion } from "motion/react"
import {
  CheckmarkCircle02Icon,
  EyeIcon,
  Search01Icon,
  ViewOffSlashIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { CopyButton } from "@/components/docs/copy-button"
import { HitArea } from "@/components/site/hit-area"
import {
  childItems,
  defineItem,
  elementsOf,
  Graph,
  GraphBody,
  GraphProse,
  hasHost,
  isHost,
  itemText,
  listItems,
  paragraphsOf,
  splitDash,
  textOf,
  type GraphFrame,
} from "@/registry/default/graph-frame/graph-frame"
import {
  fadeUp,
  staggerList,
  graphViewport,
} from "@/registry/default/graph-frame/graph-motion"
import { cn } from "@/lib/utils"

type StepState = "done" | "now" | "next"

type StepProps = {
  /** One line. Drawn next to the number. */
  title?: string
  /** now uses the accent. next recedes. done (default) stays plain. */
  state?: StepState
  /** Markdown. The body of the step. */
  children?: ReactNode
}

type StepsProps = {
  title?: string
  children?: ReactNode
  corner?: string
  frame?: GraphFrame
  className?: string
}

/** `<Step title="Install">Run the CLI.</Step>` inside `<Steps>`. */
const Step = defineItem<StepProps>("Step")

/**
 * A numbered procedure or Q&A list. Markdown:
 *
 * ```mdx
 * <Steps title="INSTALL">
 *
 * 1. Copy the source
 *
 *    Run the CLI.
 *
 * </Steps>
 * ```
 *
 * Bold is the current step, italic is next.
 */
function stepsOf(children: ReactNode): StepProps[] {
  const listed = listItems(children)
  if (listed.length === 0) {
    return childItems(children, Step)
  }

  return listed.map((item) => {
    const content = (item.props as { children?: ReactNode }).children
    const paras = paragraphsOf(content)
    const title =
      paras.length > 0
        ? textOf((paras[0]?.props as { children?: ReactNode }).children)
        : splitDash(itemText(item)).label
    const body =
      paras.length > 1
        ? paras.slice(1)
        : paras.length === 0
          ? splitDash(itemText(item)).rest || undefined
          : undefined
    const now = hasHost(content, ["strong", "b"])
    const next = !now && hasHost(content, ["em", "i"])
    return {
      title,
      children: body,
      state: (now ? "now" : next ? "next" : "done") as StepState,
    }
  })
}

function splitQaParts(step: StepProps): {
  prompt: ReactNode | null
  answer: ReactNode[]
} {
  if (step.title || !step.children) {
    return { prompt: null, answer: [] }
  }
  const blocks = elementsOf(step.children)
  if (blocks.length >= 2 && isHost(blocks[0]!, "p")) {
    return { prompt: blocks[0]!, answer: blocks.slice(1) }
  }
  return { prompt: null, answer: [] }
}

const STORAGE_PREFIX = "devops-hub:reviewed:"
const REVIEWED_EVENT = "devops-hub:reviewed"
const memoryReviewed = new Map<string, string>()

function subscribeReviewed(onStoreChange: () => void) {
  const onStorage = () => onStoreChange()
  window.addEventListener(REVIEWED_EVENT, onStoreChange)
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(REVIEWED_EVENT, onStoreChange)
    window.removeEventListener("storage", onStorage)
  }
}

function readReviewedRaw(storageKey: string): string {
  try {
    return localStorage.getItem(storageKey) ?? "[]"
  } catch {
    return memoryReviewed.get(storageKey) ?? "[]"
  }
}

function writeReviewedRaw(storageKey: string, next: Set<number>) {
  const serialized = JSON.stringify([...next])
  if (next.size === 0) {
    memoryReviewed.delete(storageKey)
  } else {
    memoryReviewed.set(storageKey, serialized)
  }
  try {
    if (next.size === 0) {
      localStorage.removeItem(storageKey)
    } else {
      localStorage.setItem(storageKey, serialized)
    }
  } catch {
    // Storage blocked: keep state in memory for this session.
  }
  window.dispatchEvent(new Event(REVIEWED_EVENT))
}

function stepsScopeKey(steps: StepProps[], title?: string) {
  const first = textOf(steps[0]?.children ?? steps[0]?.title ?? "").slice(0, 48)
  const raw = `${title ?? ""}|${steps.length}|${first}`
  let hash = 0
  for (let i = 0; i < raw.length; i += 1) {
    hash = ((hash << 5) - hash + raw.charCodeAt(i)) | 0
  }
  return (hash >>> 0).toString(36)
}

function Steps({ title, children, corner, frame, className }: StepsProps) {
  const pathname = usePathname()
  const reduce = useReducedMotion()
  const item = fadeUp(reduce)
  const list = staggerList(reduce, 0.05)
  const steps = stepsOf(children)

  // Large lists (e.g. 250-question Master Collections) must never wait behind
  // a sequential stagger that hides later questions at opacity 0.
  const animateList = !reduce && steps.length <= 16

  const qaParts = useMemo(() => steps.map(splitQaParts), [steps])
  const isQaList = useMemo(
    () =>
      steps.length >= 3 &&
      qaParts.filter((part) => part.prompt !== null && part.answer.length > 0)
        .length >= Math.ceil(steps.length / 2),
    [qaParts, steps.length]
  )

  const [practiceMode, setPracticeMode] = useState(false)
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set())
  const [filter, setFilter] = useState("")

  const scopeKey = useMemo(() => stepsScopeKey(steps, title), [steps, title])
  const storageKey = `${STORAGE_PREFIX}${pathname}#${scopeKey}`
  const reviewedRaw = useSyncExternalStore(
    subscribeReviewed,
    () => (isQaList ? readReviewedRaw(storageKey) : "[]"),
    () => "[]"
  )

  const reviewed = useMemo(() => {
    try {
      const parsed: unknown = JSON.parse(reviewedRaw)
      if (Array.isArray(parsed)) {
        return new Set(
          parsed.filter(
            (n): n is number =>
              typeof n === "number" && Number.isInteger(n) && n >= 0
          )
        )
      }
    } catch {
      // Ignore malformed stored state.
    }
    return new Set<number>()
  }, [reviewedRaw])

  function persistReviewed(next: Set<number>) {
    writeReviewedRaw(storageKey, next)
  }

  function toggleReviewed(index: number) {
    const next = new Set(reviewed)
    if (next.has(index)) {
      next.delete(index)
    } else {
      next.add(index)
    }
    persistReviewed(next)
  }

  function toggleReveal(index: number) {
    setRevealed((prev) => {
      const next = new Set(prev)
      if (next.has(index)) {
        next.delete(index)
      } else {
        next.add(index)
      }
      return next
    })
  }

  const searchableTexts = useMemo(() => {
    if (!isQaList || steps.length < 10) return null
    return steps.map((step) =>
      `${step.title ?? ""} ${textOf(step.children)}`.toLowerCase()
    )
  }, [isQaList, steps])

  const filterTokens = useMemo(() => {
    const normalized = filter.trim().toLowerCase()
    return normalized ? normalized.split(/\s+/).filter(Boolean) : []
  }, [filter])

  const visibleEntries = useMemo(() => {
    return steps
      .map((step, index) => ({ step, index, qa: qaParts[index]! }))
      .filter(({ index }) => {
        if (filterTokens.length === 0 || !searchableTexts) return true
        const text = searchableTexts[index] ?? ""
        return filterTokens.every((token) => text.includes(token))
      })
  }, [filterTokens, qaParts, searchableTexts, steps])

  const digits = String(steps.length).length
  const reviewedCount = [...reviewed].filter((i) => i < steps.length).length
  const progressPct =
    steps.length > 0 ? Math.round((reviewedCount / steps.length) * 100) : 0

  return (
    <Graph className={className} corner={corner} frame={frame} title={title}>
      <GraphBody className="flex flex-col gap-6">
        {isQaList ? (
          <div className="flex flex-col gap-3 border-b border-dashed border-graph-frame pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  aria-pressed={practiceMode}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-xs transition-colors duration-150 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none",
                    practiceMode
                      ? "border-graph-accent bg-graph-accent/10 text-graph-accent"
                      : "border-graph-frame text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                  )}
                  onClick={() => {
                    setPracticeMode((prev) => !prev)
                    setRevealed(new Set())
                  }}
                  type="button"
                >
                  <HitArea />
                  <HugeiconsIcon
                    aria-hidden="true"
                    className="size-3.5 shrink-0"
                    icon={practiceMode ? ViewOffSlashIcon : EyeIcon}
                    size={14}
                    strokeWidth={1.75}
                  />
                  <span>
                    {practiceMode
                      ? "practice mode: on"
                      : "practice mode (hide answers)"}
                  </span>
                </button>
                {practiceMode && revealed.size > 0 ? (
                  <button
                    className="font-mono text-xs text-graph-muted underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                    onClick={() => setRevealed(new Set())}
                    type="button"
                  >
                    hide all
                  </button>
                ) : null}
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-graph-muted tabular-nums">
                  {reviewedCount} / {steps.length} reviewed ({progressPct}%)
                </span>
                {reviewedCount > 0 ? (
                  <button
                    className="font-mono text-xs text-graph-muted underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                    onClick={() => persistReviewed(new Set())}
                    type="button"
                  >
                    reset
                  </button>
                ) : null}
              </div>
            </div>

            {steps.length >= 10 ? (
              <div className="flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="steps-filter-input">
                  Filter questions on this page
                </label>
                <div className="relative flex min-w-0 flex-1 items-center border border-graph-frame bg-stage/60 px-2.5">
                  <HugeiconsIcon
                    aria-hidden="true"
                    className="mr-2 size-3.5 shrink-0 text-graph-muted"
                    icon={Search01Icon}
                    size={14}
                    strokeWidth={1.5}
                  />
                  <input
                    className="h-8 min-w-0 flex-1 bg-transparent font-mono text-xs text-foreground placeholder:text-graph-muted focus:outline-none"
                    id="steps-filter-input"
                    onChange={(event) => setFilter(event.target.value)}
                    placeholder={`Filter ${steps.length} questions (e.g. docker, dns, rollback)...`}
                    type="text"
                    value={filter}
                  />
                  {filter ? (
                    <button
                      aria-label="Clear question filter"
                      className="ml-2 font-mono text-xs text-graph-muted hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                      onClick={() => setFilter("")}
                      type="button"
                    >
                      clear
                    </button>
                  ) : null}
                </div>
                {filterTokens.length > 0 ? (
                  <span className="font-mono text-xs text-graph-muted tabular-nums">
                    {visibleEntries.length} match
                    {visibleEntries.length === 1 ? "" : "es"}
                  </span>
                ) : null}
              </div>
            ) : null}

            <div
              aria-hidden="true"
              className="h-0.5 w-full overflow-hidden bg-graph-faint"
            >
              <div
                className="h-full bg-graph-accent transition-[width] duration-200 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        ) : null}

        {visibleEntries.length === 0 ? (
          <div className="flex flex-col items-start gap-3 py-6">
            <p className="font-mono text-sm text-graph-muted">
              No questions match &ldquo;{filter.trim()}&rdquo;.
            </p>
            <button
              className="border border-graph-frame px-3 py-1 font-mono text-xs text-foreground hover:bg-muted/50 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
              onClick={() => setFilter("")}
              type="button"
            >
              Show all {steps.length} questions
            </button>
          </div>
        ) : (
          <motion.ol
            className="flex flex-col"
            initial={animateList ? "hidden" : false}
            role="list"
            variants={animateList ? list : undefined}
            viewport={animateList ? graphViewport : undefined}
            whileInView={animateList ? "show" : undefined}
          >
            {visibleEntries.map(({ step, index, qa }, visibleIndex) => {
              const state = step.state ?? "done"
              const last = visibleIndex === visibleEntries.length - 1
              const live = state === "now"
              const next = state === "next"
              const number = String(index + 1).padStart(
                Math.max(2, digits),
                "0"
              )
              const isReviewed = reviewed.has(index)
              const canHideAnswer =
                isQaList && qa.prompt !== null && qa.answer.length > 0
              const answerHidden =
                canHideAnswer && practiceMode && !revealed.has(index)
              const questionText = qa.prompt
                ? textOf(qa.prompt).trim()
                : step.title ?? ""

              return (
                <motion.li
                  className="flex flex-col scroll-mt-24"
                  key={`${index}-${step.title ?? ""}`}
                  variants={animateList ? item : undefined}
                >
                  <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-x-3">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "tabular-nums select-none",
                        isReviewed
                          ? "text-graph-accent"
                          : live && "text-graph-accent",
                        !isReviewed && next && "text-graph-frame",
                        !isReviewed && !live && !next && "text-graph-muted"
                      )}
                    >
                      {number}
                    </span>
                    <div className="flex min-w-0 flex-col gap-2">
                      {isQaList ? (
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            {canHideAnswer ? (
                              <GraphProse
                                className={cn(
                                  "text-foreground",
                                  isReviewed && "text-foreground/85"
                                )}
                              >
                                {qa.prompt}
                              </GraphProse>
                            ) : step.title ? (
                              <p className="text-pretty text-foreground">
                                {step.title}
                              </p>
                            ) : null}
                          </div>
                          <div className="flex shrink-0 items-center gap-2 pt-0.5">
                            {questionText ? (
                              <CopyButton
                                className="opacity-60 hover:opacity-100"
                                label="Copy question"
                                text={questionText}
                              />
                            ) : null}
                            <button
                              aria-label={
                                isReviewed
                                  ? `Mark question ${index + 1} as unreviewed`
                                  : `Mark question ${index + 1} as reviewed`
                              }
                              aria-pressed={isReviewed}
                              className={cn(
                                "relative inline-flex items-center gap-1 font-mono text-xs transition-colors duration-150 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none",
                                isReviewed
                                  ? "text-graph-accent"
                                  : "text-graph-muted hover:text-foreground"
                              )}
                              onClick={() => toggleReviewed(index)}
                              type="button"
                            >
                              <HitArea />
                              <HugeiconsIcon
                                aria-hidden="true"
                                className="size-3.5 shrink-0"
                                icon={CheckmarkCircle02Icon}
                                size={14}
                                strokeWidth={isReviewed ? 2 : 1.5}
                              />
                              <span className="max-sm:sr-only">
                                {isReviewed ? "reviewed" : "mark"}
                              </span>
                            </button>
                          </div>
                        </div>
                      ) : step.title ? (
                        <p
                          className={cn(
                            "text-pretty",
                            live && "text-graph-accent",
                            next && "text-graph-muted",
                            !live && !next && "text-foreground"
                          )}
                        >
                          {step.title}
                        </p>
                      ) : null}

                      {canHideAnswer ? (
                        answerHidden ? (
                          <button
                            className="group mt-1 flex w-full items-center justify-between gap-3 border border-dashed border-graph-frame bg-stage/50 px-3.5 py-2.5 text-left font-mono text-xs text-graph-muted transition-colors duration-150 hover:border-graph-accent hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                            onClick={() => toggleReveal(index)}
                            type="button"
                          >
                            <span>
                              Answer out loud for 60–90s, then click to reveal
                              model answer
                            </span>
                            <span className="shrink-0 text-graph-accent">
                              [ reveal ]
                            </span>
                          </button>
                        ) : (
                          <>
                            <GraphProse
                              className={cn(
                                next ? "text-graph-muted" : "text-foreground/85"
                              )}
                            >
                              {qa.answer}
                            </GraphProse>
                            {practiceMode ? (
                              <button
                                className="self-start font-mono text-xs text-graph-muted underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                                onClick={() => toggleReveal(index)}
                                type="button"
                              >
                                [ hide answer ]
                              </button>
                            ) : null}
                          </>
                        )
                      ) : step.children ? (
                        <GraphProse
                          className={cn(
                            next ? "text-graph-muted" : "text-foreground/85"
                          )}
                        >
                          {step.children}
                        </GraphProse>
                      ) : null}
                    </div>
                  </div>
                  {last ? null : (
                    <div
                      aria-hidden="true"
                      className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 py-2 select-none"
                    >
                      <span className="mx-auto h-5 site-rule-y" />
                    </div>
                  )}
                </motion.li>
              )
            })}
          </motion.ol>
        )}
      </GraphBody>
    </Graph>
  )
}

export { Step, Steps }
export type { StepProps, StepsProps, StepState }
