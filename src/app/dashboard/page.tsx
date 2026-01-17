'use client'

import { useState, useEffect } from 'react'
import { SourcedItem, Vendor } from '@/types/database'
import { CATEGORIES } from '@/lib/constants'
import { getVendors } from '@/app/actions/vendors'
import { getFilteredItems, updateSourcedItem } from '@/app/actions/items'
import { generateCSV, downloadGeneratedCSV } from '@/lib/csv-export'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Loader2, Save, Download, Filter, Video, Search, ChevronDown, X, Edit2 } from 'lucide-react'
import Image from 'next/image'
import { toast } from 'sonner'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    SheetClose,
    SheetFooter
} from "@/components/ui/sheet"
import { Badge } from '@/components/ui/badge'

export default function DashboardPage() {
    // --- State ---
    const [items, setItems] = useState<(SourcedItem & { vendors: { name: string } | null })[]>([])
    const [vendors, setVendors] = useState<Vendor[]>([])
    const [loading, setLoading] = useState(true)

    // Filters
    const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0])
    const [vendorId, setVendorId] = useState<string>('')
    const [category, setCategory] = useState<string>('')

    // Editing
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editForm, setEditForm] = useState<{ price: string, moq: string, description: string }>({ price: '', moq: '', description: '' })

    // --- Effects ---
    useEffect(() => {
        loadVendors()
    }, [])

    useEffect(() => {
        loadItems()
    }, [date, vendorId, category])

    // --- Loaders ---
    async function loadVendors() {
        const v = await getVendors()
        setVendors(v)
    }

    async function loadItems() {
        setLoading(true)
        try {
            const data = await getFilteredItems({ date, vendor_id: vendorId, category })
            setItems(data)
        } catch (e) {
            toast.error("Failed to load items")
        } finally {
            setLoading(false)
        }
    }

    // --- Actions ---
    const handleEditClick = (item: SourcedItem) => {
        setEditingId(item.id)
        setEditForm({
            price: item.price?.toString() || '',
            moq: item.moq?.toString() || '',
            description: item.description || ''
        })
    }

    const handleCancelEdit = () => {
        setEditingId(null)
    }

    const handleSaveEdit = async (id: string) => {
        const result = await updateSourcedItem(id, {
            price: parseFloat(editForm.price),
            moq: parseInt(editForm.moq) || 0,
            description: editForm.description
        })

        if (result.data) {
            toast.success("Item updated")
            setEditingId(null)
            loadItems()
        } else {
            toast.error("Update failed: " + result.error)
        }
    }

    const downloadCSV = () => {
        const csvContent = generateCSV(items)
        downloadGeneratedCSV(csvContent, `sourcing_report_${date}_${vendorId ? 'vendor' : 'all'}.csv`)
    }

    // --- Render ---

    // Derived Stats
    const totalItems = items.length
    const uniqueVendors = new Set(items.map(i => i.vendor_id)).size

    return (
        <div className="min-h-screen bg-background pb-24 md:pb-8">
            {/* Header / Top Bar */}
            <div className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b px-4 py-3 flex items-center justify-between">
                <h1 className="font-bold text-lg">Dashboard</h1>
                <div className="flex gap-2">
                    <Sheet>
                        <SheetTrigger asChild>
                            <Button variant="outline" size="sm" className="gap-2">
                                <Filter className="h-4 w-4" /> Filters
                                {(vendorId || category) && <div className="w-2 h-2 rounded-full bg-primary" />}
                            </Button>
                        </SheetTrigger>
                        <SheetContent>
                            <SheetHeader>
                                <SheetTitle>Filter Products</SheetTitle>
                                <SheetDescription>Narrow down your sourcing list.</SheetDescription>
                            </SheetHeader>
                            <div className="grid gap-4 py-4">
                                <div className="space-y-2">
                                    <Label>Date</Label>
                                    <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Vendor</Label>
                                    <select
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3"
                                        value={vendorId}
                                        onChange={(e) => setVendorId(e.target.value)}
                                    >
                                        <option value="">All Vendors</option>
                                        {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Category</Label>
                                    <select
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3"
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                    >
                                        <option value="">All Categories</option>
                                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                                <Button variant="ghost" onClick={() => { setCategory(''); setVendorId(''); }}>Clear Filters</Button>
                            </div>
                            <SheetFooter>
                                <SheetClose asChild>
                                    <Button type="submit">Done</Button>
                                </SheetClose>
                            </SheetFooter>
                        </SheetContent>
                    </Sheet>

                    <Button onClick={downloadCSV} disabled={items.length === 0} size="sm" variant="secondary">
                        <Download className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="px-4 py-4 flex gap-3 overflow-x-auto no-scrollbar">
                <div className="flex-shrink-0 bg-muted/40 px-3 py-1.5 rounded-full text-xs font-medium border">
                    Total Items: <span className="text-foreground font-bold">{totalItems}</span>
                </div>
                <div className="flex-shrink-0 bg-muted/40 px-3 py-1.5 rounded-full text-xs font-medium border">
                    Vendors: <span className="text-foreground font-bold">{uniqueVendors}</span>
                </div>
                {date && <div className="flex-shrink-0 bg-primary/10 text-primary px-3 py-1.5 rounded-full text-xs font-medium border border-primary/20">
                    Date: {new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </div>}
            </div>

            {/* Main Content */}
            <div className="px-4 space-y-3">
                {loading ? (
                    <div className="flex flex-col gap-3">
                        {[1, 2, 3].map(i => <div key={i} className="h-28 bg-muted/20 animate-pulse rounded-xl" />)}
                    </div>
                ) : items.length === 0 ? (
                    <div className="text-center py-20 text-muted-foreground">
                        <Search className="h-10 w-10 mx-auto mb-3 opacity-20" />
                        <p>No items found.</p>
                    </div>
                ) : (
                    items.map(item => (
                        <Card key={item.id} className="overflow-hidden border-muted/60 shadow-none hover:border-primary/40 transition-colors">
                            <div className="flex h-32">
                                {/* Left: Image (Fixed Width) */}
                                <div className="w-28 relative bg-black flex-shrink-0">
                                    {item.video_url ? (
                                        <video src={item.video_url} className="w-full h-full object-cover opacity-90" muted playsInline />
                                    ) : (
                                        <Image src={item.image_url} alt="Item" fill className="object-cover" />
                                    )}
                                    {item.video_url && <Video className="absolute top-2 right-2 text-white w-3 h-3 drop-shadow-md" />}
                                    <div className="absolute bottom-2 left-2 flex gap-1">
                                        {item.images && item.images.length > 1 && (
                                            <div className="bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded backdrop-blur-sm">
                                                +{item.images.length - 1}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Right: Content */}
                                <div className="flex-1 p-3 flex flex-col justify-between min-w-0">
                                    {editingId === item.id ? (
                                        <div className="flex flex-col gap-2 h-full">
                                            <div className="flex gap-2">
                                                <Input
                                                    className="h-8 text-xs p-2"
                                                    placeholder="Price"
                                                    value={editForm.price}
                                                    onChange={e => setEditForm(prev => ({ ...prev, price: e.target.value }))}
                                                    type="number"
                                                />
                                                <Input
                                                    className="h-8 text-xs p-2"
                                                    placeholder="MOQ"
                                                    value={editForm.moq}
                                                    onChange={e => setEditForm(prev => ({ ...prev, moq: e.target.value }))}
                                                />
                                            </div>
                                            <Textarea
                                                className="h-full min-h-[40px] text-xs p-2 resize-none"
                                                placeholder="Notes"
                                                value={editForm.description}
                                                onChange={e => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                                            />
                                            <div className="flex justify-end gap-2 mt-auto">
                                                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={handleCancelEdit}><X className="h-3 w-3" /></Button>
                                                <Button size="icon" className="h-6 w-6" onClick={() => handleSaveEdit(item.id)}><Save className="h-3 w-3" /></Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <div>
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider mb-0.5">{item.category}</div>
                                                        <div className="font-bold text-base flex items-baseline gap-1">
                                                            ₹{item.price}
                                                            <span className="text-xs font-normal text-muted-foreground">/ {item.moq} pc</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <p className="text-xs text-muted-foreground line-clamp-2 mt-1 leading-snug">
                                                    {item.description || "No notes"}
                                                </p>
                                            </div>

                                            <div className="flex justify-between items-end mt-2">
                                                <Badge variant="secondary" className="text-[10px] px-1.5 h-5 font-normal bg-muted text-muted-foreground hover:bg-muted truncate max-w-[120px]">
                                                    {item.vendors?.name}
                                                </Badge>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground/50 hover:text-primary -mr-2 -mb-2" onClick={() => handleEditClick(item)}>
                                                    <Edit2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </Card>
                    ))
                )}
            </div>
        </div>
    )
}
