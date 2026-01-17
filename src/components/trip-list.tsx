'use client'

import { useState, useEffect } from 'react'
import { Trip } from '@/types/database'
import { createTrip, getTrips } from '@/app/actions/trips'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Plus, MapPin, Calendar, ArrowRight, Play, History, ChevronRight } from 'lucide-react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from '@/components/ui/label'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'

export default function TripList() {
    const [trips, setTrips] = useState<Trip[]>([])
    const [isOpen, setIsOpen] = useState(false)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadTrips()
    }, [])

    async function loadTrips() {
        const data = await getTrips()
        setTrips(data)
        setLoading(false)
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        await createTrip(formData)
        setIsOpen(false)
        loadTrips()
    }

    const today = new Date().toISOString().split('T')[0]
    const activeTrip = trips.find(t => t.date === today)
    const pastTrips = trips.filter(t => t.date !== today)

    return (
        <div className="space-y-8 max-w-xl mx-auto px-1 md:px-0">
            {/* Page Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Sourcing</h1>
                    <p className="text-sm text-muted-foreground">Manage your market visits.</p>
                </div>
            </div>

            {loading ? (
                <div className="h-48 bg-muted/20 animate-pulse rounded-2xl" />
            ) : (
                <>
                    {/* Active Trip Hero Section */}
                    <div className="relative">
                        {activeTrip ? (
                            <Card className="border-0 shadow-lg bg-zinc-900 text-white overflow-hidden relative group">
                                <div className="absolute inset-0 bg-gradient-to-br from-zinc-800 to-black opacity-50" />
                                <CardContent className="p-6 relative z-10 flex flex-col items-start min-h-[180px] justify-between">
                                    <div className="w-full flex justify-between items-start">
                                        <Badge className="bg-green-500 text-white hover:bg-green-600 border-0 px-2 py-0.5 animate-pulse">LIVE SESSION</Badge>
                                        <span className="text-xs text-zinc-400 font-mono">{new Date().toLocaleDateString()}</span>
                                    </div>

                                    <div className="space-y-1 my-4">
                                        <h2 className="text-2xl font-bold">{activeTrip.name}</h2>
                                        <div className="flex items-center text-zinc-400 text-sm">
                                            <MapPin className="h-4 w-4 mr-1" /> {activeTrip.location || "No Location"}
                                        </div>
                                    </div>

                                    <Link href={`/trips/${activeTrip.id}`} className="w-full">
                                        <Button className="w-full bg-white text-black hover:bg-zinc-200 font-bold">
                                            <Play className="h-4 w-4 mr-2 fill-current" /> Resume Sourcing
                                        </Button>
                                    </Link>
                                </CardContent>
                            </Card>
                        ) : (
                            <Card className="border-2 border-dashed border-muted shadow-sm bg-muted/5">
                                <CardContent className="p-8 flex flex-col items-center justify-center text-center space-y-4">
                                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2">
                                        <Plus className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold">No Active Session</h2>
                                        <p className="text-sm text-muted-foreground">Start a new sourcing day to track items.</p>
                                    </div>
                                    <Button onClick={() => setIsOpen(true)} className="w-full max-w-xs font-semibold">
                                        Start New Session
                                    </Button>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Past Trips List */}
                    {pastTrips.length > 0 && (
                        <div className="space-y-4">
                            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                <History className="h-4 w-4" /> Past History
                            </h3>
                            <div className="space-y-0 divide-y border rounded-xl overflow-hidden bg-background">
                                {pastTrips.map((trip) => (
                                    <Link key={trip.id} href={`/trips/${trip.id}`} className="block hover:bg-muted/50 transition-colors">
                                        <div className="p-4 flex items-center gap-4">
                                            <div className="flex flex-col text-center min-w-[3rem]">
                                                <span className="text-[10px] uppercase font-bold text-muted-foreground">{new Date(trip.date).toLocaleString('default', { month: 'short' })}</span>
                                                <span className="text-lg font-bold leading-none">{new Date(trip.date).getDate()}</span>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-semibold truncate">{trip.name}</h4>
                                                <div className="text-xs text-muted-foreground truncate flex items-center gap-1">
                                                    <MapPin className="h-3 w-3" /> {trip.location || "Unknown"}
                                                </div>
                                            </div>
                                            <ChevronRight className="h-4 w-4 text-muted-foreground/30" />
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Hidden Dialog for Create Trip */}
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Start Sourcing Session</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Session Name</Label>
                            <Input id="name" name="name" required placeholder="e.g. Karol Bagh Day 1" defaultValue={`Sourcing ${new Date().toLocaleDateString()}`} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="location">Location</Label>
                            <Input id="location" name="location" placeholder="Market Name" />
                        </div>
                        <Button type="submit" className="w-full h-12">Start Session</Button>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    )
}
