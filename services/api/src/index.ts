import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import rateLimit from 'express-rate-limit';
import authRouter from './modules/auth/auth.controller.js';
import userRouter from './modules/user/user.controller.js';
import chatRouter from './modules/chat/chat.controller.js';
import sourcesRouter from './modules/sources/sources.controller.js';
import monetizationRouter from './modules/credits/monetization.controller.js';
import { pool } from './db/index.js';
import { assertAuthSecretsConfigured } from './modules/auth/auth-config.js';
import { startApiAfterSchemaCheck } from './server-startup.js';
import { isCorsOriginAllowed, parseAllowedOrigins, safeErrorLogMetadata, safeErrorResponse, sanitizeRequestId } from './http-security.js';

dotenv.config();

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 4000;
const HOST = process.env.API_HOST || '0.0.0.0';
const allowedOrigins = parseAllowedOrigins(process.env.CORS_ALLOWED_ORIGINS);

// Security & Middlewares
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (isCorsOriginAllowed(origin, allowedOrigins, process.env.NODE_ENV)) {
      callback(null, true);
      return;
    }
    callback(null, false);
  },
  credentials: true,
}));
app.use(express.json({
  limit: '1mb',
  verify: (req, _res, buf) => {
    (req as any).rawBody = buf;
  },
}));

// Global rate limiter (300 requests per 15 min window)
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests from this IP. Please try again after 15 minutes.',
    },
  },
});
app.use(globalLimiter);

// Specific Auth Rate Limiter (20 requests per 15 min window)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts. Please try again after 15 minutes.',
    },
  },
});

const anonymousAuthLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message: 'Too many anonymous session requests. Please sign in or try again later.',
    },
  },
});

const billingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'BILLING_RATE_LIMIT_EXCEEDED',
      message: 'Too many payment requests. Please try again shortly.',
    },
  },
});

const aiCostLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'AI_RATE_LIMIT_EXCEEDED',
      message: 'Too many requests in a short time. Please pause briefly and try again.',
    },
  },
});

// Request ID tracking middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const reqId = sanitizeRequestId(req.headers['x-request-id'], uuidv4());
  req.headers['x-request-id'] = reqId;
  res.setHeader('X-Request-Id', reqId);
  next();
});

// Load balancer & ping endpoints
app.get('/', (_req: Request, res: Response) => {
  return res.status(200).send('Talk to Krishna API is running.');
});

app.get(['/privacy', '/privacy-policy'], (_req: Request, res: Response) => {
  return res.redirect('https://app.termly.io/document/privacy-policy/9568c20d-5e1e-4f75-96c2-caebe0185feb');
});

app.get('/health', (_req: Request, res: Response) => {
  return res.status(200).json({ status: 'healthy', service: 'talk-to-krishna-api' });
});

// Health check endpoint
app.get('/api/v1/health', async (_req: Request, res: Response) => {
  try {
    const dbCheck = await pool.query('SELECT 1 as healthy');
    const baseHealth = {
      status: 'healthy',
      database: dbCheck.rows.length > 0 ? 'connected' : 'unhealthy',
      timestamp: new Date().toISOString(),
    };
    if (process.env.NODE_ENV === 'production') {
      return res.status(200).json(baseHealth);
    }
    return res.status(200).json({
      ...baseHealth,
      emailProvider: process.env.EMAIL_PROVIDER || 'not_explicitly_set',
      hasBrevoConfig: Boolean(process.env.BREVO_API_KEY && process.env.BREVO_API_KEY.trim().length > 5),
      hasSmtpConfig: Boolean(process.env.SMTP_USER || process.env.GMAIL_USER),
      hasResendConfig: Boolean(process.env.RESEND_API_KEY && process.env.RESEND_API_KEY !== 're_123'),
      version: '1.2.0-sanctuary-hinglish',
    });
  } catch (err: any) {
    return res.status(503).json({
      status: 'unhealthy',
      database: 'disconnected',
      error: 'Database connection is unavailable.',
    });
  }
});

// API Routes
app.use('/api/v1/auth/anonymous', anonymousAuthLimiter);
app.use('/api/v1/auth', authLimiter, authRouter);
app.use('/api/v1/user', userRouter);
app.use('/api/v1/conversations/retrieve', aiCostLimiter);
app.use('/api/v1/conversations/:id/messages', aiCostLimiter);
app.use('/api/v1/conversations', chatRouter);
app.use('/api/v1/sources', sourcesRouter);
app.use('/api/v1/billing/razorpay/create-order', billingLimiter);
app.use('/api/v1/billing/razorpay/verify-payment', billingLimiter);
app.use('/api/v1/chat/send', aiCostLimiter);
app.use('/api/v1', monetizationRouter);

// Safe global error handler (never leaks stack traces to end users)
app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
  const requestId = req.headers['x-request-id'];
  console.error('[Unhandled Error]', safeErrorLogMetadata(err, requestId));
  const safeError = safeErrorResponse(err, requestId);
  const status = Number.isInteger(err?.status) && err.status >= 400 && err.status <= 599 ? err.status : 500;
  return res.status(status).json({ error: safeError });
});

const portNum = Number(PORT);

if (process.env.NODE_ENV !== 'test') {
  void (async () => {
    assertAuthSecretsConfigured();
    await startApiAfterSchemaCheck(pool, () => app.listen(portNum, HOST, () => {
      console.log(`[Talk to Krishna API] Server listening on ${HOST}:${portNum}`);
    }));
  })().catch(async (startupError: any) => {
    console.error('[Talk to Krishna API] Startup validation failed:', startupError?.message || startupError);
    if (startupError?.stack) {
      console.error(startupError.stack);
    }
    await pool.end().catch(() => undefined);
    process.exitCode = 1;
  });
}

export default app;
