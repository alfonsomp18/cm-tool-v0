"use server"

import { cookies } from "next/headers"
import { createClient } from "@/lib/supabase/server"

const ENVIRONMENTS = ["UAT", "PROD"]
const SIGNED_OUT = "Your session has expired. Sign in again."
const GONE = "That project no longer exists. Reload the page."

function nameProblem(name: string) {
  if (!name) return "Enter a project name."
  if (name.length > 60) return "Keep the project name to 60 characters or fewer."
  return null
}

/** Two projects with the same name and environment would look identical in the switcher. */
function isTaken(name: string, others: { name: string }[]) {
  return others.some((p) => p.name.trim().toLowerCase() === name.toLowerCase())
}

const takenMessage = (environment: string) => `You already have a ${environment} project with that name.`

export async function setSelectedProjectCookie(projectId: string) {
  const cookieStore = await cookies()
  cookieStore.set("selected_project", projectId, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  })
}

export async function createProject(input: { name: string; environment: string }): Promise<{ error: string | null }> {
  const name = input.name.trim()
  const problem = nameProblem(name)
  if (problem) return { error: problem }
  if (!ENVIRONMENTS.includes(input.environment)) return { error: "Choose UAT or PROD." }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: SIGNED_OUT }

  const { data: existing, error: existingError } = await supabase
    .from("projects")
    .select("name")
    .eq("environment", input.environment)
  if (existingError) return { error: "Couldn't create the project. Try again." }
  if (isTaken(name, existing)) return { error: takenMessage(input.environment) }

  // RLS only allows inserting a row whose owner_id is the signed-in user.
  const { data, error } = await supabase
    .from("projects")
    .insert({ name, environment: input.environment, owner_id: user.id })
    .select("id")
    .single()
  if (error) return { error: "Couldn't create the project. Try again." }

  await setSelectedProjectCookie(data.id)
  return { error: null }
}

/** The environment can't be changed: a UAT project's authorities shouldn't silently become PROD ones. */
export async function renameProject(input: { id: string; name: string }): Promise<{ error: string | null }> {
  const failed = { error: "Couldn't rename the project. Try again." }
  const name = input.name.trim()
  const problem = nameProblem(name)
  if (problem) return { error: problem }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: SIGNED_OUT }

  // RLS limits every query here to the signed-in user's own projects.
  const { data: projects, error } = await supabase.from("projects").select("id, name, environment")
  if (error) return failed
  const project = projects.find((p) => p.id === input.id)
  if (!project) return { error: GONE }
  const others = projects.filter((p) => p.id !== input.id && p.environment === project.environment)
  if (isTaken(name, others)) return { error: takenMessage(project.environment) }

  const { data, error: updateError } = await supabase.from("projects").update({ name }).eq("id", input.id).select("id")
  if (updateError || !data.length) return failed

  return { error: null }
}

/** Also deletes the project's authorities (the database cascades), so the caller has to repeat its name. */
export async function deleteProject(input: { id: string; confirmName: string }): Promise<{ error: string | null }> {
  const failed = { error: "Couldn't delete the project. Try again." }
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: SIGNED_OUT }

  const { data: project, error } = await supabase.from("projects").select("name").eq("id", input.id).maybeSingle()
  if (error) return failed
  if (!project) return { error: GONE }
  if (input.confirmName.trim() !== project.name.trim()) return { error: "That doesn't match the project name." }

  const { data, error: deleteError } = await supabase.from("projects").delete().eq("id", input.id).select("id")
  if (deleteError || !data.length) return failed

  // Without a cookie the next page load falls back to the first remaining project.
  const cookieStore = await cookies()
  if (cookieStore.get("selected_project")?.value === input.id) cookieStore.delete("selected_project")
  return { error: null }
}
