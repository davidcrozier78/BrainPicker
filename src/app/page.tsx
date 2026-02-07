import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-[calc(100vh-4rem)]">
      {/* Hero */}
      <section className="bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
          <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-gray-900 mb-6">
            Pick My Brain
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-10">
            Book a one-on-one session with me. Whether you need advice, mentoring,
            code review, or just a sounding board &mdash; grab a slot and let&apos;s talk.
          </p>
          <Link
            href="/book"
            className="inline-flex items-center px-8 py-4 bg-brand-600 text-white text-lg font-semibold rounded-xl hover:bg-brand-700 transition-colors shadow-lg shadow-brand-600/25"
          >
            Browse Available Slots
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-16">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <StepCard
              step="1"
              title="Choose a Slot"
              description="Browse available time slots and pick one that works for you. Different session types are available depending on what you need."
            />
            <StepCard
              step="2"
              title="Pay Securely"
              description="Complete your booking with a secure Stripe payment. You'll receive a confirmation email with all the details."
            />
            <StepCard
              step="3"
              title="Meet & Talk"
              description="Join the session at the scheduled time. Come prepared with your questions and let's make the most of our time together."
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-brand-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to get started?
          </h2>
          <p className="text-brand-100 text-lg mb-8">
            Check out the available slots and book your session today.
          </p>
          <Link
            href="/book"
            className="inline-flex items-center px-8 py-4 bg-white text-brand-700 text-lg font-semibold rounded-xl hover:bg-brand-50 transition-colors"
          >
            View Available Slots
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-gray-500 text-sm">
          <p>BrainPicker &mdash; Book expert time, effortlessly.</p>
        </div>
      </footer>
    </div>
  );
}

function StepCard({
  step,
  title,
  description,
}: {
  step: string;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
      <div className="w-10 h-10 bg-brand-100 text-brand-700 rounded-full flex items-center justify-center font-bold text-sm mb-4">
        {step}
      </div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}
