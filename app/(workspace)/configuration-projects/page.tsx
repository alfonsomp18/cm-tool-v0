import type { Metadata } from "next"
import { PageHeader } from "@/components/page-header"
import { ProjectList } from "@/features/projects/project-list"
import { getCurrentProject } from "@/lib/current-project"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Configuration Projects" }

// The workspace layout shows its own screen when there are no projects or they can't be loaded.
export default async function ConfigurationProjectsPage() {
  const { projects } = await getCurrentProject()
  const supabase = await createClient()
  const { data } = await supabase.from("projects").select("id, authorities(count)")
  const counts = new Map((data ?? []).map((p) => [p.id, p.authorities[0]?.count ?? 0]))

  return (
    <>
      <PageHeader title="Configuration Projects" tabsBasePath="/configuration-projects" />
      <ProjectList projects={projects.map((p) => ({ ...p, authorities: counts.get(p.id) ?? null }))} />
    </>
  )
}
