'use client'

import { useState, useEffect, useRef } from 'react'
import { SourcedItem, Trip, Vendor } from '@/types/database'
import { CATEGORIES } from '@/lib/constants'
import { addSourcedItem, getTripItems } from '@/app/actions/items'
import { getVendors, createVendor } from '@/app/actions/vendors'
import { generateCSV, downloadGeneratedCSV } from '@/lib/csv-export'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Loader2, Save, Plus, X, Trash2, Video, LayoutDashboard, Camera, Upload, ArrowLeft, ChevronDown, Store, Search } from 'lucide-react'
import { Label } from '@/components/ui/label'
import Image from 'next/image'
import { toast } from 'sonner'
import Link from 'next/link'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { cn } from '@/lib/utils'

// --- Types ---
type MediaItem = {
    id: string;
    file: File;
    type: 'image' | 'video';
    previewUrl: string;
    publicUrl: string | null;
    uploading: boolean;
    error: string | null;
}

type DraftItem = {
    id: string;
    media: MediaItem[];
    price: string;
    moq: string;
    notes: string;
}

export default function TripDetail({ trip }: { trip: Trip }) {
    const supabase = createClient()

    // --- Data State ---
    const [items, setItems] = useState<(SourcedItem & { vendors: { name: string } | null })[]>([])
    const [vendors, setVendors] = useState<Vendor[]>([])

    // --- Session State ---
    const [isSessionActive, setIsSessionActive] = useState(false)
    const [setupStep, setSetupStep] = useState<number>(0) // 0: Vendor, 1: Category

    const [selectedVendor, setSelectedVendor] = useState<string>('')
    const [selectedCategory, setSelectedCategory] = useState<string>('')
    const [isVendorDialogOpen, setIsVendorDialogOpen] = useState(false)
    const [vendorSearch, setVendorSearch] = useState('')

    // --- Draft State ---
    const [drafts, setDrafts] = useState<DraftItem[]>([])
    const [saving, setSaving] = useState(false)
    const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({})

    useEffect(() => { loadData() }, [])

    async function loadData() {
        const [fetchedItems, fetchedVendors] = await Promise.all([
            getTripItems(trip.id),
            getVendors()
        ])
        setItems(fetchedItems)
        setVendors(fetchedVendors)
    }

    const selectVendor = (id: string) => {
        setSelectedVendor(id)
        setSetupStep(1) // Move to Category
    }

    const selectCategory = (cat: string) => {
        setSelectedCategory(cat)
        handleStartSession(cat) // Start!
    }

    const handleStartSession = (category?: string) => {
        const activeCat = category || selectedCategory
        if (!selectedVendor || !activeCat) {
            toast.error("Please select Vendor and Category")
            return
        }
        setIsSessionActive(true)
        if (drafts.length === 0) addEmptyDraft()
    }

    const handleCreateVendor = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)

        // Compress Visiting Card if present
        const file = formData.get('visiting_card') as File
        if (file && file.size > 0 && file.type.startsWith('image/')) {
            try {
                const compressedFile = await compressImage(file)
                formData.set('visiting_card', compressedFile)
            } catch (err) {
                console.error("Vendor Card Compression failed", err)
            }
        }

        const result = await createVendor(formData)
        if (result.data) {
            const newList = await getVendors()
            setVendors(newList)
            setSelectedVendor(result.data.id)
            setIsVendorDialogOpen(false)
            setSetupStep(1) // Auto move slightly
            toast.success("Vendor created & Selected")
        } else if (result.error) {
            toast.error(result.error)
        }
    }

    // --- Compression ---
    const compressImage = (file: File): Promise<File> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.readAsDataURL(file)
            reader.onload = (event) => {
                const img = document.createElement('img')
                img.src = event.target?.result as string
                img.onload = () => {
                    const canvas = document.createElement('canvas')
                    const MAX_WIDTH = 1600
                    const scaleSize = MAX_WIDTH / img.width
                    const width = scaleSize < 1 ? MAX_WIDTH : img.width
                    const height = scaleSize < 1 ? img.height * scaleSize : img.height

                    canvas.width = width
                    canvas.height = height
                    const ctx = canvas.getContext('2d')
                    if (!ctx) {
                        reject(new Error("Canvas context failed"))
                        return
                    }
                    ctx.drawImage(img, 0, 0, width, height)

                    canvas.toBlob((blob) => {
                        if (blob) {
                            const compressedFile = new File([blob], file.name, {
                                type: 'image/jpeg',
                                lastModified: Date.now(),
                            })
                            resolve(compressedFile)
                        } else {
                            reject(new Error("Canvas blob error"))
                        }
                    }, 'image/jpeg', 0.7) // 70% Quality
                }
                img.onerror = (err) => reject(err)
            }
            reader.onerror = (err) => reject(err)
        })
    }


    // --- Draft Logic ---

    const addEmptyDraft = () => {
        setDrafts(prev => [
            { id: Math.random().toString(36).substr(2, 9), media: [], price: '', moq: '', notes: '' },
            ...prev
        ])
    }

    const removeDraft = (id: string) => {
        setDrafts(prev => prev.filter(d => d.id !== id))
    }

    const updateDraft = (id: string, field: keyof DraftItem, value: string) => {
        setDrafts(prev => prev.map(d => d.id === id ? { ...d, [field]: value } : d))
    }

    const handleMediaSelect = async (draftId: string, e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files?.length) return

        const originalFiles = Array.from(e.target.files)

        const newMedia: MediaItem[] = originalFiles.map(file => ({
            id: Math.random().toString(36).substr(2, 9),
            file,
            type: file.type.startsWith('video') ? 'video' : 'image',
            previewUrl: URL.createObjectURL(file), // Immediate preview
            publicUrl: null,
            uploading: true,
            error: null
        }))

        // Optimistic Update
        setDrafts(prev => prev.map(d =>
            d.id === draftId ? { ...d, media: [...d.media, ...newMedia] } : d
        ))

        // Reset input immediately
        if (fileInputRefs.current[draftId]) fileInputRefs.current[draftId]!.value = ''

        // Process Uploads (Compress Image first)
        newMedia.forEach(async (m) => {
            let fileToUpload = m.file
            if (m.type === 'image') {
                try {
                    fileToUpload = await compressImage(m.file)
                } catch (err) {
                    console.error("Compression failed, falling back to original", err)
                }
            }
            uploadMedia(draftId, m.id, fileToUpload)
        })
    }

    const uploadMedia = async (draftId: string, mediaId: string, file: File) => {
        try {
            const fileExt = file.name.split('.').pop()
            const fileName = `${trip.id}/${Date.now()}-${mediaId}.${fileExt}`

            const { error: uploadError } = await supabase.storage
                .from('sourcing-docs')
                .upload(fileName, file)

            if (uploadError) throw uploadError

            const { data: { publicUrl } } = supabase.storage
                .from('sourcing-docs')
                .getPublicUrl(fileName)

            setDrafts(prev => prev.map(d => {
                if (d.id !== draftId) return d
                return {
                    ...d,
                    media: d.media.map(m => m.id === mediaId ? { ...m, publicUrl, uploading: false } : m)
                }
            }))

        } catch (error) {
            console.error("Upload failed", error)
            setDrafts(prev => prev.map(d => {
                if (d.id !== draftId) return d
                return {
                    ...d,
                    media: d.media.map(m => m.id === mediaId ? { ...m, uploading: false, error: "Failed" } : m)
                }
            }))
        }
    }

    const removeMedia = (draftId: string, mediaId: string) => {
        setDrafts(prev => prev.map(d =>
            d.id === draftId ? { ...d, media: d.media.filter(m => m.id !== mediaId) } : d
        ))
    }

    const handleSaveAll = async () => {
        // Validation: Check uploads
        const uploading = drafts.some(d => d.media.some(m => m.uploading))
        if (uploading) {
            toast.warning("Please wait for uploads to finish...")
            return
        }

        const validDrafts = drafts.filter(d => d.media.length > 0 && d.media.every(m => !m.error))

        if (validDrafts.length === 0) {
            toast.error("Add at least one item with media")
            return
        }

        setSaving(true)
        let savedCount = 0

        const promises = validDrafts.map(async (draft) => {
            const formData = new FormData()
            formData.append('trip_id', trip.id)
            formData.append('price', draft.price)
            formData.append('moq', draft.moq)
            formData.append('description', draft.notes)
            formData.append('vendor_id', selectedVendor)
            formData.append('category', selectedCategory)

            // Media Logic
            const images = draft.media.filter(m => m.type === 'image').map(m => m.publicUrl!)
            const video = draft.media.find(m => m.type === 'video')?.publicUrl

            if (images.length > 0) formData.append('images', JSON.stringify(images))
            if (images.length > 0) formData.append('image_url', images[0]) // Main Cover
            if (video) formData.append('video_url', video)

            const result = await addSourcedItem(formData)
            if (result.data) savedCount++
            return result
        })

        await Promise.all(promises)

        setSaving(false)
        if (savedCount > 0) {
            toast.success(`Saved ${savedCount} items`)
            setDrafts([])
            addEmptyDraft()
            loadData()
        } else {
            toast.error("No items saved. Check connection.")
        }
    }

    // --- Helpers ---
    function downloadCSV(items: (SourcedItem & { vendors: { name: string } | null })[]) {
        const csvContent = generateCSV(items)
        downloadGeneratedCSV(csvContent, `sourcing_export_${new Date().toISOString().split('T')[0]}.csv`)
    }
    function groupByCategory(items: (SourcedItem & { vendors: { name: string } | null })[]) {
        return items.reduce((acc, item) => {
            const cat = item.category || 'Uncategorized'
            if (!acc[cat]) acc[cat] = []
            acc[cat].push(item)
            return acc
        }, {} as Record<string, typeof items>)
    }

    const currentVendorName = vendors.find(v => v.id === selectedVendor)?.name

    // --- filtered vendors ---
    const filteredVendors = vendors.filter(v => v.name.toLowerCase().includes(vendorSearch.toLowerCase()) || v.market_name?.toLowerCase().includes(vendorSearch.toLowerCase()))

    // --- VIEW: Setup Screen (Wizard) ---
    if (!isSessionActive) {
        return (
            <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
                {/* Wizard Header */}
                <div className="p-6 pb-2">
                    <Link href="/trips" className="text-sm text-muted-foreground mb-4 flex items-center gap-1 hover:text-foreground">
                        <ArrowLeft className="h-4 w-4" /> Exit
                    </Link>
                    <div className="flex items-center gap-2 mb-1">
                        <div className={cn("h-1 flex-1 rounded-full transitions-colors", setupStep >= 0 ? "bg-primary" : "bg-muted")} />
                        <div className={cn("h-1 flex-1 rounded-full transitions-colors", setupStep >= 1 ? "bg-primary" : "bg-muted")} />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        {setupStep === 0 ? "Select Vendor" : "Select Category"}
                    </h1>
                </div>

                {/* Step 1: Vendors */}
                {setupStep === 0 && (
                    <div className="flex-1 overflow-y-auto px-4 pb-20 space-y-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search..."
                                className="pl-9 h-11 bg-muted/40"
                                value={vendorSearch}
                                onChange={(e) => setVendorSearch(e.target.value)}
                            />
                        </div>

                        <div className="space-y-2">
                            <Dialog open={isVendorDialogOpen} onOpenChange={setIsVendorDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" className="w-full h-14 border-dashed justify-start px-4 text-muted-foreground hover:text-foreground hover:bg-muted/10">
                                        <Plus className="h-5 w-5 mr-3" /> Add New Vendor
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader><DialogTitle>Add New Vendor</DialogTitle></DialogHeader>
                                    <form onSubmit={handleCreateVendor} className="space-y-4 pt-4">
                                        <div className="space-y-2"><Label>Shop Name *</Label><Input name="name" required placeholder="Name" /></div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="space-y-2"><Label>Mobile</Label><Input name="phone" type="tel" /></div>
                                            <div className="space-y-2"><Label>Shop No.</Label><Input name="shop_number" /></div>
                                        </div>
                                        <div className="space-y-2"><Label>Market</Label><Input name="market_name" /></div>
                                        <div className="space-y-2"><Label>Card (Img)</Label><Input name="visiting_card" type="file" accept="image/*" /></div>
                                        <Button type="submit" className="w-full">Save & Select</Button>
                                    </form>
                                </DialogContent>
                            </Dialog>

                            {filteredVendors.map(v => (
                                <div
                                    key={v.id}
                                    onClick={() => selectVendor(v.id)}
                                    className="flex items-center gap-4 p-3 rounded-xl border border-muted hover:border-primary/50 cursor-pointer bg-card transition-all"
                                >
                                    <div className="h-10 w-10 bg-muted rounded-lg flex items-center justify-center shrink-0 overflow-hidden">
                                        {v.visiting_card_url ? (
                                            <Image src={v.visiting_card_url} alt="" width={40} height={40} className="object-cover w-full h-full" />
                                        ) : (
                                            <Store className="h-5 w-5 text-muted-foreground/50" />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="font-semibold truncate">{v.name}</div>
                                        <div className="text-xs text-muted-foreground truncate">{v.market_name || "No market"}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Step 2: Categories */}
                {setupStep === 1 && (
                    <div className="flex-1 overflow-y-auto px-4 pb-20">
                        <div className="mb-4">
                            <Button variant="ghost" size="sm" onClick={() => setSetupStep(0)} className="-ml-2 text-muted-foreground">
                                <ArrowLeft className="h-4 w-4 mr-1" /> Change Vendor
                            </Button>
                            <div className="mt-2 p-3 bg-muted/20 rounded-lg flex items-center gap-3 border border-muted/50">
                                <Store className="h-4 w-4 text-primary" />
                                <span className="font-semibold">{currentVendorName}</span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            {CATEGORIES.map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => selectCategory(cat)}
                                    className="h-24 rounded-2xl bg-gradient-to-br from-card to-muted border border-muted hover:border-primary hover:shadow-md transition-all flex flex-col items-center justify-center text-center p-2 gap-2"
                                >
                                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
                                        {cat[0]}
                                    </div>
                                    <span className="text-sm font-medium leading-tight">{cat}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        )
    }

    // --- VIEW: Capture Mode ---
    return (
        <div className="min-h-screen bg-black text-white flex flex-col">
            {/* High Contrast Header */}
            <div className="bg-[#ccff00] text-black px-4 py-3 sticky top-0 z-40 flex items-center justify-between shadow-xl">
                <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-bold tracking-widest opacity-80">Active Session</span>
                    <div className="flex items-center gap-1 font-bold leading-tight">
                        <span className="truncate max-w-[150px]">{currentVendorName}</span>
                        <span className="opacity-40">/</span>
                        <span className="truncate max-w-[100px]">{selectedCategory}</span>
                        <ChevronDown className="h-3 w-3 opacity-50" onClick={() => setIsSessionActive(false)} />
                    </div>
                </div>
                <div className="flex gap-2">
                    <Link href="/dashboard">
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-black/70 hover:text-black hover:bg-black/10 rounded-full">
                            <LayoutDashboard className="h-5 w-5" />
                        </Button>
                    </Link>
                </div>
            </div>

            <div className="flex-1 flex flex-col space-y-6 p-4 pb-32">
                {/* Current Input Card */}
                {drafts.length > 0 && (
                    <div className="bg-zinc-900 rounded-2xl p-4 shadow-sm space-y-4 border border-zinc-800">
                        {/* Media Area */}
                        <div className="grid grid-cols-4 gap-2">
                            {/* Add Button */}
                            <div
                                onClick={() => fileInputRefs.current[drafts[0].id]?.click()}
                                className="aspect-square bg-[#ccff00] rounded-xl flex flex-col items-center justify-center text-black font-bold cursor-pointer active:scale-95 transition-transform"
                            >
                                <Camera className="h-6 w-6 mb-1" />
                                <span className="text-[10px] uppercase">Add</span>
                                <input
                                    ref={el => { if (el) fileInputRefs.current[drafts[0].id] = el }}
                                    type="file"
                                    accept="image/*,video/*"
                                    multiple
                                    className="hidden"
                                    onChange={(e) => handleMediaSelect(drafts[0].id, e)}
                                />
                            </div>

                            {/* Thumbnails */}
                            {drafts[0].media.map(m => (
                                <div key={m.id} className="relative aspect-square rounded-xl overflow-hidden bg-black/50 border border-zinc-700">
                                    {m.type === 'video' ? <video src={m.previewUrl} className="w-full h-full object-cover" /> : <Image src={m.previewUrl} alt="" fill className="object-cover" />}
                                    {m.uploading && <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><Loader2 className="h-4 w-4 animate-spin text-white" /></div>}
                                    <X className="absolute top-1 right-1 h-4 w-4 text-white bg-black/50 rounded-full p-0.5" onClick={() => removeMedia(drafts[0].id, m.id)} />
                                </div>
                            ))}
                        </div>

                        {/* Fields */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-bold">₹</span>
                                <Input
                                    className="pl-8 h-12 bg-black border-zinc-700 text-white font-mono text-lg focus:border-[#ccff00] transition-colors rounded-xl"
                                    placeholder="Price"
                                    type="number"
                                    value={drafts[0].price}
                                    onChange={(e) => updateDraft(drafts[0].id, 'price', e.target.value)}
                                />
                            </div>
                            <Input
                                className="h-12 bg-black border-zinc-700 text-white font-mono text-lg focus:border-[#ccff00] transition-colors rounded-xl text-center"
                                placeholder="MOQ"
                                type="number"
                                value={drafts[0].moq}
                                onChange={(e) => updateDraft(drafts[0].id, 'moq', e.target.value)}
                            />
                        </div>
                        <Textarea
                            className="bg-black border-zinc-700 text-white resize-none min-h-[60px] focus:border-[#ccff00] rounded-xl"
                            placeholder="Add notes..."
                            value={drafts[0].notes}
                            onChange={(e) => updateDraft(drafts[0].id, 'notes', e.target.value)}
                        />
                    </div>
                )}

                {/* Recent Stream */}
                <div className="space-y-2">
                    <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest pl-1">Recently Added</h3>
                    {items.slice(0, 5).map(item => (
                        <div key={item.id} className="flex items-center gap-3 p-3 bg-zinc-900/50 rounded-xl border border-zinc-800/50">
                            <div className="h-10 w-10 relative bg-black rounded-lg overflow-hidden shrink-0">
                                {item.image_url && <Image src={item.image_url} alt="" fill className="object-cover" />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-sm font-bold text-white truncate">{item.category}</div>
                                <div className="text-xs text-zinc-400">₹{item.price} • MOQ {item.moq}</div>
                            </div>
                            <div className="text-[10px] text-zinc-600 font-mono">
                                {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Sticky Action Footer */}
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black to-transparent z-50">
                <Button
                    size="lg"
                    className={cn(
                        "w-full h-14 rounded-2xl text-lg font-bold shadow-[0_0_20px_rgba(204,255,0,0.3)] transition-all",
                        saving ? "bg-zinc-800 text-zinc-400" : "bg-[#ccff00] text-black hover:bg-[#bbe000]"
                    )}
                    onClick={handleSaveAll}
                    disabled={saving}
                >
                    {saving ? <Loader2 className="animate-spin mr-2" /> : <Save className="mr-2 h-5 w-5" />}
                    {saving ? "Saving..." : "Save Item"}
                </Button>
            </div>
        </div>
    )
}
