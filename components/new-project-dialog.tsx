"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { NewProjectForm } from "@/components/new-project-form"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

/** Opened by the "+" beside the header's project switcher, or by `children` (a button) elsewhere. */
export function NewProjectDialog({ children }: { children?: React.ReactElement }) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {children ? (
        <DialogTrigger asChild>{children}</DialogTrigger>
      ) : (
        <DialogTrigger
          aria-label="New project"
          title="New project"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-header-foreground/60 bg-header-foreground/10 hover:bg-header-foreground/15 focus-ring"
        >
          <Plus className="h-4 w-4" />
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>New project</DialogTitle>
          <DialogDescription>Each project keeps its own authorities. You&apos;ll switch to it once it&apos;s created.</DialogDescription>
        </DialogHeader>
        <NewProjectForm onCreated={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
