"use client"

import { useRouter } from "next/navigation"
import { NewProjectForm } from "@/components/new-project-form"
import { StatusMessage } from "@/components/status-message"
import { Button } from "@/components/ui/button"

export function NoProjectsState() {
  return (
    <StatusMessage
      title="Create your first project"
      description="Projects keep each environment's authorities and configuration separate. Create one to get started."
    >
      <NewProjectForm />
    </StatusMessage>
  )
}

export function ProjectsLoadError() {
  const router = useRouter()

  return (
    <StatusMessage
      title="Couldn't load your projects"
      description="Something went wrong while loading them. Try again. If it keeps happening, check your connection or contact support."
    >
      <Button onClick={() => router.refresh()}>Try again</Button>
    </StatusMessage>
  )
}
