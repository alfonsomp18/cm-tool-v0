"use client"

import { useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Plus } from "lucide-react"
import { deleteProject, renameProject } from "@/lib/actions/project"
import { useProject } from "@/lib/project-context"
import { NewProjectDialog } from "@/components/new-project-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export interface ProjectSummary {
  id: string
  name: string
  environment: string
  /** null when the count couldn't be loaded. */
  authorities: number | null
}

function countText(count: number | null) {
  if (count === null) return null
  return `${count} ${count === 1 ? "authority" : "authorities"}`
}

export function ProjectList({ projects }: { projects: ProjectSummary[] }) {
  const router = useRouter()
  const { selectedProject, setSelectedProject } = useProject()
  // The dialog's project stays set after it closes, so its text doesn't change while it fades out.
  const [target, setTarget] = useState<ProjectSummary | null>(null)
  const [open, setOpen] = useState<"rename" | "delete" | null>(null)
  const [value, setValue] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const opener = useRef<HTMLElement | null>(null)
  const list = useRef<HTMLUListElement>(null)

  function ask(kind: "rename" | "delete", project: ProjectSummary, button: HTMLElement) {
    opener.current = button
    setTarget(project)
    setValue(kind === "rename" ? project.name : "")
    setError(null)
    setOpen(kind)
  }

  function close() {
    if (!busy) setOpen(null)
  }

  // These dialogs have no trigger of their own, so put focus back by hand. A deleted project's button is gone.
  function restoreFocus(e: Event) {
    e.preventDefault()
    if (opener.current?.isConnected) opener.current.focus()
    else list.current?.focus()
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!target || !open) return
    setError(null)
    setBusy(true)
    const request =
      open === "rename"
        ? renameProject({ id: target.id, name: value })
        : deleteProject({ id: target.id, confirmName: value })
    const result = await request.catch(() => ({ error: "Something went wrong. Check your connection and try again." }))
    setBusy(false)

    if (result.error) {
      setError(result.error)
      return
    }
    toast.success(open === "rename" ? "Project renamed" : `Deleted "${target.name} ${target.environment}"`)
    setOpen(null)
    router.refresh()
  }

  const label = target ? `${target.name} ${target.environment}` : ""
  const confirmed = target !== null && value.trim() === target.name.trim()
  const errorText = error && (
    <p id="project-dialog-error" role="alert" className="text-sm text-destructive">
      {error}
    </p>
  )

  return (
    <div className="flex-1 overflow-auto px-4 py-6 md:px-6">
      <div className="flex max-w-3xl flex-col gap-4">
        <NewProjectDialog>
          <Button className="self-start">
            <Plus />
            New project
          </Button>
        </NewProjectDialog>

        <ul ref={list} tabIndex={-1} aria-label="Your projects" className="flex flex-col gap-3 rounded-xl focus-ring">
          {projects.map((project) => {
            const current = project.id === selectedProject
            const full = `${project.name} ${project.environment}`
            return (
              <li key={project.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
                <div className="flex min-w-0 flex-1 basis-48 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="break-all text-sm font-medium text-foreground">{project.name}</span>
                    <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium text-foreground">
                      {project.environment}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {[current && "Current project", countText(project.authorities)].filter(Boolean).join(" · ")}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!current && (
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Switch to ${full}`}
                      onClick={() => {
                        setSelectedProject(project.id)
                        list.current?.focus() // This button goes away once the project is current.
                      }}
                    >
                      Switch to
                    </Button>
                  )}
                  <Button variant="outline" size="sm" aria-label={`Rename ${full}`} onClick={(e) => ask("rename", project, e.currentTarget)}>
                    Rename
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Delete ${full}`}
                    className="text-destructive hover:text-destructive"
                    onClick={(e) => ask("delete", project, e.currentTarget)}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      <Dialog open={open === "rename"} onOpenChange={(next) => !next && close()}>
        <DialogContent className="sm:max-w-sm" onCloseAutoFocus={restoreFocus}>
          <DialogHeader>
            <DialogTitle>Rename project</DialogTitle>
            <DialogDescription>The {target?.environment} environment stays the same.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="rename-project">Project name</Label>
              <Input
                id="rename-project"
                required
                maxLength={60}
                autoComplete="off"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                aria-describedby={error ? "project-dialog-error" : undefined}
              />
            </div>
            {errorText}
            <Button type="submit" disabled={busy}>
              {busy ? "Saving..." : "Save name"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={open === "delete"} onOpenChange={(next) => !next && close()}>
        <AlertDialogContent onCloseAutoFocus={restoreFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle className="break-all">Delete &quot;{label}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the <strong className="text-foreground">{target?.environment}</strong> project and{" "}
              <strong className="text-foreground">
                {target?.authorities === null ? "all its authorities" : `its ${countText(target?.authorities ?? 0)}`}
              </strong>
              . This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="delete-project" className="block break-all leading-snug">
                Type <strong>{target?.name}</strong> to confirm
              </Label>
              <Input
                id="delete-project"
                autoComplete="off"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                aria-describedby={error ? "project-dialog-error" : undefined}
              />
            </div>
            {errorText}
            <AlertDialogFooter>
              <AlertDialogCancel type="button" disabled={busy}>
                Cancel
              </AlertDialogCancel>
              <Button type="submit" variant="destructive" disabled={busy || !confirmed}>
                {busy ? "Deleting..." : "Delete project"}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
