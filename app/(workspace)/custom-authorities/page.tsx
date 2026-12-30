import type { Metadata } from "next"
import { PageHeader } from "@/components/page-header"
import { AuthoritiesTable } from "@/features/custom-authorities/authorities-table"
import { NoProjectSelected } from "@/features/custom-authorities/no-project-selected"
import { createClient } from "@/lib/supabase/server"
import { mapAuthorityRow, type AuthorityRow } from "@/features/custom-authorities/authorities-data"
import { getCurrentProject } from "@/lib/current-project"

export const metadata: Metadata = { title: "Custom Authorities" }

export default async function CustomAuthoritiesPage() {
  const { projects, projectId } = await getCurrentProject()

  if (!projectId) {
    return (
      <>
        <PageHeader title="Custom Authorities" tabsBasePath="/custom-authorities" />
        <NoProjectSelected projects={projects} />
      </>
    )
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("authorities")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true })

  const authorities = (data ?? []).map((row) => mapAuthorityRow(row as AuthorityRow))

  return (
    <>
      <PageHeader title="Custom Authorities" tabsBasePath="/custom-authorities" />
      <AuthoritiesTable key={projectId} projectId={projectId} initialAuthorities={authorities} fetchError={error?.message ?? null} />
    </>
  )
}
