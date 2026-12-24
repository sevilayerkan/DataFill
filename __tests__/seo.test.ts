import { describe, it, expect } from "vitest"
import sitemap from "../app/sitemap"
import robots from "../app/robots"
import { siteUrl } from "../lib/site"
import { LANDING_PAGES } from "../lib/pages"

describe("sitemap", () => {
  it("exposes the homepage as a weekly entry with hreflang alternates", () => {
    const entries = sitemap()
    expect(entries[0].url).toBe(`${siteUrl}/`)
    expect(entries[0].changeFrequency).toBe("weekly")
    expect(entries[0].priority).toBe(1)
    expect(entries[0].lastModified).toBeInstanceOf(Date)
    expect(entries[0].alternates?.languages).toEqual({ en: `${siteUrl}/`, tr: `${siteUrl}/tr/` })
  })

  it("lists every landing page once, with trailing slashes", () => {
    const entries = sitemap()
    expect(entries).toHaveLength(LANDING_PAGES.length + 1)
    const urls = entries.map((entry) => entry.url)
    expect(new Set(urls).size).toBe(urls.length)
    expect(urls).toContain(`${siteUrl}/word-counter/`)
    expect(urls).toContain(`${siteUrl}/tr/kelime-sayaci/`)
    for (const url of urls) expect(url.endsWith("/")).toBe(true)
  })

  it("links paired pages in both languages", () => {
    const entry = sitemap().find((item) => item.url === `${siteUrl}/word-counter/`)
    expect(entry?.alternates?.languages).toEqual({
      en: `${siteUrl}/word-counter/`,
      tr: `${siteUrl}/tr/kelime-sayaci/`,
    })
    const solo = sitemap().find((item) => item.url === `${siteUrl}/uuid-generator/`)
    expect(solo?.alternates).toBeUndefined()
  })
})

describe("robots", () => {
  it("allows all agents and points at the sitemap", () => {
    expect(robots()).toEqual({
      rules: [{ userAgent: "*", allow: "/" }],
      sitemap: `${siteUrl}/sitemap.xml`,
    })
  })
})
