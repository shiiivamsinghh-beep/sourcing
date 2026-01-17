'use server'

import { createClient } from '@/lib/supabase/server'
import { Vendor } from '@/types/database'

export async function getVendors() {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from('vendors')
        .select('*')
        .order('name', { ascending: true })

    if (error) {
        console.error('Error fetching vendors:', error)
        return []
    }

    return data as Vendor[]
}

export async function createVendor(formData: FormData) {
    const supabase = await createClient()

    const name = formData.get('name') as string
    const phone = formData.get('phone') as string
    const shop_number = formData.get('shop_number') as string
    const market_name = formData.get('market_name') as string
    const visiting_card_file = formData.get('visiting_card') as File

    // Minimal validation
    if (!name) return { error: 'Name is required' }

    let visiting_card_url = null

    // Upload Visiting Card if exists
    if (visiting_card_file && visiting_card_file.size > 0) {
        try {
            const fileExt = visiting_card_file.name.split('.').pop()
            const fileName = `vendors/${Date.now()}.${fileExt}`

            const { error: uploadError } = await supabase.storage
                .from('sourcing-docs')
                .upload(fileName, visiting_card_file)

            if (uploadError) {
                console.error("Upload Error:", uploadError)
                return { error: `Image Upload Failed: ${uploadError.message}` }
            }

            const { data: { publicUrl } } = supabase.storage
                .from('sourcing-docs')
                .getPublicUrl(fileName)
            visiting_card_url = publicUrl
        } catch (err: any) {
            console.error("Upload Exception:", err)
            return { error: `Network/Upload Error: ${err.message || 'Connection Failed'}` }
        }
    }

    const { data, error } = await supabase
        .from('vendors')
        .insert({
            name,
            phone,
            shop_number,
            market_name,
            visiting_card_url
        })
        .select()
        .single()

    if (error) {
        return { error: `Database Error: ${error.message}` }
    }

    return { data }
}

export async function updateVendor(id: string, formData: FormData) {
    const supabase = await createClient()

    const name = formData.get('name') as string
    const phone = formData.get('phone') as string
    const shop_number = formData.get('shop_number') as string
    const market_name = formData.get('market_name') as string
    const visiting_card_file = formData.get('visiting_card') as File

    if (!id) return { error: 'ID is required' }
    if (!name) return { error: 'Name is required' }

    let updates: any = {
        name,
        phone,
        shop_number,
        market_name
    }

    // Upload Visiting Card if exists (New one replaces old one implicitly in UI logic, but here we just update URL)
    if (visiting_card_file && visiting_card_file.size > 0) {
        try {
            const fileExt = visiting_card_file.name.split('.').pop()
            const fileName = `vendors/${Date.now()}_upd.${fileExt}`

            const { error: uploadError } = await supabase.storage
                .from('sourcing-docs')
                .upload(fileName, visiting_card_file)

            if (uploadError) {
                console.error("Upload Error:", uploadError)
                return { error: `Image Upload Failed: ${uploadError.message}` }
            }

            const { data: { publicUrl } } = supabase.storage
                .from('sourcing-docs')
                .getPublicUrl(fileName)

            updates.visiting_card_url = publicUrl
        } catch (err: any) {
            console.error("Upload Exception:", err)
            return { error: `Network/Upload Error: ${err.message || 'Connection Failed'}` }
        }
    }

    const { data, error } = await supabase
        .from('vendors')
        .update(updates)
        .eq('id', id)
        .select()
        .single()

    if (error) {
        return { error: `Database Error: ${error.message}` }
    }

    return { data }
}
