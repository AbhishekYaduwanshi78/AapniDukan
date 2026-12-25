import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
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
    secret: process.env.JWT_SECRET || 'replace-with-unique-jwt-secret-before-deployment',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'replace-with-unique-refresh-secret-before-deployment',
    accessExpiry: '15m',
    refreshExpiry: '7d',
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