import { EntitySchema } from 'typeorm';
import { UrlRecord } from '../../domain/url';

export const UrlEntity = new EntitySchema<UrlRecord>({
  name: 'urls',
  tableName: 'urls',
  columns: {
    id: {
      type: 'bigint',
      primary: true,
      generated: 'increment',
    },
    shortCode: {
      name: 'short_code',
      type: 'varchar',
      length: 32,
      nullable: false,
    },
    originalUrl: {
      name: 'original_url',
      type: 'text',
      nullable: false,
    },
    userId: {
      name: 'user_id',
      type: 'bigint',
      nullable: true,
    },
    createdAt: {
      name: 'created_at',
      type: 'timestamptz',
      nullable: false,
      default: () => 'NOW()',
    },
    expiresAt: {
      name: 'expires_at',
      type: 'timestamptz',
      nullable: true,
    },
    totalClicks: {
      name: 'total_clicks',
      type: 'bigint',
      nullable: false,
      default: 0,
    },
    lastAccessedAt: {
      name: 'last_accessed_at',
      type: 'timestamptz',
      nullable: true,
    },
  },
  relations: {
    user: {
      type: 'many-to-one',
      target: 'users',
      joinColumn: {
        name: 'user_id',
        referencedColumnName: 'id',
      },
      onDelete: 'SET NULL',
      nullable: true,
    },
  },
  uniques: [
    {
      name: 'uq_urls_short_code',
      columns: ['shortCode'],
    },
  ],
  indices: [
    {
      name: 'idx_urls_expires_at',
      columns: ['expiresAt'],
      where: 'expires_at IS NOT NULL',
    },
    {
      name: 'idx_urls_user_id',
      columns: ['userId'],
      where: 'user_id IS NOT NULL',
    },
  ],
});
