import { SourcedItem } from "@/types/database";

export function generateCSV(items: (SourcedItem & { vendors: { name: string } | null })[]) {
    // Columns from template:
    // Type, SKU, Name, Published, Is featured?, Visibility in catalog, Short description, Description, 
    // Regular price, Categories, Images, Parent, Attribute 1 name, Attribute 1 value(s), 
    // Attribute 1 visible, Attribute 1 global, Manage stock?, Stock, In stock?, MOQ

    const headers = [
        "Type", "SKU", "Name", "Published", "Is featured?", "Visibility in catalog",
        "Short description", "Description", "Regular price", "Categories", "Images",
        "Parent", "Attribute 1 name", "Attribute 1 value(s)", "Attribute 1 visible",
        "Attribute 1 global", "Manage stock?", "Stock", "In stock?", "MOQ"
    ];

    const rows = items.map(item => {
        const vendorName = item.vendors?.name || "Unknown Vendor";
        const category = item.category || "Uncategorized";
        // Generate a SKU: VEND-CAT-ID (shortened)
        const sku = `${vendorName.substring(0, 3).toUpperCase()}-${category.substring(0, 3).toUpperCase()}-${item.id.substring(0, 4)}`.replace(/\s+/g, '');

        // Construct Name
        const name = "";

        // Images: Combine main image_url and images array
        const allImages = [item.image_url, ...(item.images || [])].filter(Boolean).join(', ');

        return [
            "simple", // Type
            sku, // SKU
            name, // Name
            "1", // Published
            "0", // Is featured?
            "visible", // Visibility
            "", // Short description
            `"${(item.description || '').replace(/"/g, '""')}"`, // Description (escaped)
            item.price || "0", // Regular price
            category, // Categories
            `"${allImages}"`, // Images
            "", // Parent
            "Vendor", // Attribute 1 name
            `"${vendorName}"`, // Attribute 1 value
            "1", // Attribute 1 visible
            "1", // Attribute 1 global
            "1", // Manage stock?
            "1000", // Stock (Default)
            "1", // In stock?
            item.moq || "1" // MOQ
        ];
    });

    const csvContent = "data:text/csv;charset=utf-8,"
        + headers.join(",") + "\n"
        + rows.map(e => e.join(",")).join("\n");

    return csvContent;
}

export function downloadGeneratedCSV(content: string, filename: string) {
    const encodedUri = encodeURI(content);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
