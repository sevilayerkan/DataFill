import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent, within } from "@testing-library/react"
import "@testing-library/jest-dom"
import { AppMenu } from "../components/AppMenu"

function setup() {
  const props = {
    onNavigateTab: vi.fn(),
    onNavigateMisc: vi.fn(),
    onNavigateTool: vi.fn(),
  }
  render(
    <AppMenu
      language="en"
      activeTab="generate"
      activeMiscType="fullName"
      activeTool="case"
      {...props}
    />,
  )
  const open = () => {
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }))
    return screen.getByRole("dialog", { name: "All features" })
  }
  return { ...props, open }
}

describe("AppMenu", () => {
  it.each(["Generate", "Counter", "Dataset"] as const)("navigates to %s and closes", (label) => {
    const { open, onNavigateTab } = setup()
    const dialog = open()
    fireEvent.click(within(dialog).getByRole("button", { name: new RegExp(`^${label}`) }))
    expect(onNavigateTab).toHaveBeenCalledWith(label.toLowerCase())
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("closes with Escape and returns focus to the menu button", () => {
    const { open } = setup()
    open()
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveFocus()
  })

  it("closes from the backdrop and the close button", () => {
    const { open } = setup()
    const dialog = open()
    fireEvent.click(dialog.firstElementChild as Element)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()

    const again = open()
    fireEvent.click(within(again).getAllByRole("button", { name: "Close menu" })[0])
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("locks body scroll while open", () => {
    const { open } = setup()
    open()
    expect(document.body.style.overflow).toBe("hidden")
    fireEvent.keyDown(document, { key: "Escape" })
    expect(document.body.style.overflow).toBe("")
  })

  it("traps Tab focus inside the panel", () => {
    const { open } = setup()
    const dialog = open()
    const close = within(dialog).getAllByRole("button", { name: "Close menu" })[0]
    expect(close).toHaveFocus()

    // jsdom has no layout, so only the focused element counts as focusable:
    // both directions wrap back onto it instead of leaving the dialog.
    const forward = fireEvent.keyDown(document, { key: "Tab" })
    expect(forward).toBe(false)
    expect(close).toHaveFocus()
    const backward = fireEvent.keyDown(document, { key: "Tab", shiftKey: true })
    expect(backward).toBe(false)
    expect(close).toHaveFocus()
  })

  it("blocks Tab when nothing in the panel is focusable", () => {
    const { open } = setup()
    open()
    ;(document.activeElement as HTMLElement).blur()
    expect(fireEvent.keyDown(document, { key: "Tab" })).toBe(false)
  })

  it("ignores other keys", () => {
    const { open } = setup()
    open()
    expect(fireEvent.keyDown(document, { key: "a" })).toBe(true)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})
