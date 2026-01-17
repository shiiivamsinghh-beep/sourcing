export type Vendor = {
    id: string;
    name: string;
    phone?: string;
    shop_number?: string;
    market_name?: string;
    visiting_card_url?: string;
    created_at: string;
    created_by?: string;
};

export type Trip = {
    id: string;
    name: string;
    date: string;
    location?: string;
    status: 'active' | 'completed';
    created_at: string;
    user_id: string;
};

export type SourcedItem = {
    id: string;
    trip_id: string;
    vendor_id?: string;
    image_url: string;
    price?: number;
    moq?: number;
    category?: string;
    description?: string;
    voice_note_url?: string;
    status: 'draft' | 'synced' | 'approved' | 'published';
    retail_price?: number;
    images?: string[];
    video_url?: string;
    created_at: string;
    created_by: string;
};
