import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { MobileLandscapeGuard } from './components/MobileLandscapeGuard';
import { WalletLoginScreen } from './components/WalletLoginScreen';
import {
  apiClaimMail,
  apiClaimQuest,
  apiReportBattle,
  apiStartBattle,
} from './game/apiClient';
import {
  applyRewardToProfile,
  creditOrichalcum,
  incrementQuestProgress,
  regenerateTickets,
} from './game/economy';
import { soundFx } from './game/sound';
import { applyDailyResetIfNeeded, loadProfile, saveProfile } from './game/storage';
import { preloadCoreGameAssets } from './game/assetPreloader';
import type { GameScreen, GameStateAttr, PlayerProfile, WalletSession } from './game/types';
import { logoutWalletSession } from './game/walletClient';

const LobbyScreen = lazy(() =>
  import('./components/LobbyScreen').then((m) => ({ default: m.LobbyScreen })),
);
const BattleScreen = lazy(() =>
  import('./components/BattleScreen').then((m) => ({ default: m.BattleScreen })),
);
const ShopScreen = lazy(() =>
  import('./components/ShopExchangeMarket').then((m) => ({ default: m.ShopScreen })),
);
const ExchangeScreen = lazy(() =>
  import('./components/ShopExchangeMarket').then((m) => ({ default: m.ExchangeScreen })),
);
const ArenaScreen = lazy(() =>
  import('./components/ArenaAndRoulette').then((m) => ({ default: m.ArenaScreen })),
);
const RouletteScreen = lazy(() =>
  import('./components/ArenaAndRoulette').then((m) => ({ default: m.RouletteScreen })),
);
const ProfileScreen = lazy(() =>
  import('./components/HubModals').then((m) => ({ default: m.ProfileScreen })),
);
const QuestsScreen = lazy(() =>
  import('./components/HubModals').then((m) => ({ default: m.QuestsScreen })),
);
const SlimeUpgradeScreen = lazy(() =>
  import('./components/HubModals').then((m) => ({ default: m.SlimeUpgradeScreen })),
);
const LobbyModalOverlay = lazy(() =>
  import('./components/HubModals').then((m) => ({ default: m.LobbyModalOverlay })),
);
const AdminPanel = lazy(() =>
  import('./components/admin/AdminPanel').then((m) => ({ default: m.AdminPanel })),
);
const PromoAdScreen = lazy(() =>
  import('./components/PromoAdScreen').then((m) => ({ default: m.PromoAdScreen })),
);
const PromoFeatureAdScreen = lazy(() =>
  import('./components/PromoFeatureAdScreen').then((m) => ({ default: m.PromoFeatureAdScreen })),
);

const ScreenLoadingFallback = () => (
  <div className="min-h-screen bg-[#090e2b] text-amber-300 flex items-center justify-center font-display text-sm tracking-wide">
    Loading Bastion...
  </div>
);

function shouldAutostart(): boolean {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

function getInitialPromoMode(): 'gameplay' | 'features' | null {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return null;
  const ad = new URLSearchParams(window.location.search).get('ad');
  if (ad === '1') return 'gameplay';
  if (ad === '2') return 'features';
  return null;
}

function isInitialAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname.startsWith('/admin') ||
    new URLSearchParams(window.location.search).get('admin') === '1'
  );
}

