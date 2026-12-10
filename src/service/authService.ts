import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { Errors } from '../domain/errors';
import {
  AuthPayload,
  AuthResult,
  LoginInput,
  PublicUser,
  RegisterInput,
  UserRecord,
} from '../domain/user';
import { UserRepository } from '../repository/userRepository';

const BCRYPT_ROUNDS = 10;

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === '23505'
  );
}

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
  };
}

export class AuthService {
  constructor(
    private readonly repo: UserRepository,
    private readonly jwtSecret: string,
    private readonly jwtExpiresIn: string
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.repo.findByEmail(email);
    if (existing) {
      throw Errors.emailAlreadyExists();
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    try {
      const user = await this.repo.create(
        email,
        input.name.trim(),
        passwordHash
      );
      const token = this.signToken(user);
      return { user: toPublicUser(user), token };
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw Errors.emailAlreadyExists();
      }
      throw err;
    }
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const email = input.email.trim().toLowerCase();
    const user = await this.repo.findByEmail(email);
    if (!user) {
      throw Errors.invalidCredentials();
    }

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
      throw Errors.invalidCredentials();
    }

    const token = this.signToken(user);
    return { user: toPublicUser(user), token };
  }

  async getProfile(userId: number): Promise<PublicUser> {
    const user = await this.repo.findById(userId);
    if (!user) {
      throw Errors.userNotFound();
    }
    return toPublicUser(user);
  }

  verifyToken(token: string): AuthPayload {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as jwt.JwtPayload;
      const userId = Number(decoded.sub);
      const email = typeof decoded.email === 'string' ? decoded.email : '';
      if (!userId || Number.isNaN(userId) || !email) {
        throw Errors.unauthorized('Invalid authentication token');
      }
      return { userId, email };
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        throw Errors.unauthorized('Authentication token has expired');
      }
      throw Errors.unauthorized('Invalid authentication token');
    }
  }

  private signToken(user: UserRecord): string {
    return jwt.sign(
      { email: user.email },
      this.jwtSecret,
      {
        subject: String(user.id),
        expiresIn: this.jwtExpiresIn as SignOptions['expiresIn'],
      }
    );
  }
}
