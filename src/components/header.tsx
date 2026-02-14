"use client";

import Link from "next/link";
import { useSession, signIn, signOut } from "next-auth/react";

export function Header() {
  const { data: session } = useSession();

  return (
    <header className="bg-white border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">BP</span>
            </div>
            <span className="text-xl font-bold text-gray-900">BrainPicker</span>
          </Link>

          <nav className="flex items-center gap-6">
            <Link
              href="/dopewars"
              className="text-sm font-medium text-amber-600 hover:text-amber-800 transition-colors"
            >
              Beer Wars
            </Link>
            <Link
              href="/book"
              className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
            >
              Book a Session
            </Link>
            {session ? (
              <>
                <Link
                  href="/bookings"
                  className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                >
                  My Bookings
                </Link>
                <Link
                  href="/admin"
                  className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Dashboard
                </Link>
                <button
                  onClick={() => signOut()}
                  className="text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <button
                onClick={() => signIn()}
                className="text-sm font-medium bg-brand-600 text-white px-4 py-2 rounded-lg hover:bg-brand-700 transition-colors"
              >
                Sign In
              </button>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
