'use server'

import { createClient } from '@/lib/supabase/server'
import { SourcedItem } from '@/types/database'
import { revalidatePath } from 'next/cache'

export async function getTripItems(tripId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return []

    const { data, error } = await supabase
        .from('sourced_items')
        .select(`
            *,
            vendors ( name )
        `)
        .eq('trip_id', tripId)
        .order('created_at', { ascending: false })

    if (error) {
        console.error("Error fetching items:", error)
        return []
    }

    return data as (SourcedItem & { vendors: { name: string } | null })[]
}

export async function addSourcedItem(formData: FormData) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Unauthorized' }

    const trip_id = formData.get('trip_id') as string
    const price = formData.get('price') ? parseFloat(formData.get('price') as string) : undefined
    const moq = formData.get('moq') ? parseInt(formData.get('moq') as string) : undefined
    const category = formData.get('category') as string
    const description = formData.get('description') as string
    const vendor_id = formData.get('vendor_id') as string || null

    // Handle Images
    const imagesJson = formData.get('images') as string
    let images: string[] = []
    let image_url = ''

    if (imagesJson) {
        try {
            images = JSON.parse(imagesJson)
            if (images.length > 0) image_url = images[0]
        } catch (e) {
            console.error("Failed to parse images JSON", e)
        }
    }

    // Fallback for single image legacy support
    if (!image_url && formData.get('image_url')) {
        image_url = formData.get('image_url') as string
        images = [image_url]
    }

    // Video URL
    const video_url = formData.get('video_url') as string

    // Validation: Require EITHER image OR video (or both)
    if (!image_url && !video_url) return { error: 'At least one image or video is required' }

    const { data, error } = await supabase
        .from('sourced_items')
        .insert({
            trip_id,
            image_url: image_url || 'https://placehold.co/400?text=Video', // Fallback to avoid DB error if video-only
            images,
            video_url,
            price,
            moq,
            category,
            description,
            vendor_id,
            created_by: user.id
        })
        .select()
        .single()

    if (error) {
        return { error: error.message }
    }

    revalidatePath(`/trips/${trip_id}`)
    return { data }
}

export async function getFilteredItems(filters: { date?: string, vendor_id?: string, category?: string }) {
    const supabase = await createClient()

    let query = supabase
        .from('sourced_items')
        .select(`
            *,
            vendors (
                name
            )
        `)
        .order('created_at', { ascending: false })

    if (filters.date) {
        const startDate = new Date(filters.date)
        const endDate = new Date(filters.date)
        endDate.setDate(endDate.getDate() + 1)

        query = query.gte('created_at', startDate.toISOString()).lt('created_at', endDate.toISOString())
    }

    if (filters.vendor_id) {
        query = query.eq('vendor_id', filters.vendor_id)
    }

    if (filters.category) {
        query = query.eq('category', filters.category)
    }

    const { data, error } = await query

    if (error) {
        console.error('Error fetching filtered items:', error)
        return []
    }

    return data as (SourcedItem & { vendors: { name: string } | null })[]
}

export async function updateSourcedItem(id: string, updates: Partial<SourcedItem>) {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Unauthorized' }

    const { data, error } = await supabase
        .from('sourced_items')
        .update(updates)
        .eq('id', id)
        .select()
        .single()

    if (error) {
        console.error('Update Item Error:', error)
        return { error: error.message }
    }

    return { data }
}
