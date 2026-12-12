"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { CircleUser, LogOut } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { ThemeChoiceItems } from "@/components/theme-toggle"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// The one account control in the top bar: who is signed in, the theme, and sign out. Styled for the blue bar.
export function AccountMenu({ email }: { email: string }) {
  const router = useRouter()
  const [signingOut, setSigningOut] = useState(false)
  const label = email ? `Account menu for ${email}` : "Account menu"

  async function handleSignOut() {
    setSigningOut(true)
    const { error } = await createClient().auth.signOut()
    if (error) {
      setSigningOut(false)
      toast.error("Couldn't sign out. Please try again.")
      return
    }
    router.push("/login")
    router.refresh()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={label}
          title={label}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-header-foreground/85 hover:bg-header-foreground/10 hover:text-header-foreground active:bg-header-foreground/15 focus-ring"
        >
          <CircleUser className="h-5 w-5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-xs text-muted-foreground">Signed in as</span>
          <span className="block truncate" title={email}>
            {email || "your account"}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <ThemeChoiceItems />
        <DropdownMenuSeparator />
        {/* Kept open (preventDefault) so "Signing out..." stays visible while the request runs. */}
        <DropdownMenuItem
          disabled={signingOut}
          onSelect={(event) => {
            event.preventDefault()
            handleSignOut()
          }}
        >
          <LogOut />
          {signingOut ? "Signing out..." : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
