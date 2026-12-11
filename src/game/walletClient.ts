import { BASE_CHAIN_ID, BASE_USDC_CONTRACT, BASE_USDC_DECIMALS, type PaymentAsset } from './economy';
import { getFarcasterEthereumProvider, isFarcasterMiniApp } from './farcaster';
import type { PlayerProfile, WalletSession } from './types';

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] | Record<string, unknown> }) => Promise<unknown>;
  providers?: Eip1193Provider[];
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

export function discoverInjectedWallets(timeoutMs = 350): Promise<DetectedWalletOption[]> {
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
        const multi = Array.isArray(window.ethereum.providers) && window.ethereum.providers.length > 0
          ? window.ethereum.providers
          : [window.ethereum];
        multi.forEach((prov, idx) => {
          const name = inferLegacyProviderName(prov);
          const id = `legacy_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${idx}`;
          if (!found.has(id)) {
            found.set(id, { id, name, provider: prov });
          }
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
  mode: 'injected' | 'walletconnect' | 'farcaster';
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

let activeWalletProvider: Eip1193Provider | null = null;
let activeWcDisconnect: (() => Promise<void>) | null = null;

function getWalletConnectProjectId(): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return env?.VITE_WALLETCONNECT_PROJECT_ID?.trim() ?? '';
}

export function isWalletConnectConfigured(): boolean {
  return getWalletConnectProjectId().length > 0;
}

async function initWalletConnectProvider(showQrModal: boolean): Promise<Eip1193Provider & {
  connect: () => Promise<void>;
  disconnect?: () => Promise<void>;
  session?: unknown;
}> {
  const projectId = getWalletConnectProjectId();
  if (!projectId) {
    throw new Error(
      'WalletConnect is not configured yet (missing VITE_WALLETCONNECT_PROJECT_ID).',
    );
  }
  const { EthereumProvider } = await import('@walletconnect/ethereum-provider');
  const provider = await EthereumProvider.init({
    projectId,
    chains: [BASE_CHAIN_ID],
    optionalChains: [1],
    showQrModal,
    metadata: {
      name: 'Slime Defense',
      description: 'Pixel-art tower defense on Base',
      url: typeof window !== 'undefined' ? window.location.origin : 'https://slimedefense.com',
      icons: [
        typeof window !== 'undefined'
          ? `${window.location.origin}/assets/icons/icon-192.png`
          : 'https://slimedefense.com/assets/icons/icon-192.png',
      ],
    },
  });
  return provider as unknown as Eip1193Provider & {
    connect: () => Promise<void>;
    disconnect?: () => Promise<void>;
    session?: unknown;
  };
}

async function signInWithEip1193Provider(
  provider: Eip1193Provider,
  providerName: string,
  mode: 'injected' | 'walletconnect' | 'farcaster',
  onStage?: (stage: WalletSignInStage) => void,
): Promise<{ token: string; session: WalletSession; profile?: PlayerProfile }> {
  onStage?.('connecting');
  let accountsRaw: unknown;
  try {
    accountsRaw = await provider.request({ method: 'eth_requestAccounts' });
  } catch (err) {
    const code = (err as { code?: number } | null)?.code;
    if (code === 4001) {
      throw new Error('Wallet connection request was rejected.');
    }
    throw err;
  }
  const accounts = Array.isArray(accountsRaw) ? accountsRaw : [];
  const primaryAccount = typeof accounts[0] === 'string' ? accounts[0] : '';
  if (!primaryAccount) {
    throw new Error('No wallet account selected.');
  }

  let chainId = BASE_CHAIN_ID;
  try {
    const chainHex = await provider.request({ method: 'eth_chainId' });
    if (typeof chainHex === 'string') {
      const parsed = Number.parseInt(chainHex, 16);
      if (Number.isInteger(parsed) && parsed > 0) chainId = parsed;
    }
  } catch {
    chainId = BASE_CHAIN_ID;
  }

  onStage?.('challenging');
  const challenge = await requestNonceChallenge(primaryAccount, chainId);

  onStage?.('signing');
  let sigRaw: unknown;
  try {
    sigRaw = await provider.request({
      method: 'personal_sign',
      params: [challenge.message, challenge.address],
    });
  } catch (err) {
    const code = (err as { code?: number } | null)?.code;
    if (code === 4001) {
      throw new Error('Signature request was cancelled in your wallet.');
    }
    // Fallback parameter order for older mobile wallet providers
    sigRaw = await provider.request({
      method: 'personal_sign',
      params: [challenge.address, challenge.message],
    });
  }
  if (typeof sigRaw !== 'string' || !sigRaw) {
    throw new Error('Wallet signature was cancelled or empty.');
  }

  onStage?.('verifying');
  const auth = await submitSignedChallenge({
    address: challenge.address,
    signature: sigRaw,
    nonce: challenge.nonce,
    providerName,
    mode,
  });

  activeWalletProvider = provider;

  // Fetch server-persisted profile if available
  let serverProfile: PlayerProfile | undefined;
  try {
    const profRes = await fetch('/api/profile', {
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    if (profRes.ok) {
      const profJson = (await profRes.json()) as { profile?: PlayerProfile };
      if (profJson.profile) serverProfile = profJson.profile;
    }
  } catch {
    // Fallback to local profile in App.tsx if offline
  }

  return {
    ...auth,
    profile: serverProfile,
  };
}

export async function signInWithInjectedWallet(
  option: DetectedWalletOption,
  onStage?: (stage: WalletSignInStage) => void,
): Promise<{ token: string; session: WalletSession; profile?: PlayerProfile }> {
  activeWcDisconnect = null;
  return signInWithEip1193Provider(option.provider, option.name, 'injected', onStage);
}

export async function signInWithWalletConnect(
  onStage?: (stage: WalletSignInStage) => void,
): Promise<{ token: string; session: WalletSession; profile?: PlayerProfile }> {
  onStage?.('connecting');
  const wcProvider = await initWalletConnectProvider(true);
  await wcProvider.connect();
  activeWcDisconnect = wcProvider.disconnect
    ? () => wcProvider.disconnect!().catch(() => {})
    : null;
  return signInWithEip1193Provider(wcProvider, 'WalletConnect', 'walletconnect', onStage);
}

export async function signInWithFarcasterWallet(
  onStage?: (stage: WalletSignInStage) => void,
): Promise<{ token: string; session: WalletSession; profile?: PlayerProfile }> {
  onStage?.('connecting');
  const fcProvider = await getFarcasterEthereumProvider();
  if (!fcProvider) {
    throw new Error('Farcaster Wallet is only available inside a Farcaster Mini App client.');
  }
  activeWcDisconnect = null;
  return signInWithEip1193Provider(
    fcProvider as unknown as Eip1193Provider,
    'Farcaster Wallet',
    'farcaster',
    onStage,
  );
}

const SESSION_STORAGE_KEY = 'slime_defense_session_v1';

export function savePersistedWalletSession(token: string, session: WalletSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ token, session }));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPersistedWalletSession(): { token: string; session: WalletSession } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: unknown; session?: Partial<WalletSession> } | null;
    if (
      !parsed ||
      typeof parsed.token !== 'string' ||
      !parsed.token ||
      !parsed.session ||
      typeof parsed.session.address !== 'string' ||
      typeof parsed.session.expiresAt !== 'number' ||
      parsed.session.expiresAt <= Date.now()
    ) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return {
      token: parsed.token,
      session: parsed.session as WalletSession,
    };
  } catch {
    return null;
  }
}

