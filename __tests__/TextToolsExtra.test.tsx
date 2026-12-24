import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import "@testing-library/jest-dom"
import { TextTools } from "../components/TextTools"

const onCopy = vi.fn()

beforeEach(() => {
  onCopy.mockClear()
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
    configurable: true,
  })
})

function output(): HTMLTextAreaElement {
  return screen.getByLabelText("Result will appear here…") as HTMLTextAreaElement
}

function editOutputAndCopy(value: string) {
  fireEvent.change(output(), { target: { value } })
  expect(output().value).toBe(value)
}

describe("TextTools editable outputs and copy buttons", () => {
  it("lets the case output be edited", () => {
    render(<TextTools onCopy={onCopy} language="en" selectedTool="case" />)
    editOutputAndCopy("edited")
  })

  it("sorts lines Z→A, copies and edits the result", async () => {
    render(<TextTools onCopy={onCopy} language="en" selectedTool="lines" />)
    fireEvent.change(screen.getByLabelText("One entry per line…"), { target: { value: "a\nc\nb" } })
    fireEvent.click(screen.getByRole("button", { name: "Sort Z→A" }))
    expect(output().value).toBe("c\nb\na")
    fireEvent.click(screen.getByRole("button", { name: "Copy" }))
    await waitFor(() => expect(onCopy).toHaveBeenCalledWith("Copied to clipboard!"))
    editOutputAndCopy("x")
  })

  it("copies and edits the whitespace output", async () => {
    render(<TextTools onCopy={onCopy} language="en" selectedTool="ws" />)
    fireEvent.change(screen.getByLabelText("Paste messy text…"), { target: { value: "  a   b  " } })
    fireEvent.click(screen.getByRole("button", { name: "Clean" }))
    fireEvent.click(screen.getByRole("button", { name: "Copy" }))
    await waitFor(() => expect(onCopy).toHaveBeenCalledWith("Copied to clipboard!"))
    editOutputAndCopy("y")
  })

  it("copies and edits the Base64 output", async () => {
    render(<TextTools onCopy={onCopy} language="en" selectedTool="b64" />)
    fireEvent.change(screen.getByLabelText("Text or Base64…"), { target: { value: "hi" } })
    fireEvent.click(screen.getByRole("button", { name: "Encode" }))
    expect(output().value).toBe("aGk=")
    fireEvent.click(screen.getByRole("button", { name: "Copy" }))
    await waitFor(() => expect(onCopy).toHaveBeenCalledWith("Copied to clipboard!"))
    editOutputAndCopy("z")
  })

  it("marks unchanged blank lines in the diff", () => {
    render(<TextTools onCopy={onCopy} language="en" selectedTool="diff" />)
    fireEvent.change(screen.getByLabelText("Before"), { target: { value: "x\n\ny" } })
    fireEvent.change(screen.getByLabelText("After"), { target: { value: "x\n\nz" } })
    expect(screen.getByText("∅")).toBeInTheDocument()
  })
})

describe("TextTools controlled tool", () => {
  it("syncs the share URL when the parent switches tools", () => {
    const { rerender } = render(<TextTools onCopy={onCopy} language="en" selectedTool="case" />)
    rerender(<TextTools onCopy={onCopy} language="en" selectedTool="diff" />)
    const params = new URLSearchParams(window.location.search)
    expect(params.get("tool")).toBe("diff")
    expect(params.get("tab")).toBe("tools")
  })

  it("keeps the URL tool in sync on mount when controlled", () => {
    window.history.replaceState(null, "", "/?tool=b64&type=email")
    render(<TextTools onCopy={onCopy} language="en" selectedTool="b64" />)
    const params = new URLSearchParams(window.location.search)
    expect(params.get("tool")).toBe("b64")
    expect(params.has("type")).toBe(false)
  })
})
