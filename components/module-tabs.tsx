"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { pipelineNav, toolsNav } from "@/lib/nav-config"
import { navCurrent } from "@/lib/nav-active"

const tabs = [
  { label: "Overview", slug: "" },
  { label: "Settings", slug: "settings" },
  { label: "Activity", slug: "activity" },
]

export function ModuleTabs({ basePath }: { basePath: string }) {
  const pathname = usePathname()

  // Only offer sections that are built (see NavItem.tabs). With nothing beyond Overview there is nothing to
  // switch between, so no strip is shown.
  const navItem = [...pipelineNav, ...toolsNav].find((item) => item.href === basePath)
  const built = navItem?.tabs ?? []
  const visible = tabs.filter((tab) => !tab.slug || built.includes(tab.slug as "settings" | "activity"))
  if (visible.length < 2) return null

  return (
    <nav aria-label={`${navItem?.label} sections`} className="flex items-center gap-1 px-4 md:px-6">
      {visible.map((tab) => {
        const href = tab.slug ? `${basePath}/${tab.slug}` : basePath
        // Overview is the parent path of every other tab, so it only counts when it is exactly this page.
        const match = navCurrent(href, pathname)
        const current = tab.slug || match === "page" ? match : undefined
        return (
          <Link
            key={tab.label}
            href={href}
            aria-current={current}
            className={cn(
              "focus-ring rounded-t-sm border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              current
                ? "border-primary text-primary forced-colors:border-[Highlight]"
                // forced-colors paints transparent borders, which would underline every tab.
                : "border-transparent text-muted-foreground hover:text-foreground forced-colors:border-[Canvas]",
            )}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