export function clearPersistedWalletSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function logoutWalletSession(token: string | null): Promise<void> {
  clearPersistedWalletSession();
  activeWalletProvider = null;
  if (activeWcDisconnect) {
    const fn = activeWcDisconnect;
    activeWcDisconnect = null;
    await fn();
  }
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

async function ensureBaseNetwork(provider: Eip1193Provider): Promise<number> {
  const baseHex = `0x${BASE_CHAIN_ID.toString(16)}`; // 0x2105
  try {
    const hex = await provider.request({ method: 'eth_chainId' });
    if (typeof hex === 'string' && Number.parseInt(hex, 16) === BASE_CHAIN_ID) {
      return BASE_CHAIN_ID;
    }
  } catch {
    // Proceed to switch
  }
  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: baseHex }],
    });
    return BASE_CHAIN_ID;
  } catch (err) {
    const code = (err as { code?: number } | null)?.code;
    if (code === 4902) {
      await provider.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: baseHex,
            chainName: 'Base',
            nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
            rpcUrls: ['https://mainnet.base.org'],
            blockExplorerUrls: ['https://basescan.org'],
          },
        ],
      });
      return BASE_CHAIN_ID;
    }
    if (code === 4001) {
      throw new Error('Please switch your wallet network to Base Mainnet to continue.');
    }
    throw err;
  }
}

