import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { AccountSettingsClient } from "@/components/billing/account-settings"

export default async function SettingsPage() {
  // Server-side authentication check
  const session = await getServerSession(authOptions)
  
  // If user is not authenticated, redirect to sign in
  if (!session) {
    redirect(`/auth/signin?callbackUrl=${encodeURIComponent("/profile/settings")}`)
  }

  return <AccountSettingsClient session={session} />
}