import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../src/domain/errors';
import { UrlRecord, UrlStats } from '../src/domain/url';
import { UrlRepository } from '../src/repository/urlRepository';
import {
  decodeBase62,
  encodeBase62,
  generateRandomCode,
} from '../src/service/shortener';
import { UrlService } from '../src/service/urlService';
import {
  validateCustomAlias,
  validateOriginalUrl,
} from '../src/service/validation';

describe('Base62 Shortener', () => {
  it('encodes and decodes numbers symmetrically', () => {
    for (const num of [0n, 1n, 61n, 62n, 123456n, 999999999n]) {
      const encoded = encodeBase62(num);
      expect(decodeBase62(encoded)).toBe(num);
    }
  });

  it('generates random codes of requested length', () => {
    const code = generateRandomCode(7);
    expect(code).toHaveLength(7);
    expect(/^[0-9a-zA-Z]+$/.test(code)).toBe(true);
  });
});

describe('Validation', () => {
  it('accepts valid http and https URLs', () => {
    expect(validateOriginalUrl('https://example.com/path?q=1')).toBe(
      'https://example.com/path?q=1'
    );
    expect(validateOriginalUrl('http://localhost:3000')).toBe(
      'http://localhost:3000'
    );
  });

  it('rejects invalid URLs', () => {
    expect(() => validateOriginalUrl('ftp://example.com')).toThrow(AppError);
    expect(() => validateOriginalUrl('not a url')).toThrow(AppError);
    expect(() => validateOriginalUrl('')).toThrow(AppError);
  });

  it('rejects reserved aliases', () => {
    expect(() => validateCustomAlias('healthz')).toThrow(AppError);
    expect(() => validateCustomAlias('api')).toThrow(AppError);
  });
});

describe('UrlService', () => {
  function createMockRepo(): UrlRepository {
    const store = new Map<string, UrlRecord>();
    let idSeq = 1;

    return {
      create: vi.fn(
        async (shortCode, originalUrl, expiresAt, userId = null) => {
          if (store.has(shortCode)) {
            const err = new Error('duplicate key') as Error & { code: string };
            err.code = '23505';
            throw err;
          }
          const record: UrlRecord = {
            id: idSeq++,
            shortCode,
            originalUrl,
            userId,
            createdAt: new Date(),
            expiresAt,
            totalClicks: 0,
            lastAccessedAt: null,
          };
          store.set(shortCode, record);
          return record;
        }
      ),
      findByShortCode: vi.fn(async (shortCode) => {
        return store.get(shortCode) || null;
      }),
      incrementClicks: vi.fn(async (shortCode) => {
        const rec = store.get(shortCode);
        if (rec) {
          rec.totalClicks += 1;
          rec.lastAccessedAt = new Date();
        }
      }),
      getStats: vi.fn(async (shortCode): Promise<UrlStats | null> => {
        const rec = store.get(shortCode);
        if (!rec) return null;
        return {
          shortCode: rec.shortCode,
          originalUrl: rec.originalUrl,
          totalClicks: rec.totalClicks,
          createdAt: rec.createdAt,
          lastAccessedAt: rec.lastAccessedAt,
          expiresAt: rec.expiresAt,
        };
      }),
      listByUser: vi.fn(async (options) => {
        const all = Array.from(store.values()).filter(
          (item) =>
            item.userId === options.userId &&
            (!options.search ||
              item.shortCode.includes(options.search) ||
              item.originalUrl.includes(options.search))
        );
        return {
          items: all.slice(options.offset, options.offset + options.limit),
          total: all.length,
        };
      }),
      deleteByShortCode: vi.fn(async (shortCode) => {
        return store.delete(shortCode);
      }),
    };
  }

  it('creates a short URL and resolves it with click tracking', async () => {
    const repo = createMockRepo();
    const service = new UrlService(repo, 'http://localhost:8080');

    const created = await service.createUrl({
      originalUrl: 'https://example.com',
      customAlias: 'my-link',
      userId: 42,
    });

    expect(created.shortCode).toBe('my-link');
    expect(created.userId).toBe(42);
    expect(service.shortUrl(created.shortCode)).toBe(
      'http://localhost:8080/my-link'
    );

    const target = await service.resolveAndTrack('my-link');
    expect(target).toBe('https://example.com');

    const stats = await service.getStats('my-link');
    expect(stats.totalClicks).toBe(1);
    expect(stats.lastAccessedAt).not.toBeNull();
  });

  it('throws 409 when custom alias already exists', async () => {
    const repo = createMockRepo();
    const service = new UrlService(repo, 'http://localhost:8080');

    await service.createUrl({
      originalUrl: 'https://example.com',
      customAlias: 'dup-alias',
    });

    await expect(
      service.createUrl({
        originalUrl: 'https://example.org',
        customAlias: 'dup-alias',
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'ALIAS_ALREADY_EXISTS' });
  });

  it('enforces ownership when deleting a short URL', async () => {
    const repo = createMockRepo();
    const service = new UrlService(repo, 'http://localhost:8080');

    await service.createUrl({
      originalUrl: 'https://example.com',
      customAlias: 'owned-link',
      userId: 1,
    });

    await expect(service.deleteUrl('owned-link', 2)).rejects.toMatchObject({
      statusCode: 403,
      code: 'FORBIDDEN',
    });

    await service.deleteUrl('owned-link', 1);
    await expect(service.getStats('owned-link')).rejects.toMatchObject({
      statusCode: 404,
      code: 'URL_NOT_FOUND',
    });
  });
});
