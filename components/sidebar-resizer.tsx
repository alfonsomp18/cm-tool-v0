"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

const WIDTH_KEY = "sidebar-width"
const MIN_WIDTH = 224
const DEFAULT_WIDTH = 288 // Tailwind w-72
const MAX_WIDTH = 448
const KEY_STEP = 16

const clamp = (value: number, max: number) => Math.round(Math.min(max, Math.max(MIN_WIDTH, value)))

/**
 * The user's preferred sidebar width, remembered in this browser. `width` is null until they choose one.
 * The sidebar never takes more than 40% of the window; a narrower window doesn't overwrite the preference.
 */
export function useSidebarWidth() {
  const [preferred, setPreferred] = useState<number | null>(null)
  const [max, setMax] = useState(MAX_WIDTH)

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(WIDTH_KEY))
      if (saved > 0) setPreferred(clamp(saved, MAX_WIDTH))
    } catch {
      // Storage can be blocked; the sidebar just keeps its default width.
    }
    const fit = () => setMax(clamp(window.innerWidth * 0.4, MAX_WIDTH))
    fit()
    window.addEventListener("resize", fit)
    return () => window.removeEventListener("resize", fit)
  }, [])

  function save(next: number | null) {
    setPreferred(next)
    try {
      if (next === null) localStorage.removeItem(WIDTH_KEY)
      else localStorage.setItem(WIDTH_KEY, String(next))
    } catch {
      // Not persisted; still applies for this visit.
    }
  }

  const width = preferred === null ? null : clamp(preferred, max)
  return { width, max, preview: setPreferred, save }
}

/** Drag or use the arrow keys on the sidebar's edge to resize it. Double-click or Enter restores the default. */
export function SidebarResizeHandle({
  controls,
  width,
  max,
  preview,
  save,
  onDraggingChange,
}: ReturnType<typeof useSidebarWidth> & { controls: string; onDraggingChange: (dragging: boolean) => void }) {
  const drag = useRef<{ x: number; from: number; to: number | null } | null>(null)
  const [dragging, setDragging] = useState(false)
  const current = width ?? DEFAULT_WIDTH

  function setDrag(active: boolean) {
    setDragging(active)
    onDraggingChange(active)
  }

  function endDrag() {
    if (!drag.current) return
    const { to } = drag.current
    drag.current = null
    setDrag(false)
    if (to !== null) save(to)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const next = {
      ArrowLeft: clamp(current - KEY_STEP, max),
      ArrowRight: clamp(current + KEY_STEP, max),
      Home: MIN_WIDTH,
      End: max,
      Enter: null,
    }[e.key]
    if (next === undefined) return
    e.preventDefault()
    // Already at a limit: don't replace a wider saved width with this window's cap.
    if (next !== current) save(next)
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-controls={controls}
      aria-valuenow={current}
      aria-valuemin={MIN_WIDTH}
      aria-valuemax={max}
      aria-valuetext={`${current} pixels`}
      title="Drag to resize. Double-click to reset."
      onKeyDown={onKeyDown}
      onDoubleClick={() => save(null)}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.preventDefault() // Otherwise dragging selects the page text. Also keeps the focus ring for keyboard users.
        e.currentTarget.setPointerCapture(e.pointerId)
        const from = e.currentTarget.parentElement?.getBoundingClientRect().width ?? current
        drag.current = { x: e.clientX, from, to: null }
        setDrag(true)
      }}
      onPointerMove={(e) => {
        if (!drag.current) return
        const next = clamp(drag.current.from + e.clientX - drag.current.x, max)
        // A click, or a push against a limit, changes nothing.
        if (drag.current.to === null && next === Math.round(drag.current.from)) return
        drag.current.to = next
        preview(next)
      }}
      onPointerUp={endDrag}
      onLostPointerCapture={endDrag}
      className={cn(
        "absolute inset-y-0 -right-[5px] z-10 w-2 cursor-col-resize touch-none focus-ring",
        "after:absolute after:inset-y-0 after:left-0.5 after:w-0.5 after:transition-colors",
        "hover:after:bg-primary focus-visible:after:bg-primary",
        "forced-colors:hover:after:bg-[Highlight] forced-colors:focus-visible:after:bg-[Highlight]",
        dragging && "after:bg-primary forced-colors:after:bg-[Highlight]",
      )}
    />
  )
}
