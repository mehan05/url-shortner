import { EntitySchema } from 'typeorm';
import { UserRecord } from '../../domain/user';

export const UserEntity = new EntitySchema<UserRecord>({
  name: 'users',
  tableName: 'users',
  columns: {
    id: {
      type: 'bigint',
      primary: true,
      generated: 'increment',
    },
    email: {
      type: 'varchar',
      length: 255,
      nullable: false,
    },
    name: {
      type: 'varchar',
      length: 100,
      nullable: false,
    },
    passwordHash: {
      name: 'password_hash',
      type: 'text',
      nullable: false,
    },
    createdAt: {
      name: 'created_at',
      type: 'timestamptz',
      nullable: false,
      default: () => 'NOW()',
    },
    updatedAt: {
      name: 'updated_at',
      type: 'timestamptz',
      nullable: false,
      default: () => 'NOW()',
    },
  },
  uniques: [
    {
      name: 'uq_users_email',
      columns: ['email'],
    },
  ],
});
