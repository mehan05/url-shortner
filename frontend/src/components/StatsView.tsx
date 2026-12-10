'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, ApiClientError, UrlStatsResponse } from '@/lib/api';
import { shortCodeLookupSchema } from '@/lib/schemas';
import { CopyButton } from './CopyButton';

function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface StatsViewProps {
  initialCode?: string;
}

export function StatsView({ initialCode = '' }: StatsViewProps) {
  const router = useRouter();
  const [codeInput, setCodeInput] = useState(initialCode);
  const [stats, setStats] = useState<UrlStatsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async (targetCode: string) => {
    const parsed = shortCodeLookupSchema.safeParse(targetCode);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Invalid short code');
      setStats(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await api.getUrlStats(parsed.data);
      setStats(data);
    } catch (err) {
      setStats(null);
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to fetch stats.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      loadStats(initialCode);
    }
  }, [initialCode, loadStats]);

  function handleLookup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = codeInput.trim().replace(/^\/+/, '');
    const parsed = shortCodeLookupSchema.safeParse(cleaned);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Invalid short code');
      return;
    }
    if (parsed.data !== initialCode) {
      router.push(`/stats/${encodeURIComponent(parsed.data)}`);
    } else {
      loadStats(parsed.data);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
            Link statistics
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Inspect total clicks and access timestamps for any short code.
          </p>
        </div>
        <Link
          href="/"
          className="text-xs font-medium text-zinc-600 hover:text-zinc-950"
        >
          ← Back to links
        </Link>
      </div>

      <form
        onSubmit={handleLookup}
        noValidate
        className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-4 sm:flex-row"
      >
        <input
          type="text"
          placeholder="Enter short code or alias (e.g. launch-notes)"
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          className="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 font-mono text-xs text-zinc-950 placeholder:font-sans placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="h-9 shrink-0 rounded-md bg-zinc-900 px-4 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-60"
        >
          {loading ? 'Loading...' : 'Look up'}
        </button>
      </form>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {stats && (
        <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 border-b border-zinc-100 pb-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <a
                href={stats.short_url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-base font-semibold text-blue-700 hover:underline"
              >
                {stats.short_url}
              </a>
              <p
                title={stats.original_url}
                className="mt-1 truncate text-xs text-zinc-500"
              >
                {stats.original_url}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <CopyButton text={stats.short_url} />
              <button
                type="button"
                onClick={() => loadStats(stats.short_code)}
                disabled={loading}
                className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
              >
                Refresh
              </button>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-md border border-zinc-200 bg-zinc-50/70 p-3.5">
              <dt className="text-xs text-zinc-500">Total clicks</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-zinc-950">
                {stats.total_clicks}
              </dd>
            </div>
            <div className="rounded-md border border-zinc-200 bg-zinc-50/70 p-3.5">
              <dt className="text-xs text-zinc-500">Last accessed</dt>
              <dd className="mt-1 text-sm font-medium text-zinc-950">
                {formatTimestamp(stats.last_accessed_at)}
              </dd>
            </div>
            <div className="rounded-md border border-zinc-200 bg-zinc-50/70 p-3.5">
              <dt className="text-xs text-zinc-500">Created</dt>
              <dd className="mt-1 text-sm font-medium text-zinc-950">
                {formatTimestamp(stats.created_at)}
              </dd>
            </div>
          </dl>

          {stats.expires_at && (
            <p className="text-xs text-zinc-500">
              Expires:{' '}
              <span className="font-medium text-zinc-700">
                {formatTimestamp(stats.expires_at)}
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
