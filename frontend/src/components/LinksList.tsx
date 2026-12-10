'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiClientError, UrlItem } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { CopyButton } from './CopyButton';

const PAGE_SIZE = 15;

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

interface LinksListProps {
  refreshTrigger: number;
}

export function LinksList({ refreshTrigger }: LinksListProps) {
  const { token, user, ready } = useAuth();
  const [items, setItems] = useState<UrlItem[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteCode, setConfirmDeleteCode] = useState<string | null>(
    null
  );
  const [deletingCode, setDeletingCode] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setOffset(0);
      setDebouncedQuery(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchLinks = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.listUrls(
        { limit: PAGE_SIZE, offset, q: debouncedQuery || undefined },
        token
      );
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to load your links.'
      );
    } finally {
      setLoading(false);
    }
  }, [token, offset, debouncedQuery]);

  useEffect(() => {
    if (ready && token) {
      fetchLinks();
    }
  }, [ready, token, refreshTrigger, fetchLinks]);

  async function handleDelete(code: string) {
    if (!token) return;
    setDeletingCode(code);
    try {
      await api.deleteUrl(code, token);
      setConfirmDeleteCode(null);
      await fetchLinks();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not delete short link.'
      );
    } finally {
      setDeletingCode(null);
    }
  }

  if (!ready) {
    return null;
  }

  if (!user || !token) {
    return (
      <section className="rounded-lg border border-zinc-200 bg-white px-5 py-6 text-sm text-zinc-600">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-medium text-zinc-950">
              Save and manage your links
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Sign in or create an account to keep a history of shortened URLs,
              track click counts, and delete links anytime.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/login"
              className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
            >
              Create account
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <section className="space-y-3">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-baseline gap-2">
          <h2 className="text-sm font-semibold text-zinc-950">Your links</h2>
          <span className="text-xs tabular-nums text-zinc-500">
            {total} {total === 1 ? 'link' : 'links'}
          </span>
        </div>

        <input
          type="search"
          placeholder="Filter by alias or URL..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="h-8 w-full rounded-md border border-zinc-200 bg-white px-3 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none sm:w-64"
        />
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        {loading && items.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-zinc-500">
            Loading links...
          </div>
        ) : items.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-zinc-500">
            {debouncedQuery
              ? 'No links match your search.'
              : 'You have not created any links yet. Shorten one above.'}
          </div>
        ) : (
          <ul className="divide-y divide-zinc-200">
            {items.map((item) => {
              const isExpired =
                item.expires_at !== null &&
                new Date(item.expires_at).getTime() <= Date.now();
              const isConfirming = confirmDeleteCode === item.short_code;

              return (
                <li
                  key={item.short_code}
                  className="flex flex-col justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-zinc-50/70 sm:flex-row sm:items-center sm:px-5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={item.short_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-sm font-medium text-blue-700 hover:underline"
                      >
                        /{item.short_code}
                      </a>
                      <CopyButton text={item.short_url} />
                      {isExpired && (
                        <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                          Expired
                        </span>
                      )}
                    </div>
                    <p
                      title={item.original_url}
                      className="truncate text-xs text-zinc-500"
                    >
                      {item.original_url}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3 text-xs text-zinc-500">
                    <span className="font-mono tabular-nums text-zinc-700">
                      {item.total_clicks}{' '}
                      {item.total_clicks === 1 ? 'click' : 'clicks'}
                    </span>
                    <span className="hidden text-zinc-300 sm:inline">•</span>
                    <span className="hidden sm:inline">
                      {formatShortDate(item.created_at)}
                    </span>

                    <Link
                      href={`/stats/${encodeURIComponent(item.short_code)}`}
                      className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950"
                    >
                      Stats
                    </Link>

                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingCode === item.short_code}
                          onClick={() => handleDelete(item.short_code)}
                          className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
                        >
                          {deletingCode === item.short_code ? '...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCode(null)}
                          className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-50"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCode(item.short_code)}
                        className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between pt-1 text-xs text-zinc-500">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
              className="rounded-md border border-zinc-200 bg-white px-3 py-1 font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={offset + PAGE_SIZE >= total}
              onClick={() => setOffset(offset + PAGE_SIZE)}
              className="rounded-md border border-zinc-200 bg-white px-3 py-1 font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
