"use client"

import { Fragment } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { pipelineNav, toolsNav } from "@/lib/nav-config"
import { navCurrent } from "@/lib/nav-active"
import { ModuleTabs } from "@/components/module-tabs"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

const sections = [
  { name: "Project Pipeline", items: pipelineNav },
  { name: "Tools", items: toolsNav },
]

// The trail above the title: Home, then the section, then (only on a sub-page such as Settings) the module
// itself as the way back to its overview. The current page isn't repeated; the heading below names it.
function trail(pathname: string) {
  const crumbs: { label: string; href?: string }[] = [{ label: "Home", href: "/" }]
  for (const section of sections) {
    const item = section.items.find((i) => navCurrent(i.href, pathname))
    if (!item) continue
    crumbs.push({ label: section.name })
    if (navCurrent(item.href, pathname) === "true") crumbs.push({ label: item.label, href: item.href })
  }
  return crumbs
}

export function PageHeader({ title, tabsBasePath }: { title: string; tabsBasePath?: string }) {
  const pathname = usePathname()
  const isHome = pathname === "/"

  return (
    <div className="border-b border-border bg-card">
      <div className="flex flex-col gap-1 px-4 py-4 md:px-6">
        {!isHome && (
          <Breadcrumb aria-label="Breadcrumb">
            <BreadcrumbList className="gap-1.5 text-xs font-medium sm:gap-1.5">
              {trail(pathname).map((crumb, index) => (
                <Fragment key={crumb.label}>
                  {index > 0 && <BreadcrumbSeparator />}
                  <BreadcrumbItem className="min-h-6">
                    {crumb.href ? (
                      // min-h-6 keeps the target at 24px (WCAG 2.5.8) although the text is only 16px tall.
                      <BreadcrumbLink asChild className="focus-ring -mx-1 inline-flex min-h-6 items-center rounded px-1">
                        <Link href={crumb.href}>{crumb.label}</Link>
                      </BreadcrumbLink>
                    ) : (
                      <span>{crumb.label}</span>
                    )}
                  </BreadcrumbItem>
                </Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        )}
        <h1 className="text-xl font-medium tracking-tight text-foreground">{title}</h1>
      </div>
      {tabsBasePath && <ModuleTabs basePath={tabsBasePath} />}
    </div>
  )
}
