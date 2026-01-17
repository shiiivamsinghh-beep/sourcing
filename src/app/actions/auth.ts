'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function loginWithUsername(formData: FormData) {
    const supabase = await createClient()
    const username = formData.get('username') as string

    if (!username) return { error: 'Username is required' }

    // Normalize username to form a consistent email
    const email = `${username.toLowerCase().replace(/\s+/g, '')}@sourcing-local.com`
    const password = `sourcing-app-${username.toLowerCase()}-secret-key` // Deterministic password

    // 1. Try to Sign In
    const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
    })

    if (!signInError) {
        redirect('/')
    }

    // 2. If Sign In fails, assume user needs to be created (Sign Up)
    const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                username: username,
            }
        }
    })

    if (signUpError) {
        console.error('Login/Signup failed:', signUpError)
        // Return detailed error for debugging
        return { error: `Login failed: ${signInError?.message}. Signup failed: ${signUpError.message}` }
    }

    redirect('/')
}
