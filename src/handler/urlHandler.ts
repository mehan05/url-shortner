import { NextFunction, Request, Response } from 'express';
import { Errors } from '../domain/errors';
import { CreateUrlBody, ListUrlsQuery } from '../schemas/urlSchemas';
import { UrlService } from '../service/urlService';

export class UrlHandler {
  constructor(private readonly service: UrlService) {}

  create = async (
    req: Request<unknown, unknown, CreateUrlBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { original_url, custom_alias, expires_at } = req.body;

      const created = await this.service.createUrl({
        originalUrl: original_url,
        customAlias: custom_alias,
        expiresAt: expires_at,
        userId: req.user?.userId ?? null,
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

  list = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw Errors.unauthorized();
      }

      const query = (res.locals.query || {
        limit: 20,
        offset: 0,
      }) as ListUrlsQuery;

      const result = await this.service.listUserUrls({
        userId: req.user.userId,
        limit: query.limit,
        offset: query.offset,
        search: query.q,
      });

      res.status(200).json({
        items: result.items.map((item) => ({
          short_code: item.shortCode,
          short_url: this.service.shortUrl(item.shortCode),
          original_url: item.originalUrl,
          total_clicks: item.totalClicks,
          created_at: item.createdAt.toISOString(),
          last_accessed_at: item.lastAccessedAt
            ? item.lastAccessedAt.toISOString()
            : null,
          expires_at: item.expiresAt ? item.expiresAt.toISOString() : null,
        })),
        total: result.total,
        limit: query.limit,
        offset: query.offset,
      });
    } catch (err) {
      next(err);
    }
  };

  remove = async (
    req: Request<{ code: string }>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw Errors.unauthorized();
      }
      const { code } = req.params;
      await this.service.deleteUrl(code, req.user.userId);
      res.status(204).send();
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
        short_url: this.service.shortUrl(stats.shortCode),
        original_url: stats.originalUrl,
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
