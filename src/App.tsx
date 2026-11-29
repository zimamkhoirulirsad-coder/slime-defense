import { useCallback, useEffect, useRef, useState } from 'react';
import { ArenaScreen, RouletteScreen } from './components/ArenaAndRoulette';
import { BattleScreen } from './components/BattleScreen';
import { LobbyModalOverlay, ProfileScreen, QuestsScreen } from './components/HubModals';
import { LobbyScreen } from './components/LobbyScreen';
import { PromoAdScreen } from './components/PromoAdScreen';
import { PromoFeatureAdScreen } from './components/PromoFeatureAdScreen';
import { ExchangeScreen, ShopScreen } from './components/ShopExchangeMarket';
import { WalletLoginScreen } from './components/WalletLoginScreen';
import {
  applyRewardToProfile,
  creditOrichalcum,
  incrementQuestProgress,
  regenerateTickets,
} from './game/economy';
import { soundFx } from './game/sound';
import { applyDailyResetIfNeeded, loadProfile, saveProfile } from './game/storage';
import type { GameScreen, GameStateAttr, PlayerProfile, WalletSession } from './game/types';
import { logoutWalletSession } from './game/walletClient';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

function getInitialPromoMode(): 'gameplay' | 'features' | null {
  if (typeof window === 'undefined') return null;
  const ad = new URLSearchParams(window.location.search).get('ad');
  if (ad === '1') return 'gameplay';
  if (ad === '2') return 'features';
  return null;
}

export default function App() {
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
    ({ token, session }: { token: string; session: WalletSession }) => {
      const loaded = loadProfile(Date.now(), session.address);
      setAuthToken(token);
      setWalletSession(session);
      setProfile({ ...loaded, walletAddress: session.address });
      setScreen('lobby');
      setLobbyModal(null);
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
  }, [setBodyStateAttr]);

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
    [],
  );

  const handleClaimQuest = useCallback((questId: string) => {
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
  }, []);

  const handleClaimMail = useCallback((mailId: string) => {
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
  }, []);

  if (promoMode === 'gameplay') {
    return (
      <PromoAdScreen
        onSwitchToAd2={() => setPromoMode('features')}
        onExitToGame={() => {
          setPromoMode(null);
          setScreen('lobby');
        }}
      />
    );
  }

  if (promoMode === 'features') {
    return (
      <PromoFeatureAdScreen
        onSwitchToAd1={() => setPromoMode('gameplay')}
        onExitToGame={() => {
          setPromoMode(null);
          setScreen('lobby');
        }}
      />
    );
  }

  if (!walletSession && !shouldAutostart()) {
    return <WalletLoginScreen onAuthenticated={handleWalletAuthenticated} />;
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
        onUpdateProfile={setProfile}
        onBack={() => setScreen('lobby')}
      />
    );
  }

  if (screen === 'exchange') {
    return (
      <ExchangeScreen
        profile={profile}
        onUpdateProfile={setProfile}
        onBack={() => setScreen('lobby')}
      />
    );
  }

  if (screen === 'arena') {
    return (
      <ArenaScreen
        profile={profile}
        onUpdateProfile={setProfile}
        onBack={() => setScreen('lobby')}
      />
    );
  }

  if (screen === 'roulette') {
    return (
      <RouletteScreen
        profile={profile}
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
}
