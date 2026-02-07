import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { BookingForm } from "@/components/booking-form";

export const dynamic = "force-dynamic";

export default async function BookSlotPage({
  params,
}: {
  params: { slotId: string };
}) {
  const slot = await prisma.slot.findUnique({
    where: { id: params.slotId },
    include: { slotType: true, booking: true },
  });

  if (!slot || slot.booking || !slot.available) {
    notFound();
  }

  const price = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: slot.slotType.currency,
  }).format(slot.slotType.priceInCents / 100);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold mb-8">Complete Your Booking</h1>

      <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4">{slot.slotType.title}</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500">Date</p>
            <p className="font-medium">
              {format(new Date(slot.startTime), "EEEE, d MMMM yyyy")}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Time</p>
            <p className="font-medium">
              {format(new Date(slot.startTime), "h:mm a")} &ndash;{" "}
              {format(new Date(slot.endTime), "h:mm a")}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Duration</p>
            <p className="font-medium">{slot.slotType.durationMin} minutes</p>
          </div>
          <div>
            <p className="text-gray-500">Price</p>
            <p className="font-medium text-brand-600 text-lg">{price}</p>
          </div>
        </div>
      </div>

      <BookingForm
        slotId={slot.id}
        slotTypeTitle={slot.slotType.title}
        price={price}
      />
    </div>
  );
}
