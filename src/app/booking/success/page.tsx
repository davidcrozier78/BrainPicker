import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import Link from "next/link";
import { getStripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function BookingSuccessPage({
  searchParams,
}: {
  searchParams: { session_id?: string };
}) {
  if (!searchParams.session_id) {
    redirect("/book");
  }

  // Verify the Stripe session
  let stripeSession;
  try {
    stripeSession = await getStripe().checkout.sessions.retrieve(
      searchParams.session_id
    );
  } catch {
    redirect("/book");
  }

  // Update booking status if needed
  const booking = await prisma.booking.findUnique({
    where: { stripeSessionId: searchParams.session_id },
    include: { slot: { include: { slotType: true } } },
  });

  if (!booking) {
    redirect("/book");
  }

  // Update to confirmed if payment succeeded
  if (
    stripeSession.payment_status === "paid" &&
    booking.status === "pending"
  ) {
    await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: "confirmed",
        stripePaymentId: stripeSession.payment_intent as string,
      },
    });
  }

  const price = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: booking.currency,
  }).format(booking.amountInCents / 100);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
      <div className="bg-white rounded-2xl border border-gray-200 p-8">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg
            className="w-8 h-8 text-green-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>

        <h1 className="text-3xl font-bold mb-2">Booking Confirmed!</h1>
        <p className="text-gray-600 mb-8">
          Your session has been booked and payment received.
        </p>

        <div className="bg-gray-50 rounded-xl p-6 text-left mb-8">
          <h2 className="font-semibold text-lg mb-4">Session Details</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Session</p>
              <p className="font-medium">{booking.slot.slotType.title}</p>
            </div>
            <div>
              <p className="text-gray-500">Date</p>
              <p className="font-medium">
                {format(new Date(booking.slot.startTime), "EEEE, d MMMM yyyy")}
              </p>
            </div>
            <div>
              <p className="text-gray-500">Time</p>
              <p className="font-medium">
                {format(new Date(booking.slot.startTime), "h:mm a")} &ndash;{" "}
                {format(new Date(booking.slot.endTime), "h:mm a")}
              </p>
            </div>
            <div>
              <p className="text-gray-500">Amount Paid</p>
              <p className="font-medium text-green-600">{price}</p>
            </div>
          </div>
          {booking.notes && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-gray-500 text-sm">Your Notes</p>
              <p className="text-sm mt-1">{booking.notes}</p>
            </div>
          )}
        </div>

        <p className="text-gray-500 text-sm mb-6">
          A confirmation has been sent to <strong>{booking.email}</strong>.
        </p>

        <Link
          href="/book"
          className="inline-flex items-center px-6 py-3 bg-brand-600 text-white font-medium rounded-xl hover:bg-brand-700 transition-colors"
        >
          Book Another Session
        </Link>
      </div>
    </div>
  );
}
