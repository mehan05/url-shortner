import { Errors } from '../domain/errors';

export const MAX_URL_LENGTH = 2048;
export const MIN_ALIAS_LENGTH = 3;
export const MAX_ALIAS_LENGTH = 32;

export const SHORT_CODE_PATTERN = /^[a-zA-Z0-9_-]{3,32}$/;

export const RESERVED_ALIASES = new Set([
  'api',
  'auth',
  'healthz',
  'readyz',
  'metrics',
  'admin',
  'static',
  'robots.txt',
  'favicon.ico',
  'v1',
  'urls',
]);

export function validateOriginalUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) {
    throw Errors.invalidUrl(
      `URL must be between 1 and ${MAX_URL_LENGTH} characters`
    );
  }
  if (/[\r\n\t\s]/.test(trimmed)) {
    throw Errors.invalidUrl('URL must not contain whitespace');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw Errors.invalidUrl('Malformed URL');
  }

  const scheme = parsed.protocol.toLowerCase();
  if (scheme !== 'http:' && scheme !== 'https:') {
    throw Errors.invalidUrl('Only http and https schemes are allowed');
  }
  if (!parsed.host) {
    throw Errors.invalidUrl('Host is required');
  }

  return trimmed;
}

export function validateCustomAlias(alias: string): void {
  if (alias.length < MIN_ALIAS_LENGTH || alias.length > MAX_ALIAS_LENGTH) {
    throw Errors.invalidAlias(
      `Custom alias must be ${MIN_ALIAS_LENGTH} to ${MAX_ALIAS_LENGTH} characters`
    );
  }
  if (RESERVED_ALIASES.has(alias.toLowerCase())) {
    throw Errors.reservedAlias(`The requested custom alias "${alias}" is reserved`);
  }
  if (!SHORT_CODE_PATTERN.test(alias)) {
    throw Errors.invalidAlias(
      "Custom alias must only contain letters, digits, '-' or '_'"
    );
  }
}

export function validateShortCode(code: string): void {
  if (!SHORT_CODE_PATTERN.test(code)) {
    throw Errors.invalidShortCode('Invalid short code characters or length');
  }
}
