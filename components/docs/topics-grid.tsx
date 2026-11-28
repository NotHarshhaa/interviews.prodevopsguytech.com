import Link from "next/link"
import { ArrowRight02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { MonoLabel } from "@/components/docs/mono-label"
import { FrameBox } from "@/components/site/corners"
import { docSections } from "@/lib/docs/content"

/**
 * The docs index grid: one frame per section folder, listing its levels
 * and question count, plus a link to the section overview.
 */
async function TopicsGrid() {
  const sections = await docSections()

  return (
    <section className="flex flex-col gap-6">
      <MonoLabel>interview sections</MonoLabel>
      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map((section) => (
          <FrameBox
            key={section.slug}
            className="flex flex-col justify-between gap-4 p-5"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-2">
                <Link
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline-offset-[0.2em] hover:text-graph-accent hover:underline"
                  href={`/docs/${section.slug}`}
                >
                  <span>{section.title}</span>
                  <HugeiconsIcon
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-graph-muted"
                    icon={ArrowRight02Icon}
                    size={14}
                    strokeWidth={1.75}
                  />
                </Link>
                {section.questionCount > 0 ? (
                  <span className="shrink-0 font-mono text-xs text-graph-muted tabular-nums">
                    {section.questionCount}+ q
                  </span>
                ) : null}
              </div>
              <ul className="flex flex-col gap-1.5" role="list">
                {section.items.map((item) => (
                  <li
                    className="flex items-baseline justify-between gap-2"
                    key={item.href}
                  >
                    <Link
                      className="min-w-0 truncate text-muted-foreground underline-offset-[0.2em] transition-colors duration-150 ease-out hover:text-foreground hover:underline"
                      href={item.href}
                    >
                      {item.label}
                    </Link>
                    {item.questionCount > 0 ? (
                      <span className="shrink-0 font-mono text-xs text-graph-muted tabular-nums">
                        {item.questionCount}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          </FrameBox>
        ))}
      </div>
    </section>
  )
}

export { TopicsGrid }
