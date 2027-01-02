"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { Check, Trash2, Play, AlertTriangle, SlidersHorizontal, MoreHorizontal, Copy, Plus } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { Authority } from "./authorities-data"
import { AddAuthorityDialog } from "./add-authority-dialog"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog"

const actionOptions: Authority["action"][] = ["Create", "Existing", "Update"]

const editableColumns = { name: "name", type: "type", erpCode: "erp_code", location: "location", action: "action" } as const
type EditableField = keyof typeof editableColumns
// An ERP code may be empty (not assigned yet); a name or type may not.
const requiredFields: Partial<Record<EditableField, string>> = { name: "Name", type: "Type", location: "Location" }

type PendingDelete = { type: "bulk"; count: number; hidden: number } | { type: "row"; id: string; name: string }

// The database reports no error when its access rules (an expired session, say) or an earlier delete leave
// nothing to change, so writes ask for the affected ids back and treat none as a failure.
const NOTHING_CHANGED = "nothing was changed. Reload the page to check, and sign in again if asked."

// The name column (and the checkbox and row-menu columns around it) are always shown.
const optionalColumns = [
  { id: "type", label: "Type" },
  { id: "erpCode", label: "ERP Code" },
  { id: "location", label: "Location" },
  { id: "rates", label: "Rates" },
  { id: "rules", label: "Rules" },
  { id: "action", label: "Action" },
  { id: "status", label: "Status" },
] as const
type ColumnId = (typeof optionalColumns)[number]["id"]
type Density = "comfortable" | "compact"

const SAVED_CUE_MS = 2000

const VIEW_PREFS_KEY = "authorities-table-view"
const columnIds = new Set<string>(optionalColumns.map((c) => c.id))

function loadViewPrefs(): { density: Density; hidden: Set<ColumnId> } | null {
  try {
    const raw = window.localStorage.getItem(VIEW_PREFS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return {
      density: parsed.density === "compact" ? "compact" : "comfortable",
      hidden: new Set((Array.isArray(parsed.hidden) ? parsed.hidden : []).filter((id: string) => columnIds.has(id))),
    }
  } catch {
    return null
  }
}

function StatusBadge({ status }: { status: Authority["status"] }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        status === "pending" && "bg-warning/15 text-warning",
        status === "success" && "bg-success/15 text-success",
        status === "error" && "bg-destructive/15 text-destructive",
      )}
    >
      {status}
    </span>
  )
}

// Only the count is stored, so there is nothing to expand: show it as a plain badge, not a button.
function CountPill({ value }: { value: number }) {
  return (
    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 text-[11px] font-semibold text-background">
      {value}
    </span>
  )
}

