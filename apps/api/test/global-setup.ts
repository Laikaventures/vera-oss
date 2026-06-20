import './env.setup';
import { DataSource } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { initDatabase } from '../src/init-db';

/**
 * Jest globalSetup: ensure the test database exists and its schema is created
 * once, before any worker runs. Schema creation reuses the exact same
 * `initDatabase()` the app runs on boot, so tests exercise the real schema.
 */
const setup = async (): Promise<void> => {
  // multer disk storage writes here during document/photo upload tests
  fs.mkdirSync(path.join(process.cwd(), 'uploads'), { recursive: true });

  const dbName = process.env.DB_NAME as string;

  // Connect to the maintenance database to (re)create the test database.
  const admin = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD || undefined,
    database: 'postgres',
    ssl: false,
  });
  await admin.initialize();
  const existing = await admin.query(
    'SELECT 1 FROM pg_database WHERE datname = $1',
    [dbName],
  );
  if (existing.length === 0) {
    await admin.query(`CREATE DATABASE "${dbName}"`);
  }
  await admin.destroy();

  // Create tables/columns in the test database (idempotent).
  await initDatabase();
};

export = setup;
