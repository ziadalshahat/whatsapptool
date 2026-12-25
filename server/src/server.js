import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import connectDB, { dbStatus } from './config/db.js';
import { initializeStore } from './data/store.js';
import apiRoutes from './routes/api.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.options('*', cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (req.originalUrl.startsWith('/api')) {
      console.log(`[${req.method}] ${req.originalUrl} - ${res.statusCode} (${duration}ms)`);
    }
  });
  next();
});

// API Routes
app.use('/api', apiRoutes);

// Health check & status
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    database: dbStatus,
  });
});

// Serve frontend dist build if present
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  console.log(`[Static] Serving frontend from: ${clientDistPath}`);
  app.use(express.static(clientDistPath));

  app.get('*', (req, res, next) => {
    if (req.originalUrl.startsWith('/api')) return next();
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Global error handler
app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'حدث خطأ داخلي في الخادم',
  });
});

// Ensure DB & store are initialized once (for both local & Vercel serverless)
let initPromise = null;
const ensureInitialized = async () => {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDB();
      await initializeStore();
    })();
  }
  return initPromise;
};

app.use(async (req, res, next) => {
  if (req.originalUrl.startsWith('/api')) {
    try {
      await ensureInitialized();
    } catch (err) {
      console.error('[INIT ERROR]', err);
    }
  }
  next();
});

// Start Server (skip app.listen on Vercel serverless)
if (!process.env.VERCEL) {
  const startServer = async () => {
    try {
      await ensureInitialized();

      app.listen(PORT, () => {
        console.log('========================================================');
        console.log(`🚀 Customer Balance & WhatsApp Reconciliation System`);
        console.log(`📡 URL: http://localhost:${PORT}`);
        console.log(`💾 Storage: ${dbStatus.storageType}`);
        console.log('========================================================');
      });
    } catch (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
  };

  startServer();
}

export default app;
