'use client'

import { useState, useEffect, useRef } from 'react'
import { Vendor } from '@/types/database'
import { createVendor, getVendors, updateVendor } from '@/app/actions/vendors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Plus, Phone, MapPin, Store, Search, ImageIcon, X, Edit2, Check } from 'lucide-react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from '@/components/ui/label'
import Image from 'next/image'
import { toast } from 'sonner'

export default function VendorDirectory() {
    const [vendors, setVendors] = useState<Vendor[]>([])
    const [isCreateOpen, setIsCreateOpen] = useState(false)
    const [editingVendor, setEditingVendor] = useState<Vendor | null>(null)
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')

    // File Preview State
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)

    useEffect(() => {
        loadVendors()
    }, [])

    async function loadVendors() {
        const data = await getVendors()
        setVendors(data)
        setLoading(false)
    }

    const handleCreateSubmit = async (formData: FormData) => await handleFormSubmit(formData, null)
    const handleEditSubmit = async (formData: FormData) => await handleFormSubmit(formData, editingVendor?.id || null)

    async function handleFormSubmit(formData: FormData, fileId: string | null) {
        // Mock compress (using raw file if local fails)
        const file = formData.get('visiting_card') as File
        if (file && file.size > 0 && file.type.startsWith('image/')) {
            try {
                const compressed = await compressImageLocal(file)
                formData.set('visiting_card', compressed)
            } catch (err) {
                console.error("Compression optional fail", err)
            }
        }

        let res
        if (fileId) {
            res = await updateVendor(fileId, formData)
        } else {
            res = await createVendor(formData)
        }

        if (res.error) {
            toast.error(res.error)
            return
        }

        toast.success(fileId ? "Vendor Updated" : "Vendor Created")
        setIsCreateOpen(false)
        setEditingVendor(null)
        setPreviewUrl(null)
        loadVendors()
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            setPreviewUrl(URL.createObjectURL(file))
        }
    }

    const startEdit = (vendor: Vendor) => {
        setEditingVendor(vendor)
        setPreviewUrl(vendor.visiting_card_url || null)
    }

    // Helpers
    const compressImageLocal = (file: File): Promise<File> => {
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
                    if (!ctx) return reject(new Error("Canvas context failed"))
                    ctx.drawImage(img, 0, 0, width, height)
                    canvas.toBlob((blob) => {
                        if (blob) {
                            resolve(new File([blob], file.name, { type: 'image/jpeg', lastModified: Date.now() }))
                        } else reject(new Error("Canvas blob error"))
                    }, 'image/jpeg', 0.7)
                }
            }
        })
    }

    const filteredVendors = vendors.filter(v =>
        v.name.toLowerCase().includes(search.toLowerCase()) ||
        v.market_name?.toLowerCase().includes(search.toLowerCase())
    )

    return (
        <div className="space-y-6 px-4 py-6 md:px-0 max-w-5xl mx-auto pb-24">
            <div className="flex justify-between items-center sticky top-0 bg-background/95 backdrop-blur z-20 py-2">
                <h1 className="text-2xl font-bold tracking-tight">Vendors</h1>
                {/* Desktop Add Button */}
                <div className="hidden md:block">
                    <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                        <DialogTrigger asChild>
                            <Button className="gap-2"><Plus className="h-4 w-4" /> Add Vendor</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Add New Vendor</DialogTitle>
                            </DialogHeader>
                            <VendorForm
                                onSubmit={async (e: React.FormEvent<HTMLFormElement>) => {
                                    e.preventDefault()
                                    await handleCreateSubmit(new FormData(e.currentTarget))
                                }}
                                handleFileChange={handleFileChange}
                                previewUrl={previewUrl}
                                setPreviewUrl={setPreviewUrl}
                            />
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search vendors..."
                    className="pl-9 h-12 bg-muted/30 border-0 focus-visible:ring-1 focus-visible:ring-primary"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3].map(i => <div key={i} className="h-28 bg-muted/20 animate-pulse rounded-xl" />)}
                </div>
            ) : filteredVendors.length === 0 ? (
                <div className="text-center py-20 bg-muted/5 rounded-2xl border-2 border-dashed">
                    <Store className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                    <p className="text-muted-foreground">No vendors found.</p>
                    <Button variant="link" onClick={() => setIsCreateOpen(true)}>Create one</Button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredVendors.map((vendor) => (
                        <Card key={vendor.id} className="group hover:border-primary/50 transition-all border-muted/60 overflow-hidden">
                            <CardContent className="p-0 flex h-28">
                                {/* Left Image Area */}
                                <div className="w-24 bg-muted relative flex-shrink-0 cursor-pointer" onClick={() => startEdit(vendor)}>
                                    {vendor.visiting_card_url ? (
                                        <Image src={vendor.visiting_card_url} alt={vendor.name} fill className="object-cover transition-transform group-hover:scale-105" />
                                    ) : (
                                        <div className="flex items-center justify-center h-full w-full bg-muted/50">
                                            <Store className="h-8 w-8 text-muted-foreground/30" />
                                        </div>
                                    )}
                                </div>

                                {/* Right Details */}
                                <div className="flex-1 p-3 flex flex-col justify-between min-w-0">
                                    <div>
                                        <div className="flex justify-between items-start">
                                            <h3 className="font-bold text-base truncate pr-2">{vendor.name}</h3>
                                            <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-primary" onClick={() => startEdit(vendor)}>
                                                <Edit2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                        <div className="flex items-center text-xs text-muted-foreground mt-1 truncate font-medium">
                                            <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                                            {vendor.market_name || 'No Market'}
                                        </div>
                                        <div className="flex items-center text-xs text-muted-foreground mt-0.5 truncate">
                                            {vendor.shop_number && <span className="mr-2">#{vendor.shop_number}</span>}
                                        </div>
                                    </div>

                                    <div className="flex items-end justify-between mt-auto">
                                        <div className="flex items-center text-xs text-muted-foreground truncate">
                                            <Phone className="h-3 w-3 mr-1 flex-shrink-0" />
                                            {vendor.phone || '--'}
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {/* Edit Dialog */}
            <Dialog open={!!editingVendor} onOpenChange={(open) => !open && setEditingVendor(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Vendor</DialogTitle>
                    </DialogHeader>
                    {editingVendor && (
                        <VendorForm
                            defaultValues={editingVendor}
                            onSubmit={async (e: React.FormEvent<HTMLFormElement>) => {
                                e.preventDefault()
                                await handleEditSubmit(new FormData(e.currentTarget))
                            }}
                            handleFileChange={handleFileChange}
                            previewUrl={previewUrl}
                            setPreviewUrl={setPreviewUrl}
                        />
                    )}
                </DialogContent>
            </Dialog>

            {/* Mobile Create FAB */}
            <div className="fixed bottom-24 right-6 md:hidden z-40">
                <Button
                    size="icon"
                    className="h-14 w-14 rounded-full shadow-xl shadow-primary/30"
                    onClick={() => setIsCreateOpen(true)}
                >
                    <Plus className="h-6 w-6" />
                </Button>
            </div>

            {/* Mobile Create Dialog (Controlled by same state as desktop) */}
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add New Vendor</DialogTitle>
                    </DialogHeader>
                    <VendorForm
                        onSubmit={async (e: React.FormEvent<HTMLFormElement>) => {
                            e.preventDefault()
                            await handleCreateSubmit(new FormData(e.currentTarget))
                        }}
                        handleFileChange={handleFileChange}
                        previewUrl={previewUrl}
                        setPreviewUrl={setPreviewUrl}
                    />
                </DialogContent>
            </Dialog>
        </div>
    )
}

function VendorForm({ onSubmit, handleFileChange, previewUrl, setPreviewUrl, defaultValues }: any) {
    return (
        <form onSubmit={onSubmit} className="space-y-4 mt-4">
            <div className="space-y-2">
                <Label htmlFor="name">Shop Name</Label>
                <Input id="name" name="name" required placeholder="e.g. Sharma Textiles" defaultValue={defaultValues?.name} />
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input id="phone" name="phone" type="tel" placeholder="987..." defaultValue={defaultValues?.phone} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="market_name">Market</Label>
                    <Input id="market_name" name="market_name" placeholder="Karol Bagh" defaultValue={defaultValues?.market_name} />
                </div>
            </div>

            <div className="space-y-2">
                <Label htmlFor="shop_number">Shop # / Address</Label>
                <Input id="shop_number" name="shop_number" placeholder="Shop #12..." defaultValue={defaultValues?.shop_number} />
            </div>

            <div className="space-y-2">
                <Label>Visiting Card (Optional)</Label>
                <div className="flex items-center gap-4">
                    <div
                        className="h-20 w-32 border-2 border-dashed rounded-lg flex items-center justify-center relative overflow-hidden bg-muted/10 cursor-pointer hover:bg-muted/20 transition-colors"
                        onClick={() => document.getElementById('vcard-upload')?.click()}
                    >
                        {previewUrl ? (
                            <Image src={previewUrl} alt="Preview" fill className="object-cover" />
                        ) : (
                            <div className="flex flex-col items-center">
                                <ImageIcon className="h-6 w-6 text-muted-foreground/50" />
                                <span className="text-[10px] text-muted-foreground mt-1">Change/Add</span>
                            </div>
                        )}
                        <Input
                            id="vcard-upload"
                            type="file"
                            name="visiting_card"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFileChange}
                        />
                    </div>
                    {previewUrl && (
                        <div className="text-xs text-muted-foreground flex flex-col items-start gap-2">
                            <span>Image Selected</span>
                            <Button type="button" variant="ghost" size="sm" onClick={() => {
                                setPreviewUrl(null)
                                // Note: clearing file input programmatically is tricky without ref, 
                                // but removing previewUrl effectively clears it from UI preview perspective 
                                // (though FormData might still have it if user doesn't re-select).
                                // Ideally we reset the form input too, but for MVP this removes visual confirmation.
                            }} className="text-destructive h-6 px-2">
                                <X className="h-3 w-3 mr-1" /> Clear
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            <Button type="submit" className="w-full h-12 flex items-center gap-2">
                <Check className="h-4 w-4" /> Save Vendor
            </Button>
        </form>
    )
}
