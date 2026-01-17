'use server'

import { createClient } from '@/lib/supabase/server'
import { Trip } from '@/types/database'
import { revalidatePath } from 'next/cache' // Import revalidatePath

export async function getTrips() {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from('trips')
        .select('*')
        .order('date', { ascending: false })

    if (error) {
        console.error('Error fetching trips:', error)
        return []
    }

    return data as Trip[]
}

export async function createTrip(formData: FormData) {
    const supabase = await createClient()

    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
        return { error: 'Unauthorized' }
    }

    const name = formData.get('name') as string
    const location = formData.get('location') as string

    if (!name) return { error: 'Name is required' }

    const { data, error } = await supabase
        .from('trips')
        .insert({
            name,
            location,
            user_id: user.id
        })
        .select()
        .single()

    if (error) {
        console.error("Trip creation error:", error)
        return { error: error.message }
    }

    revalidatePath('/trips')
    return { data }
}

export async function getTripById(id: string) {
    const supabase = await createClient()
    const { data, error } = await supabase
        .from('trips')
        .select('*')
        .eq('id', id)
        .single()

    if (error) return null
    return data as Trip
}

export async function getOrCreateDailyTrip() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return null

    const today = new Date().toISOString().split('T')[0]
    const tripName = `Sourcing ${today}`

    // 1. Check if trip exists for today (by checking date column if you use it, otherwise checking name match or just creating a new one)
    // Note: The schema defines 'date' column as date type.
    const { data: existingTrip } = await supabase
        .from('trips')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .maybeSingle()

    if (existingTrip) {
        return existingTrip as Trip
    }

    // 2. Create new trip if not exists
    const { data: newTrip, error } = await supabase
        .from('trips')
        .insert({
            name: tripName,
            date: today,
            status: 'active',
            user_id: user.id
        })
        .select()
        .single()

    if (error) {
        console.error('Error creating daily trip:', error)
        return null
    }

    return newTrip as Trip
}
