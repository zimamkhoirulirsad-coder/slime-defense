import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWalletAuthService } from './src/server/walletAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3000;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  const walletAuth = createWalletAuthService();

  app.post('/api/auth/nonce', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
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

  app.post('/api/auth/verify', (req, res) => {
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
    res.json({ authenticated: true, session });
  });

  app.post('/api/auth/logout', (req, res) => {
    walletAuth.revokeBearerHeader(req.headers.authorization);
    res.json({ ok: true });
  });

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
    console.log(`Slime Defense server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
