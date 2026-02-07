import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { z } from "zod";
import { format } from "date-fns";

const bookingSchema = z.object({
  slotId: z.string(),
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email is required"),
  notes: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { slotId, name, email, notes } = bookingSchema.parse(body);

    // Find the slot and verify it's available
    const slot = await prisma.slot.findUnique({
      where: { id: slotId },
      include: { slotType: true, booking: true },
    });

    if (!slot) {
      return NextResponse.json({ error: "Slot not found" }, { status: 404 });
    }

    if (slot.booking || !slot.available) {
      return NextResponse.json(
        { error: "This slot is no longer available" },
        { status: 409 }
      );
    }

    // Find or create user
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: { email, name },
      });
    }

    // Create Stripe Checkout session
    const session = await getStripe().checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: slot.slotType.currency.toLowerCase(),
            product_data: {
              name: `${slot.slotType.title} - BrainPicker Session`,
              description: `${slot.slotType.durationMin} min session on ${format(
                new Date(slot.startTime),
                "EEEE d MMMM yyyy 'at' h:mm a"
              )}`,
            },
            unit_amount: slot.slotType.priceInCents,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      customer_email: email,
      metadata: {
        slotId: slot.id,
        userId: user.id,
        name,
        notes: notes || "",
      },
      success_url: `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/booking/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/book/${slot.id}`,
    });

    // Create a pending booking
    const booking = await prisma.booking.create({
      data: {
        slotId: slot.id,
        userId: user.id,
        name,
        email,
        notes,
        status: "pending",
        stripeSessionId: session.id,
        amountInCents: slot.slotType.priceInCents,
        currency: slot.slotType.currency,
      },
    });

    // Mark slot as unavailable
    await prisma.slot.update({
      where: { id: slot.id },
      data: { available: false },
    });

    return NextResponse.json({
      checkoutUrl: session.url,
      bookingId: booking.id,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0].message },
        { status: 400 }
      );
    }
    console.error("Booking error:", err);
    return NextResponse.json(
      { error: "Failed to create booking" },
      { status: 500 }
    );
  }
}