export default function App() {
  const [adminRoute, setAdminRoute] = useState<boolean>(() => isInitialAdminRoute());
  const [maintenance, setMaintenance] = useState<{ active: boolean; message: string }>({
    active: false,
    message: '',
  });
  // Wallet auth token & session live strictly in React memory (never persisted to localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [walletSession, setWalletSession] = useState<WalletSession | null>(null);

  const [profile, setProfile] = useState<PlayerProfile>(() => {
    const loaded = loadProfile();
    soundFx.enabled = loaded.settings.sfxEnabled;
    soundFx.volume = (loaded.settings.sfxVolume ?? 85) / 100;
    return loaded;
  });

  const [promoMode, setPromoMode] = useState<'gameplay' | 'features' | null>(() =>
    getInitialPromoMode(),
  );
  const [screen, setScreen] = useState<GameScreen>(() =>
    shouldAutostart() ? 'battle' : 'lobby',
  );
  const [lobbyModal, setLobbyModal] = useState<'announcements' | 'mail' | 'settings' | null>(
    null,
  );
  const [battleRunId, setBattleRunId] = useState(1);

  const activeWalletAddr = walletSession?.address;

  // Auto-save profile scoped to connected wallet address whenever it changes
  useEffect(() => {
    saveProfile(profile, activeWalletAddr);
    soundFx.enabled = profile.settings.sfxEnabled;
    soundFx.volume = (profile.settings.sfxVolume ?? 85) / 100;
  }, [profile, activeWalletAddr]);

  // Sync ONLY client-editable preferences (nickname, avatar, deck, settings) when actually changed,
  // avoiding redundant Vercel serverless invocations on server-authoritative updates & ticket ticks.
  const clientPrefsSnapshot = JSON.stringify({
    n: profile.nickname,
    a: profile.avatarSlimeId,
    d: profile.equippedDeckIds,
    s: profile.settings,
  });
  const lastSyncedPrefsRef = useRef<string | null>(null);

  useEffect(() => {
    if (!authToken || !walletSession) {
      lastSyncedPrefsRef.current = null;
      return;
    }
    if (lastSyncedPrefsRef.current === null) {
      lastSyncedPrefsRef.current = clientPrefsSnapshot;
      return;
    }
    if (lastSyncedPrefsRef.current === clientPrefsSnapshot) {
      return;
    }
    const id = window.setTimeout(() => {
      lastSyncedPrefsRef.current = clientPrefsSnapshot;
      void fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          profile: {
            nickname: profile.nickname,
            avatarSlimeId: profile.avatarSlimeId,
            equippedDeckIds: profile.equippedDeckIds,
            settings: profile.settings,
          },
        }),
      }).catch(() => {});
    }, 1200);
    return () => window.clearTimeout(id);
  }, [clientPrefsSnapshot, authToken, walletSession, profile.nickname, profile.avatarSlimeId, profile.equippedDeckIds, profile.settings]);

  // Fetch public LiveOps config (maintenance mode, etc.)
  useEffect(() => {
    void fetch('/api/config/public')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg: { liveops?: { maintenanceMode?: boolean; maintenanceMessage?: string } } | null) => {
        if (cfg?.liveops?.maintenanceMode) {
          setMaintenance({
            active: true,
            message: cfg.liveops.maintenanceMessage || 'Server under maintenance.',
          });
        } else {
          setMaintenance({ active: false, message: '' });
        }
      })
      .catch(() => {});
  }, [adminRoute]);

  // Background ticket regeneration & daily reset check (every 5s, zero global 1s re-renders)
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setProfile((prev) => {
        const daily = applyDailyResetIfNeeded(prev, now);
        const regened = regenerateTickets(daily, now);
        return regened === prev ? prev : regened;
      });
    }, 5000);
    return () => window.clearInterval(id);
  }, []);

  // Preload all game screen chunks & decode core backgrounds/slimes right after login (and Lobby on initial mount)
  useEffect(() => {
    const idleTimer = window.setTimeout(() => {
      preloadCoreGameAssets(profile);
      void import('./components/LobbyScreen');
      if (walletSession) {
        void import('./components/ShopExchangeMarket');
        void import('./components/ArenaAndRoulette');
        void import('./components/HubModals');
        void import('./components/BattleScreen');
      }
    }, 80);
    return () => window.clearTimeout(idleTimer);
  }, [walletSession, profile]);

  const setBodyStateAttr = useCallback((stateAttr: GameStateAttr) => {
    document.body.dataset.state = stateAttr;
  }, []);

  // Keep body data-state synced when outside battle
  useEffect(() => {
    if (!walletSession && !shouldAutostart() && !promoMode) {
      setBodyStateAttr('title');
      return;
    }
    if (screen !== 'battle') {
      setBodyStateAttr('title');
    }
  }, [walletSession, promoMode, screen, setBodyStateAttr]);

  const handleWalletAuthenticated = useCallback(
    ({
      token,
      session,
      profile: serverProfile,
    }: {
      token: string;
      session: WalletSession;
      profile?: PlayerProfile;
    }) => {
      const loaded = serverProfile ?? loadProfile(Date.now(), session.address);
      const initialProfile = { ...loaded, walletAddress: session.address };
      setAuthToken(token);
      setWalletSession(session);
      setProfile(initialProfile);
      setScreen('lobby');
      setLobbyModal(null);

      // Sync with Supabase/server profile if exists
      void fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ profile: initialProfile }),
      }).catch(() => {});
    },
    [],
  );

  const handleDisconnectWallet = useCallback(() => {
    const currentToken = authToken;
    setAuthToken(null);
    setWalletSession(null);
    setLobbyModal(null);
    setScreen('lobby');
    void logoutWalletSession(currentToken);
  }, [authToken]);

  const handleStartBattle = useCallback(() => {
    if (profile.tickets < 1) return;
    if (authToken) {
      void apiStartBattle(authToken)
        .then((res) => {
          soundFx.playPop();
          setProfile(res.profile);
          setBattleRunId((n) => n + 1);
          setScreen('battle');
          setBodyStateAttr('playing');
        })
        .catch(() => {
          soundFx.playError();
        });
      return;
    }
    setProfile((prev) => {
      if (prev.tickets < 1) return prev;
      soundFx.playPop();
      const now = Date.now();
      const wasFull = prev.tickets >= prev.maxTickets;
      return {
        ...prev,
        tickets: prev.tickets - 1,
        lastTicketUpdateMs: wasFull ? now : prev.lastTicketUpdateMs,
      };
    });
    setBattleRunId((n) => n + 1);
    setScreen('battle');
    setBodyStateAttr('playing');
  }, [authToken, profile.tickets, setBodyStateAttr]);

  // Allow Enter or Space on Lobby to launch INFINITE battle when signed in and no modal is open
  useEffect(() => {
    if (!walletSession || screen !== 'lobby' || lobbyModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        if (profile.tickets >= 1) {
          handleStartBattle();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [walletSession, screen, lobbyModal, profile.tickets, handleStartBattle]);

  const handleRestartBattle = useCallback((): boolean => {
    if (profile.tickets < 1) return false;
    setProfile((prev) => {
      const now = Date.now();
      const wasFull = prev.tickets >= prev.maxTickets;
      return {
        ...prev,
        tickets: prev.tickets - 1,
        lastTicketUpdateMs: wasFull ? now : prev.lastTicketUpdateMs,
      };
    });
    setBattleRunId((n) => n + 1);
    setBodyStateAttr('playing');
    return true;
  }, [profile.tickets, setBodyStateAttr]);

  const handleFinishBattle = useCallback(
    (summary: {
      roundsSurvived: number;
      kills: number;
      orichalcumEarned: number;
      summonsUsed: number;
      mergesDone: number;
    }) => {
      if (authToken) {
        void apiReportBattle(authToken, {
          roundReached: summary.roundsSurvived,
          kills: summary.kills,
          summonsUsed: summary.summonsUsed,
          mergesDone: summary.mergesDone,
          orichalcumEarned: summary.orichalcumEarned,
          durationSec: Math.max(10, summary.roundsSurvived * 15),
        })
          .then((res) => {
            if (res.profile) setProfile(res.profile);
          })
          .catch(() => {});
        return;
      }

      setProfile((prev) => {
        let quests = incrementQuestProgress(prev.quests, 'kills', summary.kills);
        quests = incrementQuestProgress(quests, 'summons', summary.summonsUsed);
        quests = incrementQuestProgress(quests, 'merges', summary.mergesDone);
        quests = quests.map((q) =>
          q.type === 'rounds'
            ? { ...q, progress: Math.min(q.target, Math.max(q.progress, summary.roundsSurvived)) }
            : q,
        );

        const withOri = creditOrichalcum(prev, summary.orichalcumEarned);
        return {
          ...withOri,
          bestRound: Math.max(prev.bestRound, summary.roundsSurvived),
          totalKills: prev.totalKills + summary.kills,
          totalBattles: prev.totalBattles + 1,
          totalMerges: prev.totalMerges + summary.mergesDone,
          quests,
        };
      });
    },
    [authToken],
  );

  const handleClaimQuest = useCallback(
    (questId: string) => {
      if (authToken) {
        void apiClaimQuest(authToken, questId)
          .then((res) => setProfile(res.profile))
          .catch(() => {});
        return;
      }
      const now = Date.now();
      setProfile((prev) => {
        const q = prev.quests.find((item) => item.id === questId);
        if (!q || q.claimed || q.progress < q.target) return prev;
        const rewarded = applyRewardToProfile(prev, q.rewardType, q.rewardAmount, now);
        return {
          ...rewarded,
          quests: prev.quests.map((item) =>
            item.id === questId ? { ...item, claimed: true } : item,
          ),
        };
      });
    },
    [authToken],
  );

  const handleClaimMail = useCallback(
    (mailId: string) => {
      if (authToken) {
        void apiClaimMail(authToken, mailId)
          .then((res) => setProfile(res.profile))
          .catch(() => {});
        return;
      }
      const now = Date.now();
      setProfile((prev) => {
        const item = prev.mail.find((m) => m.id === mailId);
        if (!item || item.claimed || !item.rewardType || !item.rewardAmount) return prev;
        const rewarded = applyRewardToProfile(prev, item.rewardType, item.rewardAmount, now);
        return {
          ...rewarded,
          mail: prev.mail.map((m) => (m.id === mailId ? { ...m, claimed: true } : m)),
        };
      });
    },
    [authToken],
  );

  const openAdminPanel = useCallback(() => {
    window.history.pushState(null, '', '/admin');
    setAdminRoute(true);
  }, []);

  const exitAdminPanel = useCallback(() => {
    window.history.pushState(null, '', '/');
    setAdminRoute(false);
  }, []);

  if (adminRoute) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#070b1d] text-white flex items-center justify-center text-sm font-bold">Loading Admin Console...</div>}>
        <AdminPanel walletToken={authToken} onExitAdmin={exitAdminPanel} />
      </Suspense>
    );
  }

  const renderGameView = () => {
    if (maintenance.active) {
      return (
        <div className="min-h-screen bg-[#070b1d] text-white flex items-center justify-center p-4 text-center">
          <div className="max-w-md rounded-3xl bg-slate-900 border border-amber-400/40 p-6 space-y-4">
            <h1 className="font-display text-xl font-black text-amber-300">Server Maintenance</h1>
            <p className="text-sm text-slate-300">{maintenance.message}</p>
            <button
              type="button"
              onClick={openAdminPanel}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-xs font-black text-white cursor-pointer"
            >
              Admin Console
            </button>
          </div>
        </div>
      );
    }

    if (promoMode === 'gameplay') {
      return (
        <Suspense fallback={null}>
          <PromoAdScreen
            onSwitchToAd2={() => setPromoMode('features')}
            onExitToGame={() => {
              setPromoMode(null);
              setScreen('lobby');
            }}
          />
        </Suspense>
      );
    }

    if (promoMode === 'features') {
      return (
        <Suspense fallback={null}>
          <PromoFeatureAdScreen
            onSwitchToAd1={() => setPromoMode('gameplay')}
            onExitToGame={() => {
              setPromoMode(null);
              setScreen('lobby');
            }}
          />
        </Suspense>
      );
    }

    if (!walletSession && !shouldAutostart()) {
      return <WalletLoginScreen onAuthenticated={handleWalletAuthenticated} onOpenAdmin={openAdminPanel} />;
    }

    if (screen === 'battle') {
      return (
        <BattleScreen
          key={battleRunId}
          profile={profile}
          onFinishBattle={handleFinishBattle}
          onRestartBattle={handleRestartBattle}
          onExitToLobby={() => setScreen('lobby')}
          onStateAttrChange={setBodyStateAttr}
        />
      );
    }

    return (
      <>
        <div className={screen === 'lobby' ? undefined : 'hidden'}>
          <LobbyScreen
            profile={profile}
            onStartBattle={handleStartBattle}
            onNavigate={setScreen}
            onOpenModal={setLobbyModal}
          />
        </div>

        {screen === 'shop' && (
          <ShopScreen
            profile={profile}
            authToken={authToken}
            onUpdateProfile={setProfile}
            onBack={() => setScreen('lobby')}
            onOpenGacha={() => setScreen('roulette')}
          />
        )}

        {screen === 'exchange' && (
          <ExchangeScreen
            profile={profile}
            authToken={authToken}
            onUpdateProfile={setProfile}
            onBack={() => setScreen('lobby')}
          />
        )}

        {screen === 'arena' && (
          <ArenaScreen
            profile={profile}
            authToken={authToken}
            onUpdateProfile={setProfile}
            onBack={() => setScreen('lobby')}
            onNavigate={setScreen}
          />
        )}

        {screen === 'roulette' && (
          <RouletteScreen
            profile={profile}
            authToken={authToken}
            onUpdateProfile={setProfile}
            onBack={() => setScreen('lobby')}
          />
        )}

        {screen === 'quests' && (
          <QuestsScreen
            profile={profile}
            onClaimQuest={handleClaimQuest}
            onBack={() => setScreen('lobby')}
          />
        )}

        {screen === 'profile' && (
          <ProfileScreen
            profile={profile}
            authToken={authToken}
            walletSession={walletSession}
            onUpdateProfile={setProfile}
            onDisconnectWallet={handleDisconnectWallet}
            onBack={() => setScreen('lobby')}
          />
        )}

        {screen === 'upgrade' && (
          <SlimeUpgradeScreen
            profile={profile}
            authToken={authToken}
            onUpdateProfile={setProfile}
            onBack={() => setScreen('lobby')}
            onOpenGacha={() => setScreen('roulette')}
          />
        )}

        {lobbyModal && screen === 'lobby' && (
          <LobbyModalOverlay
            modal={lobbyModal}
            profile={profile}
            onUpdateProfile={setProfile}
            onClaimMail={handleClaimMail}
            onClose={() => setLobbyModal(null)}
          />
        )}
      </>
    );
  };

  return (
    <>
      <MobileLandscapeGuard />
      <Suspense fallback={<ScreenLoadingFallback />}>{renderGameView()}</Suspense>
    </>
  );
}
