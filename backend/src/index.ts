import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import { testConnection } from './db/pool';
import routes from './routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

const app = express();

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
  origin: config.cors.origin,
  credentials: config.cors.credentials,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use((req, res, next) => {
  if (['GET','HEAD','OPTIONS'].includes(req.method)) return next();
  const origin = req.get('Origin');
  // State-changing cookie-auth requests must come from the configured frontend.
  if ((origin && origin !== config.cors.origin) ||
      ((req.cookies?.accessToken || req.cookies?.refreshToken) && origin !== config.cors.origin)) {
    return res.status(403).json({success:false,error:'Untrusted request origin'});
  }
  return next();
});

const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: { success: false, error: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'AapniDukan API is running', timestamp: new Date().toISOString() });
});

app.use('/api', routes);

app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  const connected = await testConnection();
  if (!connected) {
    console.error('Failed to connect to database. Exiting...');
    process.exit(1);
  }

  app.listen(config.port, config.host, () => {
    console.log(`🚀 AapniDukan API server running on port ${config.port}`);
    console.log(`📝 Environment: ${config.nodeEnv}`);
  });
}

startServer().catch(console.error);

export default app;