import { NextFunction, Request, Response } from 'express';
import { Errors } from '../domain/errors';
import { LoginBody, RegisterBody } from '../schemas/authSchemas';
import { AuthService } from '../service/authService';

export class AuthHandler {
  constructor(private readonly authService: AuthService) {}

  register = async (
    req: Request<unknown, unknown, RegisterBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.authService.register(req.body);
      res.status(201).json({
        user: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          created_at: result.user.createdAt.toISOString(),
        },
        token: result.token,
      });
    } catch (err) {
      next(err);
    }
  };

  login = async (
    req: Request<unknown, unknown, LoginBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.authService.login(req.body);
      res.status(200).json({
        user: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          created_at: result.user.createdAt.toISOString(),
        },
        token: result.token,
      });
    } catch (err) {
      next(err);
    }
  };

  me = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw Errors.unauthorized();
      }
      const user = await this.authService.getProfile(req.user.userId);
      res.status(200).json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          created_at: user.createdAt.toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  };
}
