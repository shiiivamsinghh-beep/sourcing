import { getTripById } from "@/app/actions/trips";
import TripDetail from "@/components/trip-detail";
import { notFound } from "next/navigation";

interface Props {
    params: Promise<{ id: string }>;
}

export default async function Page({ params }: Props) {
    const resolvedParams = await params;
    const trip = await getTripById(resolvedParams.id);

    if (!trip) {
        notFound();
    }

    return <TripDetail trip={trip} />;
}
