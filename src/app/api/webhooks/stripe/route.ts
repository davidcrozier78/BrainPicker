import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import Stripe from "stripe";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const sig = request.headers.get("stripe-signature");

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = getStripe().webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;

    if (session.payment_status === "paid") {
      await prisma.booking.update({
        where: { stripeSessionId: session.id },
        data: {
          status: "confirmed",
          stripePaymentId: session.payment_intent as string,
        },
      });
    }
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data.object as Stripe.Checkout.Session;

    const booking = await prisma.booking.findUnique({
      where: { stripeSessionId: session.id },
    });

    if (booking && booking.status === "pending") {
      // Release the slot
      await prisma.slot.update({
        where: { id: booking.slotId },
        data: { available: true },
      });
      await prisma.booking.update({
        where: { id: booking.id },
        data: { status: "cancelled" },
      });
    }
  }

  return NextResponse.json({ received: true });
}
