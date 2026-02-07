"use client";

import { format } from "date-fns";
import { useRouter } from "next/navigation";

interface SlotCardProps {
  slot: {
    id: string;
    startTime: Date | string;
    endTime: Date | string;
    slotType: {
      title: string;
      durationMin: number;
      priceInCents: number;
      currency: string;
    };
  };
}

export function SlotCard({ slot }: SlotCardProps) {
  const router = useRouter();
  const start = new Date(slot.startTime);
  const end = new Date(slot.endTime);
  const price = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: slot.slotType.currency,
  }).format(slot.slotType.priceInCents / 100);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 hover:border-brand-300 hover:shadow-md transition-all">
      <div className="flex justify-between items-start mb-3">
        <div>
          <p className="font-semibold text-brand-700">{slot.slotType.title}</p>
          <p className="text-sm text-gray-500">{slot.slotType.durationMin} min</p>
        </div>
        <span className="text-lg font-bold text-gray-900">{price}</span>
      </div>
      <div className="mb-4">
        <p className="text-sm text-gray-700">
          {format(start, "h:mm a")} &ndash; {format(end, "h:mm a")}
        </p>
      </div>
      <button
        onClick={() => router.push(`/book/${slot.id}`)}
        className="w-full py-2.5 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition-colors"
      >
        Book This Slot
      </button>
    </div>
  );
}
