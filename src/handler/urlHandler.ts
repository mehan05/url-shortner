import { NextFunction, Request, Response } from 'express';
import { UrlService } from '../service/urlService';

interface CreateUrlRequestBody {
  original_url?: string;
  custom_alias?: string;
  expires_at?: string | null;
}

export class UrlHandler {
  constructor(private readonly service: UrlService) {}

  create = async (
    req: Request<unknown, unknown, CreateUrlRequestBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { original_url, custom_alias, expires_at } = req.body || {};

      if (!original_url || typeof original_url !== 'string') {
        res.status(400).json({
          error: {
            code: 'INVALID_REQUEST',
            message: 'Invalid JSON payload or missing required fields',
          },
        });
        return;
      }

      const created = await this.service.createUrl({
        originalUrl: original_url,
        customAlias: custom_alias,
        expiresAt: expires_at,
      });

      res.status(201).json({
        short_code: created.shortCode,
        short_url: this.service.shortUrl(created.shortCode),
        original_url: created.originalUrl,
        ...(created.expiresAt
          ? { expires_at: created.expiresAt.toISOString() }
          : {}),
        created_at: created.createdAt.toISOString(),
      });
    } catch (err) {
      next(err);
    }
  };

  redirect = async (
    req: Request<{ code: string }>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { code } = req.params;
      const target = await this.service.resolveAndTrack(code);
      res.setHeader('Cache-Control', 'no-store');
      res.redirect(302, target);
    } catch (err) {
      next(err);
    }
  };

  stats = async (
    req: Request<{ code: string }>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { code } = req.params;
      const stats = await this.service.getStats(code);

      res.status(200).json({
        short_code: stats.shortCode,
        total_clicks: stats.totalClicks,
        created_at: stats.createdAt.toISOString(),
        last_accessed_at: stats.lastAccessedAt
          ? stats.lastAccessedAt.toISOString()
          : null,
        ...(stats.expiresAt
          ? { expires_at: stats.expiresAt.toISOString() }
          : {}),
      });
    } catch (err) {
      next(err);
    }
  };
}
