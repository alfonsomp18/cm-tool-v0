"use client"

import { useId, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { createProject } from "@/lib/actions/project"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

/** Creates a project and switches to it. Used for the first project and from the header. */
export function NewProjectForm({ onCreated }: { onCreated?: () => void }) {
  const router = useRouter()
  const id = useId()
  const [name, setName] = useState("")
  const [environment, setEnvironment] = useState("UAT")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const result = await createProject({ name, environment }).catch(() => ({
      error: "Couldn't create the project. Check your connection and try again.",
    }))
    setLoading(false)

    if (result.error) {
      setError(result.error)
      return
    }

    toast.success("Project created")
    onCreated?.()
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-4 text-left">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-name`}>Project name</Label>
        <Input
          id={`${id}-name`}
          required
          maxLength={60}
          placeholder="e.g. Embraport"
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-environment`}>Environment</Label>
        <Select value={environment} onValueChange={setEnvironment}>
          <SelectTrigger id={`${id}-environment`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="UAT">UAT</SelectItem>
            <SelectItem value="PROD">PROD</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Creating..." : "Create project"}
      </Button>
    </form>
  )
}
