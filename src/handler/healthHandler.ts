import { Request, Response } from 'express';
import { checkDbHealth } from '../db/pool';

export class HealthHandler {
  healthz(_req: Request, res: Response): void {
    res.status(200).json({ status: 'ok' });
  }

  async readyz(_req: Request, res: Response): Promise<void> {
    try {
      await checkDbHealth();
      res.status(200).json({ status: 'ready', postgres: 'ok' });
    } catch {
      res.status(503).json({ status: 'unavailable', postgres: 'error' });
    }
  }
}
