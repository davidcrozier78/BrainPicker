"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";

interface SlotType {
  id: string;
  title: string;
  description: string;
  durationMin: number;
  priceInCents: number;
  currency: string;
  active: boolean;
}

interface Slot {
  id: string;
  startTime: string;
  endTime: string;
  available: boolean;
  slotType: SlotType;
  booking: Booking | null;
}

interface Booking {
  id: string;
  name: string;
  email: string;
  notes: string | null;
  status: string;
  amountInCents: number;
  currency: string;
  createdAt: string;
  slot: { startTime: string; endTime: string; slotType: SlotType };
  user: { name: string | null; email: string };
}

interface Stats {
  totalBookings: number;
  totalRevenue: number;
  upcomingSlots: number;
  pendingBookings: number;
}

export function AdminDashboard({
  slots,
  slotTypes,
  bookings,
  stats,
}: {
  slots: Slot[];
  slotTypes: SlotType[];
  bookings: Booking[];
  stats: Stats;
}) {
  const [activeTab, setActiveTab] = useState<"overview" | "slots" | "bookings" | "settings">("overview");

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>

      {/* Tabs */}
      <div className="flex gap-1 mb-8 bg-gray-100 rounded-lg p-1 w-fit">
        {(["overview", "slots", "bookings", "settings"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
              activeTab === tab
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === "overview" && <OverviewTab stats={stats} bookings={bookings} />}
      {activeTab === "slots" && <SlotsTab slots={slots} slotTypes={slotTypes} />}
      {activeTab === "bookings" && <BookingsTab bookings={bookings} />}
      {activeTab === "settings" && <SettingsTab slotTypes={slotTypes} />}
    </div>
  );
}

function OverviewTab({ stats, bookings }: { stats: Stats; bookings: Booking[] }) {
  const revenue = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(stats.totalRevenue / 100);

  return (
    <div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Confirmed Bookings" value={stats.totalBookings.toString()} />
        <StatCard label="Total Revenue" value={revenue} />
        <StatCard label="Available Slots" value={stats.upcomingSlots.toString()} />
        <StatCard label="Pending" value={stats.pendingBookings.toString()} />
      </div>

      <h2 className="text-xl font-semibold mb-4">Recent Bookings</h2>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {bookings.length === 0 ? (
          <p className="p-6 text-gray-500 text-center">No bookings yet</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Session</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {bookings.slice(0, 10).map((booking) => (
                <tr key={booking.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{booking.name}</p>
                    <p className="text-gray-500 text-xs">{booking.email}</p>
                  </td>
                  <td className="px-4 py-3">{booking.slot.slotType.title}</td>
                  <td className="px-4 py-3">
                    {format(new Date(booking.slot.startTime), "d MMM yyyy, h:mm a")}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        booking.status === "confirmed"
                          ? "bg-green-100 text-green-700"
                          : booking.status === "pending"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {booking.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    {new Intl.NumberFormat("en-GB", {
                      style: "currency",
                      currency: booking.currency,
                    }).format(booking.amountInCents / 100)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function SlotsTab({ slots, slotTypes }: { slots: Slot[]; slotTypes: SlotType[] }) {
  const router = useRouter();
  const [slotTypeId, setSlotTypeId] = useState(slotTypes[0]?.id || "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [loading, setLoading] = useState(false);

  async function createSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!slotTypeId || !date || !time) return;
    setLoading(true);

    const selectedType = slotTypes.find((t) => t.id === slotTypeId);
    if (!selectedType) return;

    const startTime = new Date(`${date}T${time}:00`);
    const endTime = new Date(startTime.getTime() + selectedType.durationMin * 60 * 1000);

    await fetch("/api/admin/slots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slotTypeId,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
      }),
    });

    setLoading(false);
    router.refresh();
  }

  async function deleteSlot(slotId: string) {
    await fetch(`/api/admin/slots?slotId=${slotId}`, { method: "DELETE" });
    router.refresh();
  }

  const futureSlots = slots.filter((s) => new Date(s.startTime) > new Date());

  return (
    <div>
      {/* Create slot form */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
        <h2 className="text-lg font-semibold mb-4">Add New Slot</h2>
        {slotTypes.length === 0 ? (
          <p className="text-gray-500">Create a session type first in Settings.</p>
        ) : (
          <form onSubmit={createSlot} className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Session Type
              </label>
              <select
                value={slotTypeId}
                onChange={(e) => setSlotTypeId(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg"
              >
                {slotTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Time</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
                className="px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 disabled:opacity-50"
            >
              {loading ? "Adding..." : "Add Slot"}
            </button>
          </form>
        )}
      </div>

      {/* Slots list */}
      <h2 className="text-lg font-semibold mb-4">Upcoming Slots</h2>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {futureSlots.length === 0 ? (
          <p className="p-6 text-gray-500 text-center">No upcoming slots</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Type</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Date & Time</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {futureSlots.map((slot) => (
                <tr key={slot.id}>
                  <td className="px-4 py-3 font-medium">{slot.slotType.title}</td>
                  <td className="px-4 py-3">
                    {format(new Date(slot.startTime), "d MMM yyyy, h:mm a")}
                  </td>
                  <td className="px-4 py-3">
                    {slot.booking ? (
                      <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full">
                        Booked
                      </span>
                    ) : (
                      <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
                        Available
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {!slot.booking && (
                      <button
                        onClick={() => deleteSlot(slot.id)}
                        className="text-red-600 hover:text-red-700 text-xs font-medium"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function BookingsTab({ bookings }: { bookings: Booking[] }) {
  return (
    <div>
      <h2 className="text-lg font-semibold mb-4">All Bookings</h2>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {bookings.length === 0 ? (
          <p className="p-6 text-gray-500 text-center">No bookings yet</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Email</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Session</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td className="px-4 py-3 font-medium">{booking.name}</td>
                  <td className="px-4 py-3 text-gray-600">{booking.email}</td>
                  <td className="px-4 py-3">{booking.slot.slotType.title}</td>
                  <td className="px-4 py-3">
                    {format(new Date(booking.slot.startTime), "d MMM yyyy, h:mm a")}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        booking.status === "confirmed"
                          ? "bg-green-100 text-green-700"
                          : booking.status === "pending"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {booking.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    {new Intl.NumberFormat("en-GB", {
                      style: "currency",
                      currency: booking.currency,
                    }).format(booking.amountInCents / 100)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function SettingsTab({ slotTypes }: { slotTypes: SlotType[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState(30);
  const [price, setPrice] = useState("");
  const [loading, setLoading] = useState(false);

  async function createSlotType(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    await fetch("/api/admin/slots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        durationMin: duration,
        priceInCents: Math.round(parseFloat(price) * 100),
        currency: "GBP",
      }),
    });

    setTitle("");
    setDescription("");
    setDuration(30);
    setPrice("");
    setLoading(false);
    router.refresh();
  }

  return (
    <div>
      {/* Create slot type form */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
        <h2 className="text-lg font-semibold mb-4">Create Session Type</h2>
        <form onSubmit={createSlotType} className="space-y-4 max-w-lg">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              placeholder="e.g. Quick Chat"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none"
              rows={2}
              placeholder="What's included in this session?"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duration (minutes)
              </label>
              <input
                type="number"
                required
                min={15}
                step={15}
                value={duration}
                onChange={(e) => setDuration(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Price (GBP)
              </label>
              <input
                type="number"
                required
                min={0}
                step={0.01}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="49.99"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create Session Type"}
          </button>
        </form>
      </div>

      {/* Existing slot types */}
      <h2 className="text-lg font-semibold mb-4">Existing Session Types</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        {slotTypes.map((type) => (
          <div key={type.id} className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-semibold text-lg">{type.title}</h3>
            <p className="text-gray-500 text-sm mt-1">{type.description}</p>
            <div className="flex items-center gap-3 mt-3">
              <span className="text-brand-600 font-bold">
                {new Intl.NumberFormat("en-GB", {
                  style: "currency",
                  currency: type.currency,
                }).format(type.priceInCents / 100)}
              </span>
              <span className="text-gray-400 text-sm">{type.durationMin} min</span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${
                  type.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                }`}
              >
                {type.active ? "Active" : "Inactive"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
