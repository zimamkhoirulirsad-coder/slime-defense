import type { PlayerProfile, WalletSession } from './types';

export function isLocalDevHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'localhost' || host === '127.0.0.1';
}

export async function signInAsLocalAdmin(): Promise<{
  token: string;
  session: WalletSession;
  profile?: PlayerProfile;
}> {
  const res = await fetch('/api/auth/local-admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  const data = (await res.json()) as {
    token?: string;
    session?: WalletSession;
    profile?: PlayerProfile;
    error?: string;
  };
  if (!res.ok || !data.token || !data.session) {
    throw new Error(data.error || 'Local admin login failed.');
  }
  return {
    token: data.token,
    session: data.session,
    profile: data.profile,
  };
}

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] | Record<string, unknown> }) => Promise<unknown>;
  isMetaMask?: boolean;
  isCoinbaseWallet?: boolean;
  isRabby?: boolean;
  isTrust?: boolean;
  isOkxWallet?: boolean;
}

export interface DetectedWalletOption {
  id: string;
  name: string;
  icon?: string;
  provider: Eip1193Provider;
}

export type WalletSignInStage =
  | 'connecting'
  | 'challenging'
  | 'signing'
  | 'verifying';

interface Eip6963AnnounceDetail {
  info?: {
    uuid?: string;
    name?: string;
    icon?: string;
    rdns?: string;
  };
  provider?: Eip1193Provider;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

export function shortenWalletAddress(address: string): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function getChainLabel(chainId: number): string {
  switch (chainId) {
    case 1:
      return 'Ethereum Mainnet';
    case 56:
      return 'BNB Smart Chain';
    case 137:
      return 'Polygon';
    case 42161:
      return 'Arbitrum One';
    case 8453:
      return 'Base';
    case 10:
      return 'Optimism';
    default:
      return `EVM Chain #${chainId}`;
  }
}

function inferLegacyProviderName(eth: Eip1193Provider): string {
  if (eth.isRabby) return 'Rabby Wallet';
  if (eth.isOkxWallet) return 'OKX Wallet';
  if (eth.isTrust) return 'Trust Wallet';
  if (eth.isCoinbaseWallet) return 'Coinbase Wallet';
  if (eth.isMetaMask) return 'MetaMask';
  return 'Browser Web3 Wallet';
}

export function discoverInjectedWallets(timeoutMs = 150): Promise<DetectedWalletOption[]> {
  if (typeof window === 'undefined') return Promise.resolve([]);

  const found = new Map<string, DetectedWalletOption>();

  const onAnnounce = (event: Event) => {
    const custom = event as CustomEvent<Eip6963AnnounceDetail>;
    const detail = custom.detail;
    if (!detail?.provider) return;
    const id = detail.info?.uuid || detail.info?.rdns || detail.info?.name || `wallet_${found.size + 1}`;
    const name = detail.info?.name || 'Web3 Wallet';
    if (!found.has(id)) {
      found.set(id, {
        id,
        name,
        icon: detail.info?.icon,
        provider: detail.provider,
      });
    }
  };

  window.addEventListener('eip6963:announceProvider', onAnnounce);
  window.dispatchEvent(new Event('eip6963:requestProvider'));

  return new Promise((resolve) => {
    window.setTimeout(() => {
      window.removeEventListener('eip6963:announceProvider', onAnnounce);
      if (found.size === 0 && window.ethereum) {
        found.set('legacy_ethereum', {
          id: 'legacy_ethereum',
          name: inferLegacyProviderName(window.ethereum),
          provider: window.ethereum,
        });
      }
      resolve(Array.from(found.values()));
    }, timeoutMs);
  });
}

async function requestNonceChallenge(address: string, chainId: number): Promise<{
  address: string;
  nonce: string;
  message: string;
}> {
  const res = await fetch('/api/auth/nonce', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address, chainId }),
  });
  const data = (await res.json()) as {
    address?: string;
    nonce?: string;
    message?: string;
    error?: string;
  };
  if (!res.ok || !data.nonce || !data.message || !data.address) {
    throw new Error(data.error || 'Failed to generate wallet login challenge.');
  }
  return {
    address: data.address,
    nonce: data.nonce,
    message: data.message,
  };
}

async function submitSignedChallenge(params: {
  address: string;
  signature: string;
  nonce: string;
  providerName: string;
  mode: 'injected';
}): Promise<{ token: string; session: WalletSession }> {
  const res = await fetch('/api/auth/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json()) as {
    token?: string;
    session?: WalletSession;
    error?: string;
  };
  if (!res.ok || !data.token || !data.session) {
    throw new Error(data.error || 'Wallet signature verification failed.');
  }
  return {
    token: data.token,
    session: data.session,
  };
}

export async function signInWithInjectedWallet(
  option: DetectedWalletOption,
  onStage?: (stage: WalletSignInStage) => void,
): Promise<{ token: string; session: WalletSession }> {
  onStage?.('connecting');
  const accountsRaw = await option.provider.request({ method: 'eth_requestAccounts' });
  const accounts = Array.isArray(accountsRaw) ? accountsRaw : [];
  const primaryAccount = typeof accounts[0] === 'string' ? accounts[0] : '';
  if (!primaryAccount) {
    throw new Error('No wallet account selected.');
  }

  let chainId = 1;
  try {
    const chainHex = await option.provider.request({ method: 'eth_chainId' });
    if (typeof chainHex === 'string') {
      const parsed = Number.parseInt(chainHex, 16);
      if (Number.isInteger(parsed) && parsed > 0) chainId = parsed;
    }
  } catch {
    chainId = 1;
  }

  onStage?.('challenging');
  const challenge = await requestNonceChallenge(primaryAccount, chainId);

  onStage?.('signing');
  const sigRaw = await option.provider.request({
    method: 'personal_sign',
    params: [challenge.message, challenge.address],
  });
  if (typeof sigRaw !== 'string' || !sigRaw) {
    throw new Error('Wallet signature was cancelled or empty.');
  }

  onStage?.('verifying');
  return submitSignedChallenge({
    address: challenge.address,
    signature: sigRaw,
    nonce: challenge.nonce,
    providerName: option.name,
    mode: 'injected',
  });
}

export async function logoutWalletSession(token: string | null): Promise<void> {
  if (!token) return;
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // Ignore network errors during sign-out cleanup
  }
}
