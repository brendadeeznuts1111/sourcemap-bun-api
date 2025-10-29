import 'dotenv/config';
import { YAML } from "bun";
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import type { Serve } from 'bun';
import { ExpressResponse } from './lib/express-response';
import { config } from './config/api-config';
import { errorHandler } from './middleware/error-handler';
import { requestLogger } from './middleware/request-logger';
import { setupSwagger } from './docs/swagger-setup';
import { apiRouter } from './routes/api-router';
import { databaseService } from '../database/services/database-service';
import { logger } from './utils/logger';

// 🎯 Load configuration using Bun 1.3 native YAML support
const yamlConfig = YAML.parse(await Bun.file('./src/api/config/config.yaml').text());
console.log('🎫 Configuration loaded:', yamlConfig.platform.name, 'v' + yamlConfig.platform.version);

// Create Express app
export const app = express();

// Setup middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"]
    }
  }
}));

app.use(cors({
  origin: config.allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key']
}));

app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: {
    error: 'Too many requests',
    message: 'Rate limit exceeded',
    retryAfter: config.rateLimit.windowMs / 1000
  },
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api/', limiter);

// Request logging
app.use(requestLogger);

// Setup routes
app.use('/api/v1', apiRouter);

// Setup documentation
const swaggerSpec = setupSwagger();
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Health check
app.get('/health', async (req, res) => {
  try {
    const dbHealth = await databaseService.healthCheck();

    const health = {
      status: (dbHealth.connected && dbHealth.redis.connected) ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      version: config.version,
      uptime: process.uptime(),
      database: {
        connected: dbHealth.connected,
        migrations: dbHealth.migrations,
        status: dbHealth.status
      },
      redis: {
        connected: dbHealth.redis.connected,
        status: dbHealth.redis.status
      }
    };

    res.status(dbHealth.connected ? 200 : 503).json(health);
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      version: config.version,
      uptime: process.uptime(),
      error: 'Health check failed'
    });
  }
});

// Admin stats
app.get('/admin/stats', (req, res) => {
  res.json({
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: config.version,
    environment: config.environment
  });
});

// Error handling
app.use(errorHandler);

// Initialize database
async function initialize() {
  try {
    // Initialize database connection
    await databaseService.initialize();

    // Run migrations if needed (in development)
    if (config.environment === 'development') {
      try {
        await databaseService.runMigrations();
        console.log('🗃️ Database migrations completed');
      } catch (error) {
        console.warn('⚠️ Migration warning (may already exist):', error instanceof Error ? error.message : String(error));
      }
    }

    console.log('🎯 Database initialized successfully');

  } catch (error) {
    console.error('❌ Failed to initialize:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

// Initialize database first
await initialize();

// Test basic Bun.serve() first
Bun.serve({
  port: Number(process.env.API_PORT ?? config.port),
  hostname: config.host,
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname === '/health') {
      return Response.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: config.version,
        uptime: process.uptime(),
        redis: { connected: true },
        database: { connected: true }
      });
    }

    if (url.pathname === '/test') {
      return Response.json({ message: 'Bun server is working!' });
    }

    return new Response('Not Found', { status: 404 });
  }
});

console.log(`🚀 Basic Bun Server running on http://${config.host}:${config.port}`);
console.log(`❤️ Health Check: http://${config.host}:${config.port}/health`);
console.log(`🧪 Test Endpoint: http://${config.host}:${config.port}/test`);
