import type { Metadata } from "next"
import Link from "next/link"
import { evaluate } from "@mdx-js/mdx"
import * as runtime from "react/jsx-runtime"
import rehypeSlug from "rehype-slug"
import remarkGfm from "remark-gfm"
import { ArrowRight02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { MonoLabel } from "@/components/docs/mono-label"
import { DocsPager } from "@/components/docs/pager"
import { docMdxComponents } from "@/components/docs/mdx-components"
import { TopicsGrid } from "@/components/docs/topics-grid"
import { FrameBox } from "@/components/site/corners"
import { ProseLead } from "@/components/site/prose"
import {
  docHref,
  docPages,
  docSections,
  parseFrontmatter,
  readDoc,
} from "@/lib/docs/content"
import { pageMeta } from "@/lib/seo"

export const dynamic = "force-static"
export const dynamicParams = false

type Params = { params: Promise<{ slug?: string[] }> }

function pathOf(slug: string[] | undefined) {
  return (slug ?? []).join("/")
}

export async function generateStaticParams(): Promise<{ slug: string[] }[]> {
  const [pages, sections] = await Promise.all([docPages(), docSections()])
  return [
    ...pages.map((page) => ({
      slug: page.slug === "" ? [] : page.slug.split("/"),
    })),
    ...sections.map((section) => ({
      slug: section.slug.split("/"),
    })),
  ]
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const path = pathOf(slug)
  const [pages, sections] = await Promise.all([docPages(), docSections()])
  const page = pages.find((entry) => entry.slug === path)
  const section = page
    ? undefined
    : sections.find((entry) => entry.slug === path)

  return pageMeta({
    title: page?.title ?? section?.title,
    description:
      page?.description ||
      section?.description ||
      "DevOps interview questions with detailed answers.",
    path: docHref(path),
  })
}

/**
 * One content page from `content/docs/**`, or a section overview when the
 * URL targets a section folder directly (e.g. `/docs/containers`).
 */
export default async function DocPage({ params }: Params) {
  const { slug } = await params
  const path = pathOf(slug)
  const sections = await docSections()
  const section = sections.find((entry) => entry.slug === path)

  if (section) {
    return (
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {section.title}
          </h1>
          {section.description ? (
            <ProseLead>{section.description}</ProseLead>
          ) : null}
          <p className="font-mono text-xs text-graph-muted tabular-nums">
            {section.items.length} guides · {section.questionCount}+ questions
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {section.items.map((item) => (
            <Link
              className="group block focus-visible:outline-none"
              href={item.href}
              key={item.href}
            >
              <FrameBox className="flex h-full flex-col justify-between gap-4 p-5 transition-colors duration-150 group-hover:bg-muted/40 group-focus-visible:bg-muted/40">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-foreground">
                      {item.label}
                    </span>
                    <HugeiconsIcon
                      aria-hidden="true"
                      className="size-4 shrink-0 text-graph-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-graph-accent"
                      icon={ArrowRight02Icon}
                      size={16}
                      strokeWidth={1.5}
                    />
                  </div>
                  {item.description ? (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  ) : null}
                </div>
                {item.questionCount > 0 ? (
                  <MonoLabel className="font-mono tabular-nums">
                    {item.questionCount} questions
                  </MonoLabel>
                ) : (
                  <MonoLabel className="font-mono">overview</MonoLabel>
                )}
              </FrameBox>
            </Link>
          ))}
        </div>
      </div>
    )
  }

  const raw = await readDoc(path)
  // Frontmatter is metadata, not content; leading import lines are satisfied
  // by `docMdxComponents` — `evaluate` runs as a function body and cannot
  // resolve module imports.
  const { body } = parseFrontmatter(raw)
  const source = body
    .trimStart()
    .replace(/^(?:import[\s\S]*?from\s+["'][^"']+["'];?\s*\n+)+/, "")
    .trim()

  const { default: Content } = await evaluate(source, {
    ...runtime,
    remarkPlugins: [remarkGfm],
    rehypePlugins: [rehypeSlug],
  } as Parameters<typeof evaluate>[1])

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <div className="flex flex-col gap-4">
        <Content components={docMdxComponents} />
      </div>
      {path === "" ? <TopicsGrid /> : null}
      <DocsPager slug={path} />
    </div>
  )
}
