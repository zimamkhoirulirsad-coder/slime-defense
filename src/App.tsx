import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ArenaScreen, RouletteScreen } from './components/ArenaAndRoulette';
import { BattleScreen } from './components/BattleScreen';
import { GuildScreen, LobbyModalOverlay, ProfileScreen, QuestsScreen } from './components/HubModals';
import { LobbyScreen } from './components/LobbyScreen';
import { MobileLandscapeGuard } from './components/MobileLandscapeGuard';
import { ExchangeScreen, ShopScreen } from './components/ShopExchangeMarket';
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
import type { GameScreen, GameStateAttr, PlayerProfile, WalletSession } from './game/types';
import {
  isLocalDevHost,
  logoutWalletSession,
  signInAsLocalAdmin,
} from './game/walletClient';

const AdminPanel = lazy(() =>
  import('./components/admin/AdminPanel').then((m) => ({ default: m.AdminPanel })),
);
const PromoAdScreen = lazy(() =>
  import('./components/PromoAdScreen').then((m) => ({ default: m.PromoAdScreen })),
);
const PromoFeatureAdScreen = lazy(() =>
  import('./components/PromoFeatureAdScreen').then((m) => ({ default: m.PromoFeatureAdScreen })),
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
  const [localAdminBooting, setLocalAdminBooting] = useState<boolean>(
    () =>
      !isInitialAdminRoute() &&
      !shouldAutostart() &&
      !getInitialPromoMode() &&
      isLocalDevHost(),
  );
  const localAdminAttemptedRef = useRef(false);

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
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [battleRunId, setBattleRunId] = useState(1);

  const screenRef = useRef(screen);
  screenRef.current = screen;
  const promoModeRef = useRef(promoMode);
  promoModeRef.current = promoMode;
  const activeWalletAddr = walletSession?.address;

  // Auto-save profile scoped to connected wallet address whenever it changes
  useEffect(() => {
    saveProfile(profile, activeWalletAddr);
    soundFx.enabled = profile.settings.sfxEnabled;
    soundFx.volume = (profile.settings.sfxVolume ?? 85) / 100;
  }, [profile, activeWalletAddr]);

  // Sync profile to Supabase / backend when signed in (debounced 600ms)
  useEffect(() => {
    if (!authToken || !walletSession) return;
    const id = window.setTimeout(() => {
      void fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ profile }),
      }).catch(() => {});
    }, 600);
    return () => window.clearTimeout(id);
  }, [profile, authToken, walletSession]);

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

  // Ticket regeneration & daily reset ticker (1s)
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      if (screenRef.current === 'lobby' && !promoModeRef.current) {
        setNowMs(now);
      }
      setProfile((prev) => {
        const daily = applyDailyResetIfNeeded(prev, now);
        const regened = regenerateTickets(daily, now);
        return regened === prev ? prev : regened;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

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

  // Auto-enter as Local Admin when running locally (localhost / 127.0.0.1)
  useEffect(() => {
    if (localAdminAttemptedRef.current) return;
    if (!localAdminBooting || walletSession || adminRoute || promoMode || shouldAutostart()) {
      setLocalAdminBooting(false);
      return;
    }
    localAdminAttemptedRef.current = true;
    signInAsLocalAdmin()
      .then((res) => {
        handleWalletAuthenticated(res);
      })
      .catch(() => {
        // Fallback to standard WalletLoginScreen if local-admin endpoint is disabled
      })
      .finally(() => {
        setLocalAdminBooting(false);
      });
  }, [localAdminBooting, walletSession, adminRoute, promoMode, handleWalletAuthenticated]);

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
      if (localAdminBooting) {
        return (
          <div className="min-h-screen bg-[#090e2b] text-white flex items-center justify-center p-4">
            <div className="text-center space-y-2">
              <div className="font-display text-lg font-bold text-amber-300">Slime Defense</div>
              <div className="text-xs text-slate-300">Entering as Local Admin...</div>
            </div>
          </div>
        );
      }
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

    if (screen === 'shop') {
      return (
        <ShopScreen
          profile={profile}
          authToken={authToken}
          onUpdateProfile={setProfile}
          onBack={() => setScreen('lobby')}
          onOpenGacha={() => setScreen('roulette')}
        />
      );
    }

    if (screen === 'exchange') {
      return (
        <ExchangeScreen
          profile={profile}
          authToken={authToken}
          onUpdateProfile={setProfile}
          onBack={() => setScreen('lobby')}
        />
      );
    }

    if (screen === 'arena') {
      return (
        <ArenaScreen
          profile={profile}
          authToken={authToken}
          onUpdateProfile={setProfile}
          onBack={() => setScreen('lobby')}
          onNavigate={setScreen}
        />
      );
    }

    if (screen === 'guild') {
      return (
        <GuildScreen
          profile={profile}
          authToken={authToken}
          onUpdateProfile={setProfile}
          onBack={() => setScreen('lobby')}
        />
      );
    }

    if (screen === 'roulette') {
      return (
        <RouletteScreen
          profile={profile}
          authToken={authToken}
          onUpdateProfile={setProfile}
          onBack={() => setScreen('lobby')}
        />
      );
    }

    if (screen === 'quests') {
      return (
        <QuestsScreen
          profile={profile}
          onClaimQuest={handleClaimQuest}
          onBack={() => setScreen('lobby')}
        />
      );
    }

    if (screen === 'profile') {
      return (
        <ProfileScreen
          profile={profile}
          authToken={authToken}
          walletSession={walletSession}
          onUpdateProfile={setProfile}
          onDisconnectWallet={handleDisconnectWallet}
          onBack={() => setScreen('lobby')}
        />
      );
    }

    return (
      <>
        <LobbyScreen
          profile={profile}
          nowMs={nowMs}
          onStartBattle={handleStartBattle}
          onNavigate={setScreen}
          onOpenModal={setLobbyModal}
        />
        {lobbyModal && (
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
      {renderGameView()}
    </>
  );
}
