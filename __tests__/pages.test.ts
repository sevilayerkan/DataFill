import { describe, it, expect } from "vitest"
import {
  HOME_LANGUAGES,
  LANDING_PAGES,
  OG_IMAGE,
  findLandingPage,
  landingMetadata,
  pagePath,
} from "../lib/pages"
import { TOOL_IDS } from "../lib/text-tools"

describe("pagePath", () => {
  it("adds slashes to match trailingSlash: true", () => {
    expect(pagePath("")).toBe("/")
    expect(pagePath("word-counter")).toBe("/word-counter/")
    expect(pagePath("tr/kelime-sayaci")).toBe("/tr/kelime-sayaci/")
  })
})

describe("LANDING_PAGES", () => {
  it("has unique, URL-safe paths", () => {
    const paths = LANDING_PAGES.map((page) => page.path)
    expect(new Set(paths).size).toBe(paths.length)
    for (const path of paths) expect(path).toMatch(/^[a-z0-9-]+(\/[a-z0-9-]+)?$/)
  })

  it("keeps Turkish pages under /tr and English pages at the root", () => {
    for (const page of LANDING_PAGES) {
      if (page.lang === "tr") expect(page.path === "tr" || page.path.startsWith("tr/")).toBe(true)
      else expect(page.path.startsWith("tr")).toBe(false)
    }
  })

  it("only pairs pages with an existing page in the other language that pairs back", () => {
    for (const page of LANDING_PAGES) {
      if (page.alternate === undefined) continue
      if (page.alternate === "") {
        expect(page.lang).toBe("tr") // Turkish home ↔ English home
        continue
      }
      const other = findLandingPage(page.alternate)
      expect(other, page.path).toBeDefined()
      expect(other?.lang).not.toBe(page.lang)
      expect(other?.alternate).toBe(page.path)
    }
  })

  it("sets tab-specific fields consistently", () => {
    for (const page of LANDING_PAGES) {
      if (page.tool) {
        expect(page.tab).toBe("tools")
        expect(TOOL_IDS).toContain(page.tool)
      }
      if (page.miscType) expect(page.tab).toBe("misc")
      expect(page.title.length).toBeGreaterThan(0)
      expect(page.description.length).toBeGreaterThan(50)
      expect(page.description.length).toBeLessThanOrEqual(200)
    }
  })
})

describe("landingMetadata", () => {
  it("builds canonical, hreflang and social metadata for a paired page", () => {
    const meta = landingMetadata(findLandingPage("word-counter")!)
    expect(meta.title).toBe("Word & Character Counter")
    expect(meta.alternates).toEqual({
      canonical: "/word-counter/",
      languages: { en: "/word-counter/", tr: "/tr/kelime-sayaci/", "x-default": "/word-counter/" },
    })
    expect(meta.openGraph).toMatchObject({ locale: "en_US", url: "/word-counter/", images: [OG_IMAGE] })
    expect(meta.twitter).toMatchObject({ images: [OG_IMAGE.url] })
  })

  it("points x-default at the English page from Turkish pages", () => {
    const meta = landingMetadata(findLandingPage("tr/sifre-olusturucu")!)
    expect(meta.alternates?.languages).toEqual({
      tr: "/tr/sifre-olusturucu/",
      en: "/password-generator/",
      "x-default": "/password-generator/",
    })
    expect(meta.openGraph).toMatchObject({ locale: "tr_TR" })
  })

  it("uses an absolute title for the Turkish home and links it to /", () => {
    const meta = landingMetadata(findLandingPage("tr")!)
    expect(meta.title).toEqual({ absolute: findLandingPage("tr")!.title })
    expect(meta.alternates?.languages).toEqual({ tr: "/tr/", en: "/", "x-default": "/" })
    expect(HOME_LANGUAGES).toEqual({ en: "/", tr: "/tr/", "x-default": "/" })
  })

  it("omits hreflang pairs for single-language pages", () => {
    const meta = landingMetadata(findLandingPage("uuid-generator")!)
    expect(meta.alternates?.languages).toEqual({ en: "/uuid-generator/" })
  })
})
