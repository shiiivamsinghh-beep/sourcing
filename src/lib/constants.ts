export const CATEGORIES = [
    "Cases & Covers",
    "Screen Guards",
    "Chargers & Adapters",
    "Cables & Data Lines",
    "Earphones & Audio",
    "Power Banks",
    "Mobile Stands & Mounts",
    "Spare Parts",
    "Smart Watch Accessories",
    "Other"
] as const;

export type Category = typeof CATEGORIES[number];
