import { prisma } from "@/lib/prisma";
import { SlotCard } from "@/components/slot-card";
import { format, startOfDay, addDays } from "date-fns";

export const dynamic = "force-dynamic";

export default async function BookPage() {
  const slotTypes = await prisma.slotType.findMany({
    where: { active: true },
    orderBy: { priceInCents: "asc" },
  });

  const availableSlots = await prisma.slot.findMany({
    where: {
      available: true,
      startTime: { gte: new Date() },
      booking: null,
    },
    include: { slotType: true },
    orderBy: { startTime: "asc" },
  });

  // Group slots by date
  const slotsByDate = new Map<string, typeof availableSlots>();
  for (const slot of availableSlots) {
    const dateKey = format(new Date(slot.startTime), "yyyy-MM-dd");
    if (!slotsByDate.has(dateKey)) {
      slotsByDate.set(dateKey, []);
    }
    slotsByDate.get(dateKey)!.push(slot);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold mb-2">Book a Session</h1>
        <p className="text-gray-600">
          Choose from the available time slots below.
        </p>
      </div>

      {/* Session Types */}
      {slotTypes.length > 0 && (
        <div className="mb-12">
          <h2 className="text-xl font-semibold mb-4">Session Types</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {slotTypes.map((type) => (
              <div
                key={type.id}
                className="bg-white rounded-xl p-6 border border-gray-200"
              >
                <h3 className="font-semibold text-lg mb-1">{type.title}</h3>
                <p className="text-gray-500 text-sm mb-3">{type.description}</p>
                <div className="flex items-center gap-3">
                  <span className="text-brand-600 font-bold">
                    {new Intl.NumberFormat("en-GB", {
                      style: "currency",
                      currency: type.currency,
                    }).format(type.priceInCents / 100)}
                  </span>
                  <span className="text-gray-400 text-sm">
                    {type.durationMin} minutes
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Available Slots */}
      {slotsByDate.size === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-200">
          <p className="text-gray-500 text-lg mb-2">No slots available right now</p>
          <p className="text-gray-400">Check back soon for new availability.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {Array.from(slotsByDate.entries()).map(([dateKey, slots]) => (
            <div key={dateKey}>
              <h2 className="text-lg font-semibold mb-3 text-gray-800">
                {format(new Date(dateKey + "T00:00:00"), "EEEE, d MMMM yyyy")}
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {slots.map((slot) => (
                  <SlotCard key={slot.id} slot={slot} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
