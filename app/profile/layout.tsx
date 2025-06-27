import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ProfileLayoutClient } from "@/components/ProfileLayoutClient"

export default async function ProfileLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Server-side authentication check
  const session = await getServerSession(authOptions)
  
  // If user is not authenticated, redirect to sign in
  if (!session) {
    redirect(`/auth/signin?callbackUrl=${encodeURIComponent("/profile")}`)
  }

  return (
    <ProfileLayoutClient session={session}>
      {children}
    </ProfileLayoutClient>
  )
}