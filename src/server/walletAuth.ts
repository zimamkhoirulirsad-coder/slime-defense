import crypto from 'node:crypto';
import { getAddress, isAddress, verifyMessage } from 'ethers';

export interface WalletAuthSession {
  address: string;
  chainId: number;
  providerName: string;
  mode: 'injected';
  issuedAt: number;
  expiresAt: number;
}

interface NonceRecord {
  address: string;
  chainId: number;
  nonce: string;
  message: string;
  expiresAt: number;
}

interface TokenPayload {
  jti: string;
  address: string;
  chainId: number;
  providerName: string;
  mode: 'injected';
  iat: number;
  exp: number;
}

const NONCE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function normalizeWalletAddress(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!isAddress(trimmed)) return null;
  return getAddress(trimmed);
}

export function buildWalletSignInMessage(params: {
  address: string;
  nonce: string;
  chainId: number;
  issuedAtIso: string;
  domain: string;
}): string {
  return [
    `${params.domain} wants you to sign in with your EVM wallet:`,
    params.address,
    '',
    'Sign this one-time cryptographic challenge to access your Slime Defense P2E account.',
    '',
    `Nonce: ${params.nonce}`,
    `Chain ID: ${params.chainId}`,
    `Issued At: ${params.issuedAtIso}`,
  ].join('\n');
}

function resolveSigningSecret(explicitSecret?: Buffer): Buffer {
  if (explicitSecret && explicitSecret.length >= 32) {
    return explicitSecret;
  }
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  return crypto.randomBytes(32);
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): Buffer {
  return Buffer.from(input, 'base64url');
}

export interface ActiveSessionInfo extends WalletAuthSession {
  jti: string;
}

