import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { render, screen, fireEvent, within, act } from "@testing-library/react"
import "@testing-library/jest-dom"
import DataFillUI from "../components/DataFillUI"

beforeEach(() => {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
    configurable: true,
  })
})

afterEach(() => {
  vi.useRealTimers()
})

function openSettings() {
  fireEvent.click(screen.getByRole("button", { name: "Settings" }))
}

describe("DataFillUI settings menu keyboard and pointer", () => {
  it("moves focus through languages with the arrow keys (wrapping)", () => {
    render(<DataFillUI />)
    openSettings()
    const english = screen.getByRole("menuitemradio", { name: "English" })
    const turkish = screen.getByRole("menuitemradio", { name: "Turkish" })

    fireEvent.keyDown(document, { key: "ArrowDown" })
    expect(english).toHaveFocus()
    fireEvent.keyDown(document, { key: "ArrowDown" })
    expect(turkish).toHaveFocus()
    fireEvent.keyDown(document, { key: "ArrowDown" })
    expect(english).toHaveFocus()
    fireEvent.keyDown(document, { key: "ArrowUp" })
    expect(turkish).toHaveFocus()
  })

  it("closes when clicking outside and refocuses the settings button", () => {
    render(<DataFillUI />)
    openSettings()
    expect(screen.getByRole("menuitemradio", { name: "English" })).toBeInTheDocument()
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole("menuitemradio", { name: "English" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Settings" })).toHaveFocus()
  })

  it("stays open when clicking inside", () => {
    render(<DataFillUI />)
    openSettings()
    fireEvent.mouseDown(screen.getByRole("menuitemradio", { name: "Turkish" }))
    expect(screen.getByRole("menuitemradio", { name: "Turkish" })).toBeInTheDocument()
  })
})

describe("DataFillUI tabs, menu and footer", () => {
  it("switches panels from the tab list", () => {
    render(<DataFillUI />)
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Counter" }))
    expect(screen.getByLabelText("Text to count")).toBeInTheDocument()
    expect(window.location.search).toBe("?tab=counter")
  })

  it("navigates to a main tab from the hamburger menu", () => {
    render(<DataFillUI />)
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }))
    const dialog = screen.getByRole("dialog", { name: "All features" })
    fireEvent.click(within(dialog).getByRole("button", { name: /^Counter/ }))
    expect(screen.getByLabelText("Text to count")).toBeInTheDocument()
  })

  it("toggles the About panel", () => {
    render(<DataFillUI />)
    const about = screen.getByRole("button", { name: "About" })
    expect(about).toHaveAttribute("aria-expanded", "false")
    fireEvent.click(about)
    expect(about).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByRole("heading", { name: "What you can do with DataFill" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Frequently asked questions" })).toBeInTheDocument()
    fireEvent.click(about)
    expect(screen.queryByRole("heading", { name: "Frequently asked questions" })).not.toBeInTheDocument()
  })

  it("restarts the toast timer on repeated copies and hides it after 2s", async () => {
    vi.useFakeTimers()
    render(<DataFillUI />)
    fireEvent.click(screen.getByText("Generate Text"))
    await act(async () => {
      fireEvent.click(screen.getByText("Copy to Clipboard"))
    })
    await act(async () => {
      vi.advanceTimersByTime(1500)
      fireEvent.click(screen.getByText("Copy to Clipboard"))
    })
    expect(screen.getByRole("status")).toBeInTheDocument()
    await act(async () => {
      vi.advanceTimersByTime(1500)
    })
    // The second copy restarted the 2s timer, so the toast is still visible.
    expect(screen.getByRole("status")).toBeInTheDocument()
    await act(async () => {
      vi.advanceTimersByTime(600)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("uses translated labels for footer links in Turkish", () => {
    render(<DataFillUI initialLanguage="tr" />)
    const footer = screen.getByRole("contentinfo")
    expect(within(footer).getByRole("link", { name: "Bana Kahve Ismarla" })).toBeInTheDocument()
    expect(within(footer).getByRole("button", { name: "Destek" })).toBeInTheDocument()
    expect(within(footer).getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/sevilayerkan/DataFill",
    )
  })
})
