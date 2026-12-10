import { UserRecord } from './user';

export interface UrlRecord {
  id: number;
  shortCode: string;
  originalUrl: string;
  userId: number | null;
  user?: UserRecord | null;
  createdAt: Date;
  expiresAt: Date | null;
  totalClicks: number;
  lastAccessedAt: Date | null;
}

export interface UrlStats {
  shortCode: string;
  originalUrl: string;
  totalClicks: number;
  createdAt: Date;
  lastAccessedAt: Date | null;
  expiresAt: Date | null;
}

export interface CreateUrlInput {
  originalUrl: string;
  customAlias?: string;
  expiresAt?: string | Date | null;
  userId?: number | null;
}

export interface ListUrlsOptions {
  userId: number;
  limit: number;
  offset: number;
  search?: string;
}

export interface ListUrlsResult {
  items: UrlRecord[];
  total: number;
}
