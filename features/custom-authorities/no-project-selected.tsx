"use client"

import { FolderOpen } from "lucide-react"
import { useProject } from "@/lib/project-context"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"

// Only reached when projects exist but none is selected: the workspace layout handles "no projects at all".
export function NoProjectSelected({ projects }: { projects: { id: string; name: string; environment: string }[] }) {
  const { selectedProject, setSelectedProject } = useProject()
  // The selection updates at once, while the table arrives with the server refresh that follows.
  const opening = projects.find((p) => p.id === selectedProject)

  return (
    <Empty className="overflow-auto">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FolderOpen />
        </EmptyMedia>
        <EmptyTitle>No project selected</EmptyTitle>
        <EmptyDescription>
          Authorities belong to a project. Choose one here, or use the project menu in the top bar.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        {/* p-1 leaves room for the buttons' focus ring inside the scrolling list. */}
        <ul className="flex max-h-64 w-full flex-col gap-2 overflow-auto p-1">
          {projects.map((p) => (
            <li key={p.id}>
              <Button
                variant="outline"
                className="w-full justify-between"
                disabled={Boolean(opening)}
                onClick={() => setSelectedProject(p.id)}
              >
                <span className="truncate">{p.name}</span>
                <span className="text-xs text-muted-foreground">{p.environment}</span>
              </Button>
            </li>
          ))}
        </ul>
        <p role="status" className="text-xs text-muted-foreground">
          {opening ? `Opening ${opening.name}...` : ""}
        </p>
      </EmptyContent>
    </Empty>
  )
}
