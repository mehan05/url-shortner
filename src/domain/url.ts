export interface UrlRecord {
  id: number;
  shortCode: string;
  originalUrl: string;
  createdAt: Date;
  expiresAt: Date | null;
  totalClicks: number;
  lastAccessedAt: Date | null;
}

export interface UrlStats {
  shortCode: string;
  totalClicks: number;
  createdAt: Date;
  lastAccessedAt: Date | null;
  expiresAt: Date | null;
}

export interface CreateUrlInput {
  originalUrl: string;
  customAlias?: string;
  expiresAt?: string | Date | null;
}
