import { getServerSession } from "next-auth";
import { authOptions, isAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AdminDashboard } from "@/components/admin-dashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email || !isAdmin(session.user.email)) {
    redirect("/");
  }

  const slots = await prisma.slot.findMany({
    include: { slotType: true, booking: true },
    orderBy: { startTime: "asc" },
  });

  const slotTypes = await prisma.slotType.findMany({
    orderBy: { createdAt: "asc" },
  });

  const bookings = await prisma.booking.findMany({
    include: { slot: { include: { slotType: true } }, user: true },
    orderBy: { createdAt: "desc" },
  });

  const stats = {
    totalBookings: bookings.filter((b) => b.status === "confirmed").length,
    totalRevenue: bookings
      .filter((b) => b.status === "confirmed")
      .reduce((sum, b) => sum + b.amountInCents, 0),
    upcomingSlots: slots.filter(
      (s) => new Date(s.startTime) > new Date() && s.available && !s.booking
    ).length,
    pendingBookings: bookings.filter((b) => b.status === "pending").length,
  };

  return (
    <AdminDashboard
      slots={JSON.parse(JSON.stringify(slots))}
      slotTypes={JSON.parse(JSON.stringify(slotTypes))}
      bookings={JSON.parse(JSON.stringify(bookings))}
      stats={stats}
    />
  );
}
