import type { MetadataRoute } from "next"

import { docHref, docPages, docSections } from "@/lib/docs/content"
import { SITE_URL } from "@/lib/site"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pages, sections] = await Promise.all([docPages(), docSections()])
  const paths = [
    "/",
    "/about",
    ...pages.map((page) => docHref(page.slug)),
    ...sections.map((section) => `/docs/${section.slug}`),
  ]

  return paths.map((path) => ({
    url: path === "/" ? SITE_URL : new URL(path, SITE_URL).toString(),
  }))
}
