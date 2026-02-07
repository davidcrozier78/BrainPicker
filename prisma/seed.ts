import { PrismaClient } from "@prisma/client";
import { addDays, setHours, setMinutes } from "date-fns";

const prisma = new PrismaClient();

async function main() {
  // Create session types
  const quickChat = await prisma.slotType.create({
    data: {
      title: "Quick Chat",
      description:
        "A focused 30-minute session. Perfect for a specific question, quick code review, or getting unblocked on a problem.",
      durationMin: 30,
      priceInCents: 4900,
      currency: "GBP",
    },
  });

  const deepDive = await prisma.slotType.create({
    data: {
      title: "Deep Dive",
      description:
        "A thorough 60-minute session. Ideal for architecture discussions, detailed mentoring, or exploring complex topics.",
      durationMin: 60,
      priceInCents: 8900,
      currency: "GBP",
    },
  });

  const strategy = await prisma.slotType.create({
    data: {
      title: "Strategy Session",
      description:
        "A comprehensive 90-minute session for technical strategy, project planning, or in-depth consulting.",
      durationMin: 90,
      priceInCents: 12900,
      currency: "GBP",
    },
  });

  // Create available slots for the next 14 days
  const slotTypes = [quickChat, deepDive, strategy];
  const now = new Date();

  for (let dayOffset = 1; dayOffset <= 14; dayOffset++) {
    const day = addDays(now, dayOffset);
    const dayOfWeek = day.getDay();

    // Skip weekends
    if (dayOfWeek === 0 || dayOfWeek === 6) continue;

    // Morning slots
    const morningTimes = [
      { hour: 9, minute: 0 },
      { hour: 10, minute: 0 },
      { hour: 11, minute: 0 },
    ];

    // Afternoon slots
    const afternoonTimes = [
      { hour: 14, minute: 0 },
      { hour: 15, minute: 0 },
      { hour: 16, minute: 0 },
    ];

    const allTimes = [...morningTimes, ...afternoonTimes];

    for (let i = 0; i < allTimes.length; i++) {
      const { hour, minute } = allTimes[i];
      // Rotate through slot types
      const slotType = slotTypes[i % slotTypes.length];
      const startTime = setMinutes(setHours(day, hour), minute);
      const endTime = new Date(
        startTime.getTime() + slotType.durationMin * 60 * 1000
      );

      await prisma.slot.create({
        data: {
          slotTypeId: slotType.id,
          startTime,
          endTime,
        },
      });
    }
  }

  console.log("Seed data created successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
