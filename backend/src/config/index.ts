import dotenv from 'dotenv';
import { assertDemoEnvironment, devSecret } from '../security/demo';

dotenv.config();
assertDemoEnvironment();
const accessSecret = devSecret(process.env.JWT_SECRET);
const refreshSecret = devSecret(process.env.JWT_REFRESH_SECRET);
if (accessSecret === refreshSecret) throw new Error('Access and refresh secrets must differ');

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  host: process.env.HOST || '127.0.0.1',
  nodeEnv: process.env.NODE_ENV || 'development',
  
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'aapnidukan',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'aapnidukan-local-dev-only',
    ssl: process.env.DB_SSL === 'true',
  },

  jwt: {
    secret: accessSecret,
    refreshSecret,
    accessExpiry: 15 * 60,
    refreshExpiry: 7 * 24 * 60 * 60,
  },

  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  },

  rateLimit: {
    windowMs: 15 * 60 * 1000,
    max: 1000,
  },

  upload: {
    maxFileSize: 10 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  },
};