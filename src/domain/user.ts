export interface UserRecord {
  id: number;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PublicUser {
  id: number;
  email: string;
  name: string;
  createdAt: Date;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthPayload {
  userId: number;
  email: string;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}
