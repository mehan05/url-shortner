import { Errors } from '../domain/errors';
import { CreateUrlInput, UrlRecord, UrlStats } from '../domain/url';
import { UrlRepository } from '../repository/urlRepository';
import { generateRandomCode } from './shortener';
import {
  validateCustomAlias,
  validateOriginalUrl,
  validateShortCode,
} from './validation';

const DEFAULT_CODE_LENGTH = 7;
const MAX_COLLISION_RETRIES = 5;

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === '23505'
  );
}

export class UrlService {
  constructor(
    private readonly repo: UrlRepository,
    private readonly baseUrl: string
  ) {}

  shortUrl(code: string): string {
    return `${this.baseUrl}/${code}`;
  }

  async createUrl(input: CreateUrlInput): Promise<UrlRecord> {
    const originalUrl = validateOriginalUrl(input.originalUrl);

    let expiresAt: Date | null = null;
    if (input.expiresAt !== undefined && input.expiresAt !== null) {
      const parsedDate =
        input.expiresAt instanceof Date
          ? input.expiresAt
          : new Date(input.expiresAt);
      if (Number.isNaN(parsedDate.getTime())) {
        throw Errors.invalidExpiry('Invalid expiration timestamp');
      }
      if (parsedDate.getTime() <= Date.now()) {
        throw Errors.invalidExpiry();
      }
      expiresAt = parsedDate;
    }

    if (input.customAlias) {
      validateCustomAlias(input.customAlias);
      try {
        return await this.repo.create(input.customAlias, originalUrl, expiresAt);
      } catch (err) {
        if (isUniqueViolation(err)) {
          throw Errors.aliasAlreadyExists();
        }
        throw err;
      }
    }

    for (let attempt = 0; attempt < MAX_COLLISION_RETRIES; attempt++) {
      const code = generateRandomCode(DEFAULT_CODE_LENGTH);
      try {
        return await this.repo.create(code, originalUrl, expiresAt);
      } catch (err) {
        if (isUniqueViolation(err)) {
          continue;
        }
        throw err;
      }
    }

    throw new Error('Failed to generate a unique short code after retries');
  }

  async resolveAndTrack(code: string): Promise<string> {
    validateShortCode(code);

    const record = await this.repo.findByShortCode(code);
    if (!record) {
      throw Errors.urlNotFound();
    }

    if (record.expiresAt && record.expiresAt.getTime() <= Date.now()) {
      throw Errors.urlExpired();
    }

    await this.repo.incrementClicks(code);
    return record.originalUrl;
  }

  async getStats(code: string): Promise<UrlStats> {
    validateShortCode(code);

    const stats = await this.repo.getStats(code);
    if (!stats) {
      throw Errors.urlNotFound();
    }

    return stats;
  }
}
