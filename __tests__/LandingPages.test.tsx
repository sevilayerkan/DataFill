import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import "@testing-library/jest-dom"
import DataFillUI from "../components/DataFillUI"
import { LandingPageView } from "../components/LandingPageView"
import ToolPage, { generateStaticParams as enParams, generateMetadata as enMetadata } from "../app/[tool]/page"
import TrToolPage, { generateStaticParams as trParams, generateMetadata as trMetadata } from "../app/tr/[tool]/page"
import TrHome, { metadata as trHomeMetadata } from "../app/tr/page"
import { metadata as homeMetadata } from "../app/page"
import { LANDING_PAGES, findLandingPage } from "../lib/pages"

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND")
  },
}))

beforeEach(() => {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
    configurable: true,
  })
})

describe("DataFillUI initial props", () => {
  it("opens the counter tab and keeps the landing URL clean", () => {
    window.history.replaceState(null, "", "/word-counter/")
    render(<DataFillUI initialTab="counter" />)
    expect(screen.getByLabelText("Text to count")).toBeInTheDocument()
    expect(window.location.pathname).toBe("/word-counter/")
    expect(window.location.search).toBe("")
  })

  it("adds ?tab= only when leaving the page's own tab", () => {
    window.history.replaceState(null, "", "/word-counter/")
    render(<DataFillUI initialTab="counter" />)
    fireEvent.click(screen.getByRole("button", { name: "Generate" }))
    expect(window.location.search).toBe("?tab=generate")
  })

  it("opens a specific tool", () => {
    render(<DataFillUI initialTab="tools" initialTool="diff" />)
    expect(screen.getByLabelText("Before")).toBeInTheDocument()
  })

  it("opens a specific misc type", () => {
    render(<DataFillUI initialTab="misc" initialMiscType="uuid" />)
    expect(screen.getByRole("spinbutton")).toBeInTheDocument()
  })

  it("pins the route language over the stored preference", () => {
    window.localStorage.setItem("datafill-language", "en")
    render(<DataFillUI initialLanguage="tr" />)
    expect(screen.getByText("Metin Üret")).toBeInTheDocument()
    expect(document.documentElement.lang).toBe("tr")
  })

  it("does not persist a route language the user did not choose", () => {
    window.localStorage.setItem("datafill-language", "en")
    render(<DataFillUI initialLanguage="tr" />)
    expect(window.localStorage.getItem("datafill-language")).toBe("en")
  })

  it("keeps English landing pages in English after a Turkish visit", () => {
    window.localStorage.setItem("datafill-language", "tr")
    render(<DataFillUI initialLanguage="en" initialTab="counter" />)
    expect(screen.getByLabelText("Text to count")).toBeInTheDocument()
    expect(window.localStorage.getItem("datafill-language")).toBe("tr")
  })

  it("persists an explicit choice made on a landing page", () => {
    render(<DataFillUI initialLanguage="en" />)
    fireEvent.click(screen.getByRole("button", { name: "Settings" }))
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Turkish" }))
    expect(screen.getByText("Metin Üret")).toBeInTheDocument()
    expect(window.localStorage.getItem("datafill-language")).toBe("tr")
  })

  it("still restores the stored language without a route language", () => {
    window.localStorage.setItem("datafill-language", "tr")
    render(<DataFillUI />)
    expect(screen.getByText("Metin Üret")).toBeInTheDocument()
  })

  it("lets share links override the landing tab", () => {
    window.history.replaceState(null, "", "/word-counter/?tool=diff")
    render(<DataFillUI initialTab="counter" />)
    expect(screen.getByLabelText("Before")).toBeInTheDocument()
  })
})

describe("LandingPageView", () => {
  it("renders the page title as H1 and JSON-LD", () => {
    const page = findLandingPage("password-generator")!
    const { container } = render(<LandingPageView page={page} />)
    expect(screen.getByRole("heading", { level: 1, name: page.title })).toBeInTheDocument()
    const ld = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.innerHTML)
    expect(ld).toMatchObject({ "@type": "WebApplication", name: page.title, inLanguage: "en" })
    expect(ld.url.endsWith("/password-generator/")).toBe(true)
  })
})

describe("landing routes", () => {
  it("prerenders every English page and every Turkish sub-page", () => {
    expect(enParams().map((p) => p.tool)).toEqual(
      LANDING_PAGES.filter((p) => p.lang === "en").map((p) => p.path),
    )
    expect(trParams().map((p) => `tr/${p.tool}`)).toEqual(
      LANDING_PAGES.filter((p) => p.path.startsWith("tr/")).map((p) => p.path),
    )
  })

  it("renders an English tool page with metadata", async () => {
    const params = Promise.resolve({ tool: "word-counter" })
    render(await ToolPage({ params }))
    expect(screen.getByLabelText("Text to count")).toBeInTheDocument()
    expect((await enMetadata({ params })).alternates?.canonical).toBe("/word-counter/")
  })

  it("renders a Turkish tool page in Turkish", async () => {
    const params = Promise.resolve({ tool: "kelime-sayaci" })
    render(await TrToolPage({ params }))
    expect(screen.getByLabelText("Sayılacak metin")).toBeInTheDocument()
    expect((await trMetadata({ params })).alternates?.canonical).toBe("/tr/kelime-sayaci/")
  })

  it("404s unknown slugs and Turkish slugs on the English route", async () => {
    await expect(ToolPage({ params: Promise.resolve({ tool: "nope" }) })).rejects.toThrow("NEXT_NOT_FOUND")
    await expect(ToolPage({ params: Promise.resolve({ tool: "tr" }) })).rejects.toThrow("NEXT_NOT_FOUND")
    await expect(TrToolPage({ params: Promise.resolve({ tool: "nope" }) })).rejects.toThrow("NEXT_NOT_FOUND")
    expect(await enMetadata({ params: Promise.resolve({ tool: "nope" }) })).toEqual({})
    expect(await trMetadata({ params: Promise.resolve({ tool: "nope" }) })).toEqual({})
  })

  it("renders the Turkish home", () => {
    render(<TrHome />)
    expect(screen.getByText("Metin Üret")).toBeInTheDocument()
    expect(trHomeMetadata.alternates?.canonical).toBe("/tr/")
  })

  it("links the English home to the Turkish home", () => {
    expect(homeMetadata.alternates).toEqual({
      canonical: "/",
      languages: { en: "/", tr: "/tr/", "x-default": "/" },
    })
  })
})
