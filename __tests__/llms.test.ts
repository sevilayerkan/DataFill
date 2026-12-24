import { describe, it, expect } from "vitest"
import { buildLlmsTxt } from "../lib/llms"
import { LANDING_PAGES } from "../lib/pages"
import { siteUrl } from "../lib/site"

describe("buildLlmsTxt", () => {
  it("uses the given base URL for homepage and sitemap", () => {
    const text = buildLlmsTxt("https://example.test/app")
    expect(text).toContain("- Homepage: https://example.test/app/")
    expect(text).toContain("- Sitemap: https://example.test/app/sitemap.xml")
    expect(text).not.toContain("vercel.app")
  })

  it("lists every landing page", () => {
    const text = buildLlmsTxt("https://example.test")
    for (const page of LANDING_PAGES) expect(text).toContain(`(https://example.test/${page.path}/)`)
  })

  it("defaults to siteUrl", () => {
    expect(buildLlmsTxt()).toContain(`- Homepage: ${siteUrl}/`)
  })
})
