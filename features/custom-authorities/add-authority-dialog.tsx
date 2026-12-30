"use client"

import { useState, type FormEvent } from "react"
import type { SupabaseClient } from "@supabase/supabase-js"
import { mapAuthorityRow, type Authority, type AuthorityRow } from "./authorities-data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const emptyValues = { name: "", type: "", location: "", erpCode: "", action: "Create" as Authority["action"] }

const textFields = [
  { id: "name", label: "Authority name", required: true },
  { id: "type", label: "Type", required: true },
  { id: "location", label: "Location", required: true },
  { id: "erpCode", label: "ERP code (optional)", required: false },
] as const

export function AddAuthorityDialog({
  supabase,
  projectId,
  typeOptions,
  actionOptions,
  open,
  onOpenChange,
  onAdded,
  onCloseAutoFocus,
}: {
  supabase: SupabaseClient
  projectId: string
  typeOptions: string[]
  actionOptions: Authority["action"][]
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdded: (authority: Authority) => void
  onCloseAutoFocus: (e: Event) => void
}) {
  // Kept while the dialog is closed, so closing it by accident doesn't throw away what was typed.
  const [values, setValues] = useState(emptyValues)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (saving) return
    const name = values.name.trim()
    const type = values.type.trim()
    const location = values.location.trim()
    const blank = !name ? "Authority name" : !type ? "Type" : !location ? "Location" : null
    if (blank) {
      setError(`${blank} can't be empty`)
      return
    }

    setError(null)
    setSaving(true)
    const { data, error } = await supabase
      .from("authorities")
      .insert({
        project_id: projectId,
        name,
        type,
        location,
        erp_code: values.erpCode.trim(),
        action: values.action,
        status: "pending",
      })
      .select("*")
      .single()
    setSaving(false)

    if (error || !data) {
      setError(`Couldn't add the authority: ${error?.message ?? "nothing was saved. Reload the page and try again."}`)
      return
    }
    setValues(emptyValues)
    onAdded(mapAuthorityRow(data as AuthorityRow))
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (saving) return
        if (!next) setError(null)
        onOpenChange(next)
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-sm" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>Add authority</DialogTitle>
          <DialogDescription>Added to the current project with a pending status.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4">
          {textFields.map((field) => (
            <div key={field.id} className="flex flex-col gap-2">
              <Label htmlFor={`add-authority-${field.id}`}>{field.label}</Label>
              <Input
                id={`add-authority-${field.id}`}
                required={field.required}
                autoComplete="off"
                list={field.id === "type" ? "add-authority-types" : undefined}
                value={values[field.id]}
                onChange={(e) => setValues((prev) => ({ ...prev, [field.id]: e.target.value }))}
              />
            </div>
          ))}
          <datalist id="add-authority-types">
            {typeOptions.map((type) => (
              <option key={type} value={type} />
            ))}
          </datalist>

          <div className="flex flex-col gap-2">
            <Label htmlFor="add-authority-action">Action</Label>
            <Select
              value={values.action}
              onValueChange={(action) => setValues((prev) => ({ ...prev, action: action as Authority["action"] }))}
            >
              <SelectTrigger id="add-authority-action" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {actionOptions.map((action) => (
                  <SelectItem key={action} value={action}>
                    {action}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" disabled={saving}>
            {saving ? "Adding..." : "Add authority"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
