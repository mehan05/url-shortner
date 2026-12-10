import { DataSource } from 'typeorm';
import {
  ListUrlsOptions,
  ListUrlsResult,
  UrlRecord,
  UrlStats,
} from '../domain/url';

export interface UrlRepository {
  create(
    shortCode: string,
    originalUrl: string,
    expiresAt: Date | null,
    userId?: number | null
  ): Promise<UrlRecord>;
  findByShortCode(shortCode: string): Promise<UrlRecord | null>;
  incrementClicks(shortCode: string): Promise<void>;
  getStats(shortCode: string): Promise<UrlStats | null>;
  listByUser(options: ListUrlsOptions): Promise<ListUrlsResult>;
  deleteByShortCode(shortCode: string): Promise<boolean>;
}

interface UrlRow {
  id: string;
  short_code: string;
  original_url: string;
  user_id: string | null;
  created_at: Date;
  expires_at: Date | null;
  total_clicks: string;
  last_accessed_at: Date | null;
}

function mapRow(row: UrlRow): UrlRecord {
  return {
    id: Number(row.id),
    shortCode: row.short_code,
    originalUrl: row.original_url,
    userId: row.user_id !== null ? Number(row.user_id) : null,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    totalClicks: Number(row.total_clicks),
    lastAccessedAt: row.last_accessed_at,
  };
}

export class PostgresUrlRepository implements UrlRepository {
  constructor(private readonly dataSource: DataSource) {}

  async create(
    shortCode: string,
    originalUrl: string,
    expiresAt: Date | null,
    userId: number | null = null
  ): Promise<UrlRecord> {
    const query = `
      INSERT INTO urls (short_code, original_url, expires_at, user_id)
      VALUES ($1, $2, $3, $4)
      RETURNING id, short_code, original_url, user_id, created_at, expires_at, total_clicks, last_accessed_at
    `;
    const rows = (await this.dataSource.query(query, [
      shortCode,
      originalUrl,
      expiresAt,
      userId,
    ])) as UrlRow[];
    return mapRow(rows[0]);
  }

  async findByShortCode(shortCode: string): Promise<UrlRecord | null> {
    const query = `
      SELECT id, short_code, original_url, user_id, created_at, expires_at, total_clicks, last_accessed_at
      FROM urls
      WHERE short_code = $1
    `;
    const rows = (await this.dataSource.query(query, [shortCode])) as UrlRow[];
    if (rows.length === 0) {
      return null;
    }
    return mapRow(rows[0]);
  }

  async incrementClicks(shortCode: string): Promise<void> {
    const query = `
      UPDATE urls
      SET total_clicks = total_clicks + 1,
          last_accessed_at = NOW()
      WHERE short_code = $1
    `;
    await this.dataSource.query(query, [shortCode]);
  }

  async getStats(shortCode: string): Promise<UrlStats | null> {
    const query = `
      SELECT short_code, original_url, total_clicks, created_at, last_accessed_at, expires_at
      FROM urls
      WHERE short_code = $1
    `;
    const rows = (await this.dataSource.query(query, [shortCode])) as {
      short_code: string;
      original_url: string;
      total_clicks: string;
      created_at: Date;
      last_accessed_at: Date | null;
      expires_at: Date | null;
    }[];

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0];
    return {
      shortCode: row.short_code,
      originalUrl: row.original_url,
      totalClicks: Number(row.total_clicks),
      createdAt: row.created_at,
      lastAccessedAt: row.last_accessed_at,
      expiresAt: row.expires_at,
    };
  }

  async listByUser(options: ListUrlsOptions): Promise<ListUrlsResult> {
    const params: unknown[] = [options.userId];
    let whereClause = 'WHERE user_id = $1';

    if (options.search) {
      params.push(`%${options.search}%`);
      whereClause += ` AND (short_code ILIKE $${params.length} OR original_url ILIKE $${params.length})`;
    }

    const countQuery = `
      SELECT COUNT(*)::text AS total
      FROM urls
      ${whereClause}
    `;
    const countRows = (await this.dataSource.query(countQuery, params)) as {
      total: string;
    }[];
    const total = Number(countRows[0]?.total ?? 0);

    const listParams = [...params, options.limit, options.offset];
    const listQuery = `
      SELECT id, short_code, original_url, user_id, created_at, expires_at, total_clicks, last_accessed_at
      FROM urls
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${listParams.length - 1}
      OFFSET $${listParams.length}
    `;
    const rows = (await this.dataSource.query(
      listQuery,
      listParams
    )) as UrlRow[];

    return {
      items: rows.map(mapRow),
      total,
    };
  }

  async deleteByShortCode(shortCode: string): Promise<boolean> {
    const query = `
      DELETE FROM urls
      WHERE short_code = $1
      RETURNING id
    `;
    const rows = (await this.dataSource.query(query, [shortCode])) as {
      id: string;
    }[];
    return rows.length > 0;
  }
}
