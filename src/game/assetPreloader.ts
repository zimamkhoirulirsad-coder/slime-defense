import battleMapUrl from '../assets/images/battle_map.png';
import coinIconUrl from '../assets/images/icon_coin.png';
import crystalIconUrl from '../assets/images/icon_crystal.png';
import gemIconUrl from '../assets/images/icon_gem.png';
import lobbyBgUrl from '../assets/images/lobby_background.png';
import { SLIME_MAP, getSlimeSpriteSheetUrl } from './slimeCatalog';
import type { PlayerProfile } from './types';

// Keep decoded Image objects in memory so the browser never evicts or re-decodes them on screen transitions.
const decodedImageCache = new Map<string, HTMLImageElement>();

export function preloadImage(url: string): void {
  if (typeof window === 'undefined' || !url || decodedImageCache.has(url)) return;
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  decodedImageCache.set(url, img);
  if (typeof img.decode === 'function') {
    img.decode().catch(() => {});
  }
}

let coreAssetsPreloaded = false;

export function preloadCoreGameAssets(profile?: PlayerProfile): void {
  if (typeof window === 'undefined') return;
  if (!coreAssetsPreloaded) {
    coreAssetsPreloaded = true;
    preloadImage('/assets/logo.png');
    preloadImage(lobbyBgUrl);
    preloadImage(battleMapUrl);
    preloadImage(coinIconUrl);
    preloadImage(crystalIconUrl);
    preloadImage(gemIconUrl);
  }

  if (profile) {
    const seen = new Set<string>();
    for (const id of profile.equippedDeckIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      const def = SLIME_MAP[id];
      if (def) {
        const sheetUrl = getSlimeSpriteSheetUrl(def, 1);
        if (sheetUrl) preloadImage(sheetUrl);
      }
    }
  }
}
