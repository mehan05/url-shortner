import { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../src/domain/errors';
import { UserRecord } from '../src/domain/user';
import { validateRequest } from '../src/middleware/validate';
import { UserRepository } from '../src/repository/userRepository';
import { loginSchema, registerSchema } from '../src/schemas/authSchemas';
import {
  createUrlSchema,
  listUrlsQuerySchema,
} from '../src/schemas/urlSchemas';
import { AuthService } from '../src/service/authService';

describe('AuthService', () => {
  function createMockUserRepo(): UserRepository {
    const usersById = new Map<number, UserRecord>();
    const usersByEmail = new Map<string, UserRecord>();
    let seq = 1;

    return {
      create: vi.fn(async (email, name, passwordHash) => {
        if (usersByEmail.has(email)) {
          const err = new Error('duplicate') as Error & { code: string };
          err.code = '23505';
          throw err;
        }
        const now = new Date();
        const user: UserRecord = {
          id: seq++,
          email,
          name,
          passwordHash,
          createdAt: now,
          updatedAt: now,
        };
        usersById.set(user.id, user);
        usersByEmail.set(user.email, user);
        return user;
      }),
      findByEmail: vi.fn(async (email) => usersByEmail.get(email) ?? null),
      findById: vi.fn(async (id) => usersById.get(id) ?? null),
    };
  }

  it('registers, logs in, and verifies JWT tokens', async () => {
    const repo = createMockUserRepo();
    const authService = new AuthService(repo, 'test-jwt-secret-key', '1h');

    const registered = await authService.register({
      name: 'Alice Dev',
      email: 'ALICE@Example.com',
      password: 'strongpassword123',
    });

    expect(registered.user.email).toBe('alice@example.com');
    expect(registered.user.name).toBe('Alice Dev');
    expect(registered.token).toBeTruthy();

    const payload = authService.verifyToken(registered.token);
    expect(payload).toEqual({
      userId: registered.user.id,
      email: 'alice@example.com',
    });

    const loggedIn = await authService.login({
      email: 'alice@example.com',
      password: 'strongpassword123',
    });
    expect(loggedIn.user.id).toBe(registered.user.id);
    expect(loggedIn.token).toBeTruthy();
  });

  it('rejects duplicate emails and bad credentials', async () => {
    const repo = createMockUserRepo();
    const authService = new AuthService(repo, 'test-jwt-secret-key', '1h');

    await authService.register({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'password123',
    });

    await expect(
      authService.register({
        name: 'Bob 2',
        email: 'bob@example.com',
        password: 'password123',
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'EMAIL_ALREADY_EXISTS' });

    await expect(
      authService.login({
        email: 'bob@example.com',
        password: 'wrong-password',
      })
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
  });
});

describe('Zod Request Validation', () => {
  it('validates register and login payloads', () => {
    const validReg = registerSchema.body.safeParse({
      name: '  Jane Doe ',
      email: 'JANE@EXAMPLE.COM ',
      password: 'password123',
    });
    expect(validReg.success).toBe(true);
    if (validReg.success) {
      expect(validReg.data.name).toBe('Jane Doe');
      expect(validReg.data.email).toBe('jane@example.com');
    }

    const invalidReg = registerSchema.body.safeParse({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    expect(invalidReg.success).toBe(false);

    const invalidLogin = loginSchema.body.safeParse({
      email: 'bad',
      password: '',
    });
    expect(invalidLogin.success).toBe(false);
  });

  it('validates create URL and query schemas', () => {
    const validUrl = createUrlSchema.body.safeParse({
      original_url: 'https://example.com/docs',
      custom_alias: '',
      expires_at: '',
    });
    expect(validUrl.success).toBe(true);
    if (validUrl.success) {
      expect(validUrl.data.custom_alias).toBeUndefined();
      expect(validUrl.data.expires_at).toBeNull();
    }

    const reservedAlias = createUrlSchema.body.safeParse({
      original_url: 'https://example.com',
      custom_alias: 'auth',
    });
    expect(reservedAlias.success).toBe(false);

    const validQuery = listUrlsQuerySchema.query.safeParse({
      limit: '10',
      offset: '0',
      q: '  docs  ',
    });
    expect(validQuery.success).toBe(true);
    if (validQuery.success) {
      expect(validQuery.data).toEqual({ limit: 10, offset: 0, q: 'docs' });
    }
  });

  it('forwards structured AppError from validateRequest middleware', () => {
    const middleware = validateRequest(createUrlSchema);
    const req = {
      body: { original_url: 'ftp://invalid.example.com' },
      params: {},
      query: {},
    } as unknown as Request;
    const res = { locals: {} } as unknown as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    const err = (next as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).code).toBe('VALIDATION_ERROR');
    expect((err as AppError).statusCode).toBe(400);
  });
});
