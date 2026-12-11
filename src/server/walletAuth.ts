import crypto from 'node:crypto';
import { getAddress, isAddress, verifyMessage } from 'ethers';

export interface WalletAuthSession {
  address: string;
  chainId: number;
  providerName: string;
  mode: 'injected' | 'walletconnect' | 'farcaster';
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
  mode: 'injected' | 'walletconnect' | 'farcaster';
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
  const consumedNonces = new Set<string>();
  const activeSessions = new Map<string, ActiveSessionInfo>(); // jti -> session
  const revokedJtis = new Set<string>();
  let revokedBeforeMs = 0;

  const pruneExpired = (ts: number) => {
    for (const [key, rec] of nonces.entries()) {
      if (rec.expiresAt <= ts) nonces.delete(key);
    }
    for (const [jti, info] of activeSessions.entries()) {
      if (info.expiresAt <= ts) activeSessions.delete(jti);
    }
    if (consumedNonces.size > 5000) consumedNonces.clear();
    if (revokedJtis.size > 5000) revokedJtis.clear();
  };

  const computeNonceMac = (
    address: string,
    tsHex: string,
    randHex: string,
    chainHex: string,
  ): string =>
    crypto
      .createHmac('sha256', signingKey)
      .update(`${address.toLowerCase()}:${tsHex}:${randHex}:${chainHex}`)
      .digest('hex')
      .slice(0, 24);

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

    const tsHex = ts.toString(16).padStart(12, '0').slice(-12);
    const randHex = crypto.randomBytes(6).toString('hex');
    const chainHex = chainId.toString(16).padStart(8, '0').slice(-8);
    const macHex = computeNonceMac(address, tsHex, randHex, chainHex);
    const nonce = `${tsHex}${randHex}${chainHex}${macHex}`;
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
    domain?: string;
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
    let challengeMessage = record?.message ?? null;
    let challengeChainId = record?.chainId ?? 1;

    if (record) {
      if (record.nonce !== params.nonce || record.expiresAt <= ts) {
        nonces.delete(key);
        return { ok: false, status: 401, error: 'Login challenge expired or invalid. Please sign again.' };
      }
      nonces.delete(key);
      consumedNonces.add(params.nonce);
    } else {
      // Stateless fallback for multi-instance serverless (e.g. Vercel): verify signed nonce & reconstruct message
      if (consumedNonces.has(params.nonce) || params.nonce.length !== 56) {
        return { ok: false, status: 401, error: 'Login challenge expired or invalid. Please sign again.' };
      }
      const tsHex = params.nonce.slice(0, 12);
      const randHex = params.nonce.slice(12, 24);
      const chainHex = params.nonce.slice(24, 32);
      const macHex = params.nonce.slice(32, 56);
      const issuedTs = Number.parseInt(tsHex, 16);
      const parsedChainId = Number.parseInt(chainHex, 16);
      const expectedMac = computeNonceMac(address, tsHex, randHex, chainHex);
      if (
        !Number.isFinite(issuedTs) ||
        !Number.isFinite(parsedChainId) ||
        parsedChainId <= 0 ||
        issuedTs + nonceTtlMs <= ts ||
        macHex.toLowerCase() !== expectedMac.toLowerCase()
      ) {
        return { ok: false, status: 401, error: 'Login challenge expired or invalid. Please sign again.' };
      }
      consumedNonces.add(params.nonce);
      const domain =
        typeof params.domain === 'string' && params.domain.trim()
          ? params.domain.trim().slice(0, 120)
          : 'Slime Defense';
      challengeChainId = parsedChainId;
      challengeMessage = buildWalletSignInMessage({
        address,
        nonce: params.nonce,
        chainId: challengeChainId,
        issuedAtIso: new Date(issuedTs).toISOString(),
        domain,
      });
    }

    if (!challengeMessage) {
      return { ok: false, status: 401, error: 'Login challenge expired or invalid. Please sign again.' };
    }

    let recoveredAddress: string;
    try {
      recoveredAddress = getAddress(verifyMessage(challengeMessage, params.signature));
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
    const resolvedMode =
      params.mode === 'farcaster'
        ? ('farcaster' as const)
        : params.mode === 'walletconnect'
          ? ('walletconnect' as const)
          : ('injected' as const);

    return {
      ok: true,
      ...createSessionRecord({
        address,
        chainId: challengeChainId,
        providerName,
        mode: resolvedMode,
      }),
    };
  };

  const createSessionRecord = (params: {
    address: string;
    chainId: number;
    providerName: string;
    mode?: 'injected' | 'walletconnect' | 'farcaster';
  }): { token: string; session: WalletAuthSession } => {
    const ts = now();
    pruneExpired(ts);
    const mode =
      params.mode === 'farcaster'
        ? ('farcaster' as const)
        : params.mode === 'walletconnect'
          ? ('walletconnect' as const)
          : ('injected' as const);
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

  const verifyBearerHeader = (authHeader: unknown): WalletAuthSession | null => {
    if (typeof authHeader !== 'string') return null;
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) return null;

    const payload = verifySignedToken(match[1].trim());
    if (!payload) return null;

    const ts = now();
    if (payload.exp <= ts || payload.iat < revokedBeforeMs || revokedJtis.has(payload.jti)) {
      activeSessions.delete(payload.jti);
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
    revokedJtis.add(payload.jti);
    activeSessions.delete(payload.jti);
    return true;
  };

  const listActiveSessions = (): ActiveSessionInfo[] => {
    const ts = now();
    pruneExpired(ts);
    return Array.from(activeSessions.values());
  };

  const revokeSessionById = (jti: string): boolean => {
    revokedJtis.add(jti);
    return activeSessions.delete(jti);
  };

  const revokeAllSessions = (): number => {
    const count = activeSessions.size;
    revokedBeforeMs = now() + 1;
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
