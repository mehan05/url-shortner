'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';

export function Navbar() {
  const pathname = usePathname();
  const { user, ready, logout } = useAuth();

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-950"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="h-4 w-4 text-zinc-900"
            >
              <path
                d="M8.5 11.5L11.5 8.5M7 13H5.5C3.84315 13 2.5 11.6569 2.5 10C2.5 8.34315 3.84315 7 5.5 7H7M13 7H14.5C16.1569 7 17.5 8.34315 17.5 10C17.5 11.6569 16.1569 13 14.5 13H13"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
            <span>Shorty</span>
          </Link>

          <nav className="flex items-center gap-4 text-sm">
            <Link
              href="/"
              className={
                pathname === '/'
                  ? 'font-medium text-zinc-950'
                  : 'text-zinc-500 transition-colors hover:text-zinc-900'
              }
            >
              Links
            </Link>
            <Link
              href="/stats"
              className={
                pathname.startsWith('/stats')
                  ? 'font-medium text-zinc-950'
                  : 'text-zinc-500 transition-colors hover:text-zinc-900'
              }
            >
              Stats
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3 text-sm">
          {!ready ? (
            <div className="h-8 w-28" aria-hidden="true" />
          ) : user ? (
            <>
              <span className="hidden text-xs text-zinc-600 sm:inline">
                {user.name}
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-2 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:text-zinc-950"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
              >
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
