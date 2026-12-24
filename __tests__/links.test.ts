import { describe, it, expect } from "vitest"
import { COFFEE_URL, GITHUB_URL, supportMailto } from "../lib/links"

describe("links", () => {
  it("points GitHub at the project repository", () => {
    expect(GITHUB_URL).toBe("https://github.com/sevilayerkan/DataFill")
  })

  it("uses https for the coffee link", () => {
    expect(COFFEE_URL.startsWith("https://")).toBe(true)
  })

  it("assembles a mailto link", () => {
    expect(supportMailto()).toMatch(/^mailto:[^@\s]+@[^@\s]+\.[a-z]+$/)
  })
})
