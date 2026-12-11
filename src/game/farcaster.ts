import { sdk } from '@farcaster/miniapp-sdk';

let cachedIsMiniApp: boolean | null = null;
let initPromise: Promise<boolean> | null = null;

/**
 * Detects whether the app is running inside a Farcaster Mini App client
 * and signals `sdk.actions.ready()` so the host splash screen dismisses.
 */
export function initFarcasterMiniApp(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (cachedIsMiniApp !== null) return Promise.resolve(cachedIsMiniApp);
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const inMiniApp = await sdk.isInMiniApp();
      cachedIsMiniApp = Boolean(inMiniApp);
      if (cachedIsMiniApp) {
        await sdk.actions.ready().catch(() => {});
      }
      return cachedIsMiniApp;
    } catch {
      cachedIsMiniApp = false;
      return false;
    }
  })();

  return initPromise;
}

export function isFarcasterMiniApp(): boolean {
  return cachedIsMiniApp === true;
}

export async function getFarcasterEthereumProvider() {
  try {
    const inMiniApp = await initFarcasterMiniApp();
    if (!inMiniApp) return null;
    const provider = await sdk.wallet.getEthereumProvider();
    return provider ?? null;
  } catch {
    return null;
  }
}
