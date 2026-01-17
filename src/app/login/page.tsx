'use client'

import { useState } from 'react'
import { loginWithUsername } from '@/app/actions/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Loader2, ArrowRight, ShoppingBag } from 'lucide-react'

export default function LoginPage() {
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (formData: FormData) => {
        setLoading(true)
        const result = await loginWithUsername(formData)

        if (result?.error) {
            toast.error(result.error)
            setLoading(false)
        }
        // If success, server action redirects
    }

    return (
        <div className="fixed inset-0 min-h-screen bg-background flex flex-col items-center justify-center p-6 z-[100]">
            {/* Background Gradient */}
            <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 to-transparent pointer-events-none" />

            <div className="w-full max-w-sm space-y-8 relative">
                <div className="flex flex-col items-center space-y-2 text-center">
                    <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-primary/20">
                        <ShoppingBag className="w-6 h-6 text-primary-foreground" />
                    </div>
                    <h1 className="text-3xl font-bold tracking-tight">SourcingApp</h1>
                    <p className="text-muted-foreground">Enter your username to continue</p>
                </div>

                <form action={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label className="uppercase text-[10px] tracking-wider text-muted-foreground font-bold">Username</Label>
                        <Input
                            name="username"
                            placeholder="chandan001"
                            required
                            className="h-12 bg-muted/50 border-0 focus-visible:ring-1 focus-visible:ring-primary font-medium transition-all"
                        />
                    </div>
                    <Button type="submit" className="w-full h-12 text-base font-bold shadow-lg shadow-primary/20 transition-all active:scale-[0.98]" disabled={loading}>
                        {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : 'Enter App'}
                        {!loading && <ArrowRight className="w-4 h-4 ml-2" />}
                    </Button>
                </form>

                <p className="text-center text-xs text-muted-foreground/50 pt-8">
                    Internal Sourcing Tool v1.2
                </p>
            </div>
        </div>
    )
}