export function createWalletAuthService(options?: {
  secret?: Buffer;
  now?: () => number;
}) {
  let signingKey = resolveSigningSecret(options?.secret);
  let nonceTtlMs = NONCE_TTL_MS;
  let sessionTtlMs = SESSION_TTL_MS;
  const now = options?.now ?? (() => Date.now());
  const nonces = new Map<string, NonceRecord>();
  const activeSessions = new Map<string, ActiveSessionInfo>(); // jti -> session

  const pruneExpired = (ts: number) => {
    for (const [key, rec] of nonces.entries()) {
      if (rec.expiresAt <= ts) nonces.delete(key);
    }
    for (const [jti, info] of activeSessions.entries()) {
      if (info.expiresAt <= ts) activeSessions.delete(jti);
    }
  };

  const signToken = (payload: TokenPayload): string => {
    const encodedPayload = base64UrlEncode(JSON.stringify(payload));
    const sig = crypto
      .createHmac('sha256', signingKey)
      .update(encodedPayload)
      .digest('base64url');
    return `${encodedPayload}.${sig}`;
  };

  const verifySignedToken = (rawToken: string): TokenPayload | null => {
    const dotIdx = rawToken.indexOf('.');
    if (dotIdx <= 0 || dotIdx === rawToken.length - 1) return null;
    const encodedPayload = rawToken.slice(0, dotIdx);
    const providedSig = rawToken.slice(dotIdx + 1);

    const expectedSig = crypto
      .createHmac('sha256', signingKey)
      .update(encodedPayload)
      .digest('base64url');

    const providedBuf = Buffer.from(providedSig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (providedBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

    try {
      const parsed = JSON.parse(base64UrlDecode(encodedPayload).toString('utf8')) as TokenPayload;
      if (
        !parsed ||
        typeof parsed.jti !== 'string' ||
        typeof parsed.address !== 'string' ||
        typeof parsed.exp !== 'number'
      ) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  };

  const issueNonce = (params: {
    address: unknown;
    chainId?: unknown;
    domain?: string;
  }):
    | { ok: true; address: string; nonce: string; message: string; expiresAt: number }
    | { ok: false; status: number; error: string } => {
    const address = normalizeWalletAddress(params.address);
    if (!address) {
      return { ok: false, status: 400, error: 'Invalid EVM wallet address.' };
    }

    const chainId =
      typeof params.chainId === 'number' && Number.isInteger(params.chainId) && params.chainId > 0
        ? params.chainId
        : 1;
    const domain =
      typeof params.domain === 'string' && params.domain.trim()
        ? params.domain.trim().slice(0, 120)
        : 'Slime Defense';

    const ts = now();
    pruneExpired(ts);

    const nonce = crypto.randomBytes(16).toString('hex');
    const expiresAt = ts + nonceTtlMs;
    const message = buildWalletSignInMessage({
      address,
      nonce,
      chainId,
      issuedAtIso: new Date(ts).toISOString(),
      domain,
    });

    nonces.set(address.toLowerCase(), {
      address,
      chainId,
      nonce,
      message,
      expiresAt,
    });

    return { ok: true, address, nonce, message, expiresAt };
  };

  const verifyAndIssueSession = (params: {
    address: unknown;
    signature: unknown;
    nonce: unknown;
    providerName?: unknown;
    mode?: unknown;
  }):
    | { ok: true; token: string; session: WalletAuthSession }
    | { ok: false; status: number; error: string } => {
    const address = normalizeWalletAddress(params.address);
    if (!address) {
      return { ok: false, status: 400, error: 'Invalid wallet address.' };
    }
    if (
      typeof params.signature !== 'string' ||
      params.signature.length < 64 ||
      params.signature.length > 512
    ) {
      return { ok: false, status: 400, error: 'Invalid signature format.' };
    }
    if (typeof params.nonce !== 'string' || !/^[a-f0-9]{16,64}$/i.test(params.nonce)) {
      return { ok: false, status: 400, error: 'Invalid challenge nonce.' };
    }

    const ts = now();
    pruneExpired(ts);

    const key = address.toLowerCase();
    const record = nonces.get(key);
    if (!record || record.nonce !== params.nonce || record.expiresAt <= ts) {
      nonces.delete(key);
      return { ok: false, status: 401, error: 'Login challenge expired or invalid. Please sign again.' };
    }

    // Consume nonce immediately to block replay attacks
    nonces.delete(key);

    let recoveredAddress: string;
    try {
      recoveredAddress = getAddress(verifyMessage(record.message, params.signature));
    } catch {
      return { ok: false, status: 401, error: 'Invalid wallet signature.' };
    }

    if (recoveredAddress !== address) {
      return { ok: false, status: 401, error: 'Signature does not match wallet address.' };
    }

    const providerName =
      typeof params.providerName === 'string' && params.providerName.trim()
        ? params.providerName.trim().slice(0, 48)
        : 'Web3 Wallet';
    return {
      ok: true,
      ...createSessionRecord({
        address,
        chainId: record.chainId,
        providerName,
      }),
    };
  };

  const createSessionRecord = (params: {
    address: string;
    chainId: number;
    providerName: string;
  }): { token: string; session: WalletAuthSession } => {
    const ts = now();
    pruneExpired(ts);
    const mode = 'injected' as const;
    const jti = crypto.randomBytes(16).toString('hex');
    const expiresAt = ts + sessionTtlMs;
    const payload: TokenPayload = {
      jti,
      address: params.address,
      chainId: params.chainId,
      providerName: params.providerName,
      mode,
      iat: ts,
      exp: expiresAt,
    };

    const sessionInfo: ActiveSessionInfo = {
      jti,
      address: params.address,
      chainId: params.chainId,
      providerName: params.providerName,
      mode,
      issuedAt: ts,
      expiresAt,
    };
    activeSessions.set(jti, sessionInfo);
    const token = signToken(payload);

    return {
      token,
      session: {
        address: params.address,
        chainId: params.chainId,
        providerName: params.providerName,
        mode,
        issuedAt: ts,
        expiresAt,
      },
    };
  };

  const issueLocalAdminSession = (
    rawAddress: string,
  ): { token: string; session: WalletAuthSession } | null => {
    const address = normalizeWalletAddress(rawAddress);
    if (!address) return null;
    return createSessionRecord({
      address,
      chainId: 1,
      providerName: 'Local Admin',
    });
  };

  const verifyBearerHeader = (authHeader: unknown): WalletAuthSession | null => {
    if (typeof authHeader !== 'string') return null;
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) return null;

    const payload = verifySignedToken(match[1].trim());
    if (!payload) return null;

    const ts = now();
    if (payload.exp <= ts) {
      activeSessions.delete(payload.jti);
      return null;
    }

    const activeInfo = activeSessions.get(payload.jti);
    if (!activeInfo || activeInfo.expiresAt <= ts) {
      return null;
    }

    return {
      address: payload.address,
      chainId: payload.chainId,
      providerName: payload.providerName,
      mode: payload.mode,
      issuedAt: payload.iat,
      expiresAt: payload.exp,
    };
  };

  const revokeBearerHeader = (authHeader: unknown): boolean => {
    if (typeof authHeader !== 'string') return false;
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) return false;
    const payload = verifySignedToken(match[1].trim());
    if (!payload) return false;
    return activeSessions.delete(payload.jti);
  };

  const listActiveSessions = (): ActiveSessionInfo[] => {
    const ts = now();
    pruneExpired(ts);
    return Array.from(activeSessions.values());
  };

  const revokeSessionById = (jti: string): boolean => activeSessions.delete(jti);

  const revokeAllSessions = (): number => {
    const count = activeSessions.size;
    activeSessions.clear();
    return count;
  };

  const rotateSigningSecret = (): string => {
    signingKey = crypto.randomBytes(32);
    activeSessions.clear();
    return crypto.createHash('sha256').update(signingKey).digest('hex').slice(0, 12);
  };

  const setAuthConfig = (cfg: { nonceTtlMinutes?: number; sessionTtlHours?: number }) => {
    if (typeof cfg.nonceTtlMinutes === 'number' && cfg.nonceTtlMinutes >= 1) {
      nonceTtlMs = cfg.nonceTtlMinutes * 60 * 1000;
    }
    if (typeof cfg.sessionTtlHours === 'number' && cfg.sessionTtlHours >= 1) {
      sessionTtlMs = cfg.sessionTtlHours * 60 * 60 * 1000;
    }
  };

  const getSecretFingerprint = (): string =>
    crypto.createHash('sha256').update(signingKey).digest('hex').slice(0, 12);

  return {
    issueNonce,
    verifyAndIssueSession,
    issueLocalAdminSession,
    verifyBearerHeader,
    revokeBearerHeader,
    listActiveSessions,
    revokeSessionById,
    revokeAllSessions,
    rotateSigningSecret,
    setAuthConfig,
    getSecretFingerprint,
  };
}
