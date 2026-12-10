'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { api, ApiClientError, ShortenedUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { createUrlFormSchema } from '@/lib/schemas';
import { CopyButton } from './CopyButton';

type ExpiryPreset = 'never' | '24h' | '7d' | '30d' | 'custom';

function presetToIso(preset: ExpiryPreset, customValue: string): string {
  if (preset === 'never') return '';
  if (preset === 'custom') {
    if (!customValue) return '';
    const date = new Date(customValue);
    return Number.isNaN(date.getTime()) ? customValue : date.toISOString();
  }
  const hoursMap: Record<'24h' | '7d' | '30d', number> = {
    '24h': 24,
    '7d': 24 * 7,
    '30d': 24 * 30,
  };
  const target = new Date(Date.now() + hoursMap[preset] * 3600 * 1000);
  return target.toISOString();
}

interface ShortenerFormProps {
  onCreated?: (item: ShortenedUrl) => void;
}

export function ShortenerForm({ onCreated }: ShortenerFormProps) {
  const { token } = useAuth();
  const [originalUrl, setOriginalUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [expiryPreset, setExpiryPreset] = useState<ExpiryPreset>('never');
  const [customExpiry, setCustomExpiry] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [created, setCreated] = useState<ShortenedUrl | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError(null);

    const expiresAtIso = presetToIso(expiryPreset, customExpiry);

    const parsed = createUrlFormSchema.safeParse({
      original_url: originalUrl,
      custom_alias: customAlias,
      expires_at: expiresAtIso,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'general');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const result = await api.createUrl(
        {
          original_url: parsed.data.original_url,
          custom_alias: parsed.data.custom_alias || undefined,
          expires_at: parsed.data.expires_at || null,
        },
        token
      );
      setCreated(result);
      setOriginalUrl('');
      setCustomAlias('');
      setExpiryPreset('never');
      setCustomExpiry('');
      onCreated?.(result);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.details && err.details.length > 0) {
          const nextErrors: Record<string, string> = {};
          for (const d of err.details) {
            nextErrors[d.field] = d.message;
          }
          setFieldErrors(nextErrors);
        } else if (
          err.code === 'ALIAS_ALREADY_EXISTS' ||
          err.code === 'RESERVED_ALIAS' ||
          err.code === 'INVALID_ALIAS'
        ) {
          setFieldErrors({ custom_alias: err.message });
        } else if (err.code === 'INVALID_URL') {
          setFieldErrors({ original_url: err.message });
        } else if (err.code === 'INVALID_EXPIRY') {
          setFieldErrors({ expires_at: err.message });
        } else {
          setGeneralError(err.message);
        }
      } else {
        setGeneralError('Unable to reach the server. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 sm:p-6">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="original-url"
            className="mb-1.5 block text-xs font-medium text-zinc-700"
          >
            Destination URL
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="original-url"
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://example.com/articles/getting-started"
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              className="h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-md bg-zinc-900 px-5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Shortening...' : 'Shorten'}
            </button>
          </div>
          {fieldErrors.original_url && (
            <p className="mt-1.5 text-xs text-red-700">
              {fieldErrors.original_url}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-zinc-100 pt-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="custom-alias"
              className="mb-1.5 block text-xs font-medium text-zinc-700"
            >
              Custom alias <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <input
              id="custom-alias"
              type="text"
              autoComplete="off"
              placeholder="launch-notes"
              value={customAlias}
              onChange={(e) => setCustomAlias(e.target.value)}
              className="h-9 w-full rounded-md border border-zinc-300 bg-white px-3 font-mono text-xs text-zinc-950 placeholder:font-sans placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
            {fieldErrors.custom_alias && (
              <p className="mt-1.5 text-xs text-red-700">
                {fieldErrors.custom_alias}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="expiry-preset"
              className="mb-1.5 block text-xs font-medium text-zinc-700"
            >
              Expiration <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <div className="flex gap-2">
              <select
                id="expiry-preset"
                value={expiryPreset}
                onChange={(e) => setExpiryPreset(e.target.value as ExpiryPreset)}
                className="h-9 w-full rounded-md border border-zinc-300 bg-white px-2.5 text-xs text-zinc-950 focus:border-zinc-900 focus:outline-none"
              >
                <option value="never">No expiration</option>
                <option value="24h">24 hours</option>
                <option value="7d">7 days</option>
                <option value="30d">30 days</option>
                <option value="custom">Custom date & time</option>
              </select>
              {expiryPreset === 'custom' && (
                <input
                  type="datetime-local"
                  value={customExpiry}
                  onChange={(e) => setCustomExpiry(e.target.value)}
                  className="h-9 w-full rounded-md border border-zinc-300 bg-white px-2.5 text-xs text-zinc-950 focus:border-zinc-900 focus:outline-none"
                />
              )}
            </div>
            {fieldErrors.expires_at && (
              <p className="mt-1.5 text-xs text-red-700">
                {fieldErrors.expires_at}
              </p>
            )}
          </div>
        </div>

        {generalError && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {generalError}
          </div>
        )}
      </form>

      {created && (
        <div className="mt-4 flex flex-col justify-between gap-3 rounded-md border border-zinc-200 bg-zinc-50 px-4 py-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Short link ready
            </p>
            <a
              href={created.short_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 block truncate font-mono text-sm font-medium text-blue-700 hover:underline"
            >
              {created.short_url}
            </a>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <CopyButton text={created.short_url} />
            <Link
              href={`/stats/${encodeURIComponent(created.short_code)}`}
              className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950"
            >
              Stats
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