export function AuthoritiesTable({
  projectId,
  initialAuthorities,
  fetchError,
}: {
  projectId: string
  initialAuthorities: Authority[]
  fetchError: string | null
}) {
  const supabase = useMemo(() => createClient(), [])
  const [rows, setRows] = useState<Authority[]>(initialAuthorities)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  // Unsaved edits are tracked per cell ("<rowId>:<field>"), not per row, so that saving one cell can never
  // mark another cell of the same row as saved. The ref is the up-to-date copy for code that runs after an await.
  const [dirtyCells, setDirtyCells] = useState<Set<string>>(new Set())
  const dirtyRef = useRef(dirtyCells)
  const editVersions = useRef(new Map<string, number>())
  // What the database holds for each edited cell, to go back to, and the edit each pending save is carrying.
  const savedValues = useRef(new Map<string, string>())
  const savingVersions = useRef(new Map<string, number | undefined>())
  const dirtyRowIds = useMemo(() => new Set([...dirtyCells].map((key) => key.split(":")[0])), [dirtyCells])
  // Brief "Saved" confirmation once a row has nothing left to save.
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set())
  const [announcement, setAnnouncement] = useState("")
  const savedTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  useEffect(() => {
    const timers = savedTimers.current
    return () => timers.forEach(clearTimeout)
  }, [])
  const [search, setSearch] = useState("")
  const [actionFilter, setActionFilter] = useState<string>("all")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  // Rows edited since the search or filters last changed. They stay listed, so a row can't vanish
  // from under the cursor when an edit stops it matching.
  const [keptIds, setKeptIds] = useState<Set<string>>(new Set())
  // Kept after the dialog closes, so its text doesn't change while it fades out.
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  // The row to move to once the dialog has closed, and the button to go back to if nothing was added.
  const addedId = useRef<string | null>(null)
  const addOpener = useRef<HTMLButtonElement | null>(null)
  const [density, setDensity] = useState<Density>("comfortable")
  const [hiddenColumns, setHiddenColumns] = useState<Set<ColumnId>>(new Set())
  const [prefsLoaded, setPrefsLoaded] = useState(false)

  // Saved view preferences are read after mount so the server render and first client render match.
  useEffect(() => {
    const prefs = loadViewPrefs()
    if (prefs) {
      setDensity(prefs.density)
      setHiddenColumns(prefs.hidden)
    }
    setPrefsLoaded(true)
  }, [])

  useEffect(() => {
    if (!prefsLoaded) return
    try {
      window.localStorage.setItem(VIEW_PREFS_KEY, JSON.stringify({ density, hidden: [...hiddenColumns] }))
    } catch {
      // Storage can be unavailable (private mode, blocked); the view just won't persist.
    }
  }, [density, hiddenColumns, prefsLoaded])

  const show = (id: ColumnId) => !hiddenColumns.has(id)
  const visibleCount = optionalColumns.length - hiddenColumns.size
  const cellY = density === "compact" ? "py-1" : "py-2"
  const inputY = density === "compact" ? "py-0.5" : "py-1"

  function setColumnVisible(id: ColumnId, visible: boolean) {
    setHiddenColumns((prev) => {
      const next = new Set(prev)
      if (visible) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function copyErpCode(code: string) {
    try {
      await navigator.clipboard.writeText(code)
      toast.success("ERP code copied")
    } catch {
      toast.error("Couldn't copy to the clipboard")
    }
  }

  const typeOptions = useMemo(() => [...new Set(rows.map((r) => r.type))].sort(), [rows])

  const query = search.trim().toLowerCase()
  const filteredRows = rows.filter((r) => {
    if (keptIds.has(r.id)) return true
    if (actionFilter !== "all" && r.action !== actionFilter) return false
    if (typeFilter !== "all" && r.type !== typeFilter) return false
    if (query && !`${r.name} ${r.type} ${r.erpCode}`.toLowerCase().includes(query)) return false
    return true
  })

  const allFilteredSelected = filteredRows.length > 0 && filteredRows.every((r) => selected.has(r.id))

  // Every change to the search or filters goes through here, to let edited rows be filtered again.
  function changeFilter(set: (value: string) => void, value: string) {
    set(value)
    setKeptIds(new Set())
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function askToDelete(next: PendingDelete) {
    setPendingDelete(next)
    setDeleteOpen(true)
  }

  function openAdd(opener: HTMLButtonElement) {
    addOpener.current = opener
    addedId.current = null
    setAddOpen(true)
  }

  function onAdded(authority: Authority) {
    addedId.current = authority.id
    setRows((prev) => [...prev, authority])
    // Don't leave the new row hidden behind the current search or filters.
    changeFilter(setSearch, "")
    setActionFilter("all")
    setTypeFilter("all")
    toast.success(`Added "${authority.name}"`)
  }

  // Focusing the new row's checkbox also scrolls it into view (and doesn't open a phone keyboard).
  function focusAfterAdd(e: Event) {
    e.preventDefault()
    const added = addedId.current && document.getElementById(`select-${addedId.current}`)
    if (added) added.focus()
    else addOpener.current?.focus()
  }

  function toggleSelectAll() {
    setSelected((prev) => {
      const next = new Set(prev)
      filteredRows.forEach((r) => (allFilteredSelected ? next.delete(r.id) : next.add(r.id)))
      return next
    })
  }

  function changeDirtyCells(change: (cells: Set<string>) => void) {
    const next = new Set(dirtyRef.current)
    change(next)
    dirtyRef.current = next
    setDirtyCells(next)
  }

  function hideSaved(id: string) {
    clearTimeout(savedTimers.current.get(id))
    savedTimers.current.delete(id)
    setSavedIds((prev) => {
      if (!prev.has(id)) return prev
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  function showSaved(id: string, name: string) {
    hideSaved(id)
    setSavedIds((prev) => new Set(prev).add(id))
    setAnnouncement(`Saved changes to ${name}`)
    savedTimers.current.set(
      id,
      setTimeout(() => {
        hideSaved(id)
        setAnnouncement("")
      }, SAVED_CUE_MS),
    )
  }

  function forgetRows(ids: string[]) {
    changeDirtyCells((cells) => {
      cells.forEach((key) => ids.includes(key.split(":")[0]) && cells.delete(key))
    })
    ids.forEach(hideSaved)
  }

  // Closing or reloading the tab would silently drop an edit that isn't saved (still typing, or the save failed).
  const hasUnsaved = dirtyCells.size > 0
  useEffect(() => {
    if (!hasUnsaved) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [hasUnsaved])

  function updateField(id: string, field: EditableField, value: string) {
    const key = `${id}:${field}`
    const before = rows.find((r) => r.id === id)
    if (before && !savedValues.current.has(key)) savedValues.current.set(key, before[field])
    editVersions.current.set(key, (editVersions.current.get(key) ?? 0) + 1)
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
    changeDirtyCells((cells) => cells.add(key))
    setKeptIds((prev) => new Set(prev).add(id))
    hideSaved(id)
  }

  function revertField(id: string, field: EditableField) {
    const key = `${id}:${field}`
    const saved = savedValues.current.get(key)
    if (saved === undefined) return
    editVersions.current.set(key, (editVersions.current.get(key) ?? 0) + 1)
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: saved } : r)))
    // A save already on its way will overwrite this value, so keep the cell marked to write it back.
    changeDirtyCells((cells) => (savingVersions.current.has(key) ? cells.add(key) : cells.delete(key)))
  }

  function onCellKeyDown(e: React.KeyboardEvent, id: string, field: EditableField) {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault()
      persistField(id, field)
    } else if (e.key === "Escape" && dirtyRef.current.has(`${id}:${field}`)) {
      e.preventDefault()
      revertField(id, field)
    }
  }

  // `picked` is for dropdowns, which save as soon as a value is chosen, before `rows` shows it.
  async function persistField(id: string, field: EditableField, picked?: string) {
    const key = `${id}:${field}`
    if (!dirtyRef.current.has(key)) return
    const row = rows.find((r) => r.id === id)
    if (!row) return
    const value = picked ?? row[field]
    const required = requiredFields[field]
    if (required && !value.trim()) {
      revertField(id, field)
      toast.error(`${required} can't be empty`)
      return
    }
    const version = editVersions.current.get(key)
    // Enter and then leaving the cell must not send the same edit twice.
    if (savingVersions.current.has(key) && savingVersions.current.get(key) === version) return
    savingVersions.current.set(key, version)

    const { data, error } = await supabase
      .from("authorities")
      .update({ [editableColumns[field]]: value })
      .eq("id", id)
      .select("id")
    if (savingVersions.current.get(key) === version) savingVersions.current.delete(key)

    // A failed cell stays marked, so leaving it again retries.
    if (error || !data?.length) {
      toast.error(`Couldn't save "${row.name}": ${error?.message ?? NOTHING_CHANGED}`)
      // A dropdown has no half-typed text to keep, so it goes back to showing what is saved.
      if (picked !== undefined && editVersions.current.get(key) === version) revertField(id, field)
      return
    }
    savedValues.current.set(key, value)
    // Edited again while this save was in flight (the newer value is still unsaved), or already cleared.
    if (editVersions.current.get(key) !== version || !dirtyRef.current.has(key)) return
    changeDirtyCells((cells) => cells.delete(key))
    if (![...dirtyRef.current].some((other) => other.startsWith(`${id}:`))) showSaved(id, row.name)
  }

  async function removeRow(id: string, name: string) {
    const { data, error } = await supabase.from("authorities").delete().eq("id", id).select("id")
    if (error || !data?.length) {
      toast.error(`Couldn't delete "${name}": ${error?.message ?? NOTHING_CHANGED}`)
      return
    }
    setRows((prev) => prev.filter((r) => r.id !== id))
    setSelected((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
    forgetRows([id])
    toast.success(`Deleted "${name}"`)
  }

  async function deleteSelected() {
    const ids = [...selected]
    const { data, error } = await supabase.from("authorities").delete().in("id", ids).select("id")
    if (error) {
      toast.error(`Couldn't delete selected authorities: ${error.message}`)
      return
    }
    // Only drop what the database says it deleted; the rest stays listed and selected.
    const deleted = new Set<string>((data ?? []).map((r: { id: string }) => r.id))
    setRows((prev) => prev.filter((r) => !deleted.has(r.id)))
    setSelected((prev) => new Set([...prev].filter((id) => !deleted.has(id))))
    forgetRows([...deleted])
    if (deleted.size) toast.success(`Deleted ${deleted.size} ${deleted.size === 1 ? "authority" : "authorities"}`)
    const failed = ids.length - deleted.size
    if (failed) toast.error(`Couldn't delete ${failed} of ${ids.length}: ${NOTHING_CHANGED}`)
  }

  async function confirmPendingDelete() {
    setIsDeleting(true)
    if (pendingDelete?.type === "bulk") await deleteSelected()
    else if (pendingDelete?.type === "row") await removeRow(pendingDelete.id, pendingDelete.name)
    setIsDeleting(false)
    setDeleteOpen(false)
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Always mounted so screen readers hear the message when it changes. */}
      <p role="status" className="sr-only">
        {announcement}
      </p>

      {fetchError && (
        <div className="mx-4 md:mx-6 mt-4 flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Couldn&apos;t load authorities: {fetchError}
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-4 md:px-6">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <input
            type="search"
            aria-label="Search authorities"
            value={search}
            onChange={(e) => changeFilter(setSearch, e.target.value)}
            placeholder="Search by name, type, ERP code..."
            className="min-w-64 flex-1 rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus-visible:border-ring focus-ring"
          />
          <select
            aria-label="Filter by action"
            value={actionFilter}
            onChange={(e) => changeFilter(setActionFilter, e.target.value)}
            className="rounded-lg border border-transparent bg-transparent px-3 py-2 text-sm text-muted-foreground outline-none hover:border-input hover:bg-secondary hover:text-foreground focus-visible:border-ring focus-ring"
          >
            <option value="all">All Actions</option>
            {actionOptions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by type"
            value={typeFilter}
            onChange={(e) => changeFilter(setTypeFilter, e.target.value)}
            className="rounded-lg border border-transparent bg-transparent px-3 py-2 text-sm text-muted-foreground outline-none hover:border-input hover:bg-secondary hover:text-foreground focus-visible:border-ring focus-ring"
          >
            <option value="all">All Types</option>
            {/* Editing can remove the last row of the chosen type; keep it listed so the filter still reads right. */}
            {typeFilter !== "all" && !typeOptions.includes(typeFilter) && <option value={typeFilter}>{typeFilter}</option>}
            {typeOptions.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 gap-1.5 bg-card font-normal text-muted-foreground">
                <SlidersHorizontal />
                View
                {hiddenColumns.size > 0 && (
                  <span className="rounded-full bg-secondary px-1.5 text-[11px] text-foreground">
                    {hiddenColumns.size} hidden
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuLabel>Density</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={density} onValueChange={(v) => setDensity(v as Density)}>
                <DropdownMenuRadioItem value="comfortable">Comfortable</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="compact">Compact</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Columns</DropdownMenuLabel>
              {optionalColumns.map((col) => (
                <DropdownMenuCheckboxItem
                  key={col.id}
                  checked={show(col.id)}
                  onCheckedChange={(checked) => setColumnVisible(col.id, checked)}
                  onSelect={(e) => e.preventDefault()}
                >
                  {col.label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex flex-wrap items-center gap-3 md:border-l md:border-border md:pl-3">
          <span className="text-xs text-muted-foreground">
            {selected.size} of {rows.length} selected
          </span>
          <Button className="h-9 gap-1.5" onClick={(e) => openAdd(e.currentTarget)}>
            <Plus />
            Add authority
          </Button>
          <button
            onClick={() =>
              askToDelete({
                type: "bulk",
                count: selected.size,
                hidden: selected.size - filteredRows.filter((r) => selected.has(r.id)).length,
              })
            }
            disabled={selected.size === 0}
            className="flex items-center gap-1.5 rounded-lg border border-destructive px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
          >
            <Trash2 className="h-4 w-4" />
            Delete Selected{selected.size > 0 ? ` (${selected.size})` : ""}
          </button>
        </div>
      </div>

      {/* Generated banner */}
      <div className="mx-4 md:mx-6 mb-3 rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{rows.length}</span>{" "}
        {rows.length === 1 ? "authority" : "authorities"} in this project
      </div>

      {/* Table */}
      <div className="mx-4 md:mx-6 flex-1 overflow-auto rounded-xl border border-border bg-card">
        <table
          className="w-full border-collapse text-sm"
          style={{ minWidth: `${16 + visibleCount * 6}rem` }}
        >
          <thead className="sticky top-0 z-20 bg-secondary">
            <tr className="text-left text-xs font-semibold text-muted-foreground">
              <th className="sticky left-0 z-10 w-10 min-w-10 bg-secondary px-3 py-3">
                <Checkbox
                  checked={allFilteredSelected}
                  onCheckedChange={toggleSelectAll}
                  aria-label="Select all authorities"
                />
              </th>
              <th className="sticky left-10 z-10 min-w-56 bg-secondary px-3 py-3 shadow-[inset_-1px_0_0_var(--border)]">
                Authority Name
              </th>
              {show("type") && <th className="px-3 py-3">Type</th>}
              {show("erpCode") && <th className="px-3 py-3">ERP Code</th>}
              {show("location") && <th className="px-3 py-3">Location</th>}
              {show("rates") && <th className="px-3 py-3">Rates</th>}
              {show("rules") && <th className="px-3 py-3">Rules</th>}
              {show("action") && <th className="px-3 py-3">Action</th>}
              {show("status") && <th className="px-3 py-3">Status</th>}
              <th className="w-10 px-3 py-3">
                <span className="sr-only">Row actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 && (
              <tr>
                <td colSpan={3 + visibleCount} className="px-3 py-8 text-center text-sm text-muted-foreground">
                  {rows.length === 0 ? "No authorities yet." : "No authorities match your filters."}
                </td>
              </tr>
            )}
            {filteredRows.map((a) => (
              <tr key={a.id} className="group border-t border-border hover:bg-muted">
                <td className={cn("sticky left-0 z-10 w-10 min-w-10 bg-card px-3 group-hover:bg-muted", cellY)}>
                  <Checkbox
                    id={`select-${a.id}`}
                    checked={selected.has(a.id)}
                    onCheckedChange={() => toggle(a.id)}
                    aria-label={`Select ${a.name}`}
                  />
                </td>
                <td
                  className={cn(
                    "sticky left-10 z-10 min-w-56 bg-card px-3 shadow-[inset_-1px_0_0_var(--border)] group-hover:bg-muted",
                    cellY,
                  )}
                >
                  <div className="relative flex items-center">
                    {/* Sits in the cell's left padding, so the name doesn't shift when a marker appears. */}
                    <span className="absolute -left-3 flex w-3 justify-center">
                      {dirtyRowIds.has(a.id) ? (
                        <span
                          role="img"
                          aria-label="Unsaved changes"
                          title="Unsaved changes"
                          className="h-1.5 w-1.5 rounded-full bg-warning forced-colors:bg-[CanvasText]"
                        />
                      ) : savedIds.has(a.id) ? (
                        <span role="img" aria-label="Saved" title="Saved">
                          <Check className="h-3 w-3 text-success" strokeWidth={3} />
                        </span>
                      ) : null}
                    </span>
                    <input
                      aria-label="Authority name"
                      value={a.name}
                      onChange={(e) => updateField(a.id, "name", e.target.value)}
                      onBlur={() => persistField(a.id, "name")}
                      onKeyDown={(e) => onCellKeyDown(e, a.id, "name")}
                      className={cn(
                        "w-full rounded-lg border border-transparent bg-transparent px-2 text-sm outline-none hover:border-input focus:bg-background focus-visible:border-ring focus-ring",
                        inputY,
                      )}
                    />
                  </div>
                </td>
                {show("type") && (
                  <td className={cn("px-3", cellY)}>
                    <input
                      aria-label={`Type for ${a.name}`}
                      value={a.type}
                      onChange={(e) => updateField(a.id, "type", e.target.value)}
                      onBlur={() => persistField(a.id, "type")}
                      onKeyDown={(e) => onCellKeyDown(e, a.id, "type")}
                      className={cn(
                        "w-24 rounded-lg border border-transparent bg-transparent px-2 text-sm outline-none hover:border-input focus:bg-background focus-visible:border-ring focus-ring",
                        inputY,
                      )}
                    />
                  </td>
                )}
                {show("erpCode") && (
                  <td className={cn("px-3", cellY)}>
                    <input
                      aria-label={`ERP code for ${a.name}`}
                      value={a.erpCode}
                      onChange={(e) => updateField(a.id, "erpCode", e.target.value)}
                      onBlur={() => persistField(a.id, "erpCode")}
                      onKeyDown={(e) => onCellKeyDown(e, a.id, "erpCode")}
                      className={cn(
                        "w-24 rounded-lg border border-transparent bg-transparent px-2 text-sm outline-none hover:border-input focus:bg-background focus-visible:border-ring focus-ring",
                        inputY,
                      )}
                    />
                  </td>
                )}
                {show("location") && (
                  <td className={cn("px-3", cellY)}>
                    <input
                      aria-label={`Location for ${a.name}`}
                      value={a.location}
                      onChange={(e) => updateField(a.id, "location", e.target.value)}
                      onBlur={() => persistField(a.id, "location")}
                      onKeyDown={(e) => onCellKeyDown(e, a.id, "location")}
                      className={cn(
                        "w-28 rounded-lg border border-transparent bg-transparent px-2 text-sm outline-none hover:border-input focus:bg-background focus-visible:border-ring focus-ring",
                        inputY,
                      )}
                    />
                  </td>
                )}
                {show("rates") && (
                  <td className={cn("px-3", cellY)}>
                    <CountPill value={a.rates} />
                  </td>
                )}
                {show("rules") && (
                  <td className={cn("px-3", cellY)}>
                    <CountPill value={a.rules} />
                  </td>
                )}
                {show("action") && (
                  <td className={cn("px-3", cellY)}>
                    <Select
                      value={a.action}
                      onValueChange={(action) => {
                        updateField(a.id, "action", action)
                        persistField(a.id, "action", action)
                      }}
                    >
                      <SelectTrigger
                        size="sm"
                        aria-label={`Action for ${a.name}`}
                        className="gap-1 rounded-full border-border bg-background px-2.5 text-xs font-medium text-foreground shadow-none data-[size=sm]:h-7"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {actionOptions.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                )}
                {show("status") && (
                  <td className={cn("px-3", cellY)}>
                    <StatusBadge status={a.status} />
                  </td>
                )}
                <td className={cn("px-3", cellY)}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${a.name}`} className="size-7">
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem disabled={!a.erpCode} onSelect={() => copyErpCode(a.erpCode)}>
                        <Copy />
                        Copy ERP code
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onSelect={() => askToDelete({ type: "row", id: a.id, name: a.name })}
                      >
                        <Trash2 />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer action */}
      <div className="flex justify-end px-4 py-4 md:px-6">
        {/* There is no execution feature yet. aria-disabled (not disabled) keeps the button focusable so the tooltip works on hover and keyboard focus. */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="lg"
              aria-disabled="true"
              onClick={(e) => e.preventDefault()}
              className="cursor-not-allowed opacity-50 hover:bg-primary"
            >
              <Play />
              Proceed to Execution
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">Execution isn&apos;t available yet. Coming soon.</TooltipContent>
        </Tooltip>
      </div>

      <AddAuthorityDialog
        supabase={supabase}
        projectId={projectId}
        typeOptions={typeOptions}
        actionOptions={actionOptions}
        open={addOpen}
        onOpenChange={setAddOpen}
        onAdded={onAdded}
        onCloseAutoFocus={focusAfterAdd}
      />

      <AlertDialog open={deleteOpen} onOpenChange={(open) => !open && !isDeleting && setDeleteOpen(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingDelete?.type === "bulk"
                ? `Delete ${pendingDelete.count} ${pendingDelete.count === 1 ? "authority" : "authorities"}?`
                : `Delete "${pendingDelete?.type === "row" ? pendingDelete.name : ""}"?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              This can&apos;t be undone. This will permanently remove{" "}
              {pendingDelete?.type === "bulk" ? "the selected authorities" : "this authority"} from the database.
              {pendingDelete?.type === "bulk" && pendingDelete.hidden > 0 && (
                <strong className="mt-2 block font-medium text-foreground">
                  {pendingDelete.hidden} of them {pendingDelete.hidden === 1 ? "is" : "are"} hidden by your search or
                  filters.
                </strong>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault() // Stay open, showing "Deleting...", until the database answers.
                confirmPendingDelete()
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
