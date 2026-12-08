import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerAdminRoutes } from './src/server/adminRoutes.ts';
import { createDatabaseService } from './src/server/database.ts';
import { registerPlayerRoutes } from './src/server/playerRoutes.ts';
import { createRateLimiter, securityHeadersMiddleware } from './src/server/security.ts';
import { createWalletAuthService } from './src/server/walletAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3000;

export function createExpressApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '2mb' }));

  const generalApiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 120,
    name: 'api-general',
  });
  const authEndpointLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 15,
    name: 'api-auth',
  });

  app.use('/api/', generalApiLimiter);

  const walletAuth = createWalletAuthService();
  const db = createDatabaseService(walletAuth.getSecretFingerprint);

  const startedAt = Date.now();
  let totalRequests = 0;
  let errorCount = 0;
  let totalLatencyMs = 0;

  app.use('/api/', (req, res, next) => {
    const t0 = Date.now();
    totalRequests += 1;
    res.on('finish', () => {
      totalLatencyMs += Date.now() - t0;
      if (res.statusCode >= 500) errorCount += 1;
    });
    next();
  });

  app.post('/api/auth/nonce', authEndpointLimiter, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (typeof body.address === 'string' && db.isWalletBlacklisted(body.address)) {
      res.status(403).json({ error: 'Wallet address is blacklisted by administrator.' });
      return;
    }
    const hostHeader = typeof req.headers.host === 'string' ? req.headers.host : 'Slime Defense';
    const result = walletAuth.issueNonce({
      address: body.address,
      chainId: body.chainId,
      domain: `Slime Defense (${hostHeader})`,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      address: result.address,
      nonce: result.nonce,
      message: result.message,
      expiresAt: result.expiresAt,
    });
  });

  app.post('/api/auth/verify', authEndpointLimiter, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = walletAuth.verifyAndIssueSession({
      address: body.address,
      signature: body.signature,
      nonce: body.nonce,
      providerName: body.providerName,
      mode: body.mode,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    if (db.isWalletBlacklisted(result.session.address)) {
      res.status(403).json({ error: 'Wallet address is blacklisted.' });
      return;
    }
    const player = db.getOrCreatePlayer(result.session.address);
    if (player.isBanned) {
      res.status(403).json({ error: player.banReason || 'Account is suspended.' });
      return;
    }
    res.json({
      token: result.token,
      session: result.session,
    });
  });

  app.get('/api/auth/session', (req, res) => {
    const session = walletAuth.verifyBearerHeader(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    if (db.isWalletBlacklisted(session.address)) {
      res.status(403).json({ error: 'Wallet address is blacklisted.' });
      return;
    }
    const player = db.getOrCreatePlayer(session.address);
    if (player.isBanned) {
      res.status(403).json({ error: player.banReason || 'Account is suspended.' });
      return;
    }
    res.json({ authenticated: true, session });
  });

  app.post('/api/auth/logout', (req, res) => {
    walletAuth.revokeBearerHeader(req.headers.authorization);
    res.json({ ok: true });
  });

  // Local development Admin instant sign-in (strictly blocked outside local dev)
  app.post('/api/auth/local-admin', authEndpointLimiter, (req, res) => {
    const isProd = process.env.NODE_ENV === 'production';
    const host = (req.hostname || '').toLowerCase();
    const remoteIp = req.ip || req.socket.remoteAddress || '';
    const isLoopbackIp =
      remoteIp === '127.0.0.1' ||
      remoteIp === '::1' ||
      remoteIp === '::ffff:127.0.0.1';
    const isLocalHost = host === 'localhost' || host === '127.0.0.1';

    if (isProd || !isLocalHost || !isLoopbackIp) {
      res.status(403).json({ error: 'Local admin login is only allowed on localhost dev server.' });
      return;
    }

    const localAdminAddress = '0xad00000000000000000000000000000000000001';
    const issued = walletAuth.issueLocalAdminSession(localAdminAddress);
    if (!issued) {
      res.status(500).json({ error: 'Failed to issue local admin session.' });
      return;
    }

    const checksummedAdmin = issued.session.address;
    const st = db.getState();
    const isNew = !st.players[checksummedAdmin.toLowerCase()];
    const player = db.getOrCreatePlayer(checksummedAdmin);
    if (isNew) {
      player.profile.nickname = 'Local Admin';
      player.role = 'superadmin';
    }
    if (
      !st.adminUsers.some(
        (u) => u.walletAddress.toLowerCase() === checksummedAdmin.toLowerCase(),
      )
    ) {
      st.adminUsers.unshift({
        walletAddress: checksummedAdmin,
        label: 'Local Admin',
        role: 'superadmin',
        isActive: true,
        createdAt: new Date().toISOString(),
      });
    }
    db.saveToDisk();
    db.syncPlayerToSupabase(player);

    res.json({
      token: issued.token,
      session: issued.session,
      profile: player.profile,
    });
  });

  registerPlayerRoutes(app, db, walletAuth);
  registerAdminRoutes(app, db, walletAuth, () => ({
    totalRequests,
    errorCount,
    avgLatencyMs: totalRequests > 0 ? Number((totalLatencyMs / totalRequests).toFixed(1)) : 0,
    uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
  }));

  return { app, db, startedAt };
}

async function startServer() {
  const { app, db } = createExpressApp();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    const mode = db.getLastStatus().mode;
    console.log(`Slime Defense server listening on http://0.0.0.0:${PORT} [db=${mode}]`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
