import { DataSource } from 'typeorm';
import { UserRecord } from '../domain/user';

export interface UserRepository {
  create(email: string, name: string, passwordHash: string): Promise<UserRecord>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: number): Promise<UserRecord | null>;
}

interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

function mapRow(row: UserRow): UserRecord {
  return {
    id: Number(row.id),
    email: row.email,
    name: row.name,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class PostgresUserRepository implements UserRepository {
  constructor(private readonly dataSource: DataSource) {}

  async create(
    email: string,
    name: string,
    passwordHash: string
  ): Promise<UserRecord> {
    const query = `
      INSERT INTO users (email, name, password_hash)
      VALUES ($1, $2, $3)
      RETURNING id, email, name, password_hash, created_at, updated_at
    `;
    const rows = (await this.dataSource.query(query, [
      email,
      name,
      passwordHash,
    ])) as UserRow[];
    return mapRow(rows[0]);
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const query = `
      SELECT id, email, name, password_hash, created_at, updated_at
      FROM users
      WHERE email = $1
    `;
    const rows = (await this.dataSource.query(query, [email])) as UserRow[];
    if (rows.length === 0) {
      return null;
    }
    return mapRow(rows[0]);
  }

  async findById(id: number): Promise<UserRecord | null> {
    const query = `
      SELECT id, email, name, password_hash, created_at, updated_at
      FROM users
      WHERE id = $1
    `;
    const rows = (await this.dataSource.query(query, [id])) as UserRow[];
    if (rows.length === 0) {
      return null;
    }
    return mapRow(rows[0]);
  }
}
