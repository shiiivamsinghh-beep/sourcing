import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getOrCreateDailyTrip } from "@/app/actions/trips";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center p-4 gap-4">
        <h1 className="text-3xl font-bold mb-8">Sourcing Agent</h1>
        <Link href="/login" className="w-full max-w-sm">
          <Button className="w-full h-16 text-lg">Log In</Button>
        </Link>
      </div>
    )
  }

  // Auto-start sourcing session logic
  const trip = await getOrCreateDailyTrip()

  if (trip) {
    redirect(`/trips/${trip.id}`)
  }

  // Fallback if trip creation fails
  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 gap-4">
      <h1 className="text-3xl font-bold mb-8">Sourcing Agent</h1>
      <p className="text-red-500">Could not initialize daily trip.</p>
      <Link href="/trips" className="w-full max-w-sm">
        <Button className="w-full h-16 text-lg">View Trips</Button>
      </Link>
    </div>
  );
}
