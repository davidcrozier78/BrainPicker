import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createSlotSchema = z.object({
  slotTypeId: z.string(),
  startTime: z.string(),
  endTime: z.string(),
});

const createSlotTypeSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  durationMin: z.number().min(15),
  priceInCents: z.number().min(0),
  currency: z.string().default("GBP"),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email || !isAdmin(session.user.email)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const slots = await prisma.slot.findMany({
    include: { slotType: true, booking: true },
    orderBy: { startTime: "asc" },
  });

  const slotTypes = await prisma.slotType.findMany({
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ slots, slotTypes });
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email || !isAdmin(session.user.email)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();

  // Determine if creating a slot or slot type
  if (body.slotTypeId) {
    const data = createSlotSchema.parse(body);
    const slot = await prisma.slot.create({
      data: {
        slotTypeId: data.slotTypeId,
        startTime: new Date(data.startTime),
        endTime: new Date(data.endTime),
      },
      include: { slotType: true },
    });
    return NextResponse.json(slot);
  } else {
    const data = createSlotTypeSchema.parse(body);
    const slotType = await prisma.slotType.create({ data });
    return NextResponse.json(slotType);
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email || !isAdmin(session.user.email)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const slotId = searchParams.get("slotId");

  if (!slotId) {
    return NextResponse.json({ error: "Slot ID required" }, { status: 400 });
  }

  const slot = await prisma.slot.findUnique({
    where: { id: slotId },
    include: { booking: true },
  });

  if (!slot) {
    return NextResponse.json({ error: "Slot not found" }, { status: 404 });
  }

  if (slot.booking) {
    return NextResponse.json(
      { error: "Cannot delete a booked slot" },
      { status: 409 }
    );
  }

  await prisma.slot.delete({ where: { id: slotId } });
  return NextResponse.json({ success: true });
}