export async function sendTreasuryPayment(params: {
  toAddress: string;
  asset: PaymentAsset;
  amountEth: string;
  amountUsd: number;
}): Promise<{ txHash: string; chainId: number; asset: PaymentAsset }> {
  let provider: Eip1193Provider | undefined = activeWalletProvider ?? undefined;
  const persistedMode = loadPersistedWalletSession()?.session.mode;
  if (!provider && (persistedMode === 'farcaster' || isFarcasterMiniApp())) {
    const fcProvider = await getFarcasterEthereumProvider();
    if (fcProvider) {
      provider = fcProvider as unknown as Eip1193Provider;
      activeWalletProvider = provider;
    }
  }
  if (!provider && persistedMode === 'walletconnect' && isWalletConnectConfigured()) {
    try {
      const wc = await initWalletConnectProvider(false);
      if (wc.session) {
        provider = wc;
        activeWalletProvider = wc;
      } else {
        await wc.connect();
        provider = wc;
        activeWalletProvider = wc;
      }
    } catch {
      // Fallback to injected discovery below
    }
  }
  if (!provider) {
    const wallets = await discoverInjectedWallets(120);
    provider = wallets[0]?.provider ?? window.ethereum;
  }
  if (!provider) {
    throw new Error(
      'No Web3 wallet detected. Connect via WalletConnect or MetaMask / Trust / OKX first.',
    );
  }

  let accountsRaw: unknown;
  try {
    accountsRaw = await provider.request({ method: 'eth_requestAccounts' });
  } catch (err) {
    const code = (err as { code?: number } | null)?.code;
    if (code === 4001) throw new Error('Wallet connection rejected.');
    throw err;
  }
  const from = Array.isArray(accountsRaw) && typeof accountsRaw[0] === 'string' ? accountsRaw[0] : '';
  if (!from) throw new Error('No active wallet account selected.');

  const chainId = await ensureBaseNetwork(provider);
  const { Interface, parseEther, parseUnits } = await import('ethers');

  const txParams: Record<string, string> =
    params.asset === 'USDC_BASE'
      ? {
          from,
          to: BASE_USDC_CONTRACT,
          value: '0x0',
          data: new Interface(['function transfer(address to, uint256 amount)']).encodeFunctionData(
            'transfer',
            [
              params.toAddress,
              parseUnits(String(params.amountUsd), BASE_USDC_DECIMALS),
            ],
          ),
        }
      : {
          from,
          to: params.toAddress,
          value: `0x${parseEther(params.amountEth).toString(16)}`,
        };

  let txHashRaw: unknown;
  try {
    txHashRaw = await provider.request({
      method: 'eth_sendTransaction',
      params: [txParams],
    });
  } catch (err) {
    const code = (err as { code?: number } | null)?.code;
    if (code === 4001) throw new Error('Transaction was cancelled in your wallet.');
    throw err;
  }

  if (typeof txHashRaw !== 'string' || !/^0x[a-fA-F0-9]{64}$/.test(txHashRaw)) {
    throw new Error('Invalid transaction hash returned by wallet.');
  }
  return { txHash: txHashRaw, chainId, asset: params.asset };
}
