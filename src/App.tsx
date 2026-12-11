import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Zap,
  Snowflake,
  Eye,
  Sparkles,
  Trophy,
  Gift,
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  Clock,
  Flame,
  Crosshair,
  Award,
  HelpCircle,
  X,
  Shield,
  Droplets,
  Magnet,
  Rocket,
  Users,
  Copy,
  Check,
  Skull,
  Swords,
  Coins,
  Hammer,
  Music,
  ScrollText,
  Smartphone,
  Crown,
  Gem,
  History,
  BookOpen,
  Grid3X3,
} from 'lucide-react';
import {
  ArenaMode,
  BingoCell,
  BingoPattern,
  CalledBall,
  CampaignBoss,
  ClanEmblemId,
  ClanWarState,
  DailyQuestMetric,
  DailyRewardDay,
  DaubStampId,
  FloatingScore,
  GamePhase,
  MatchHistoryEntry,
  ParticleBurstEvent,
  PlayerProfile,
  PowerUpId,
  RelicId,
  RivalState,
  SkillChallenge,
} from './types/game';
import {
  ARENA_MODES,
  AVATARS,
  CAMPAIGN_BOSSES,
  CLAN_EMBLEMS,
  DAUB_STAMPS,
  DEFAULT_PLAYER_STATS,
  MAX_RELIC_LEVEL,
  MYTHIC_RELICS,
  POWERUP_CATALOG,
  RIVAL_POOL,
  advanceDailyQuests,
  blessTreasureCells,
  cloneCard,
  detectCompletedPatterns,
  ensureDailyQuests,
  generateBallDeck,
  generateBingoCard,
  getActiveRelicBonuses,
  getDailyKingdomBlessing,
  getLeagueInfo,
  getNearBingoCellKeys,
  getNobilityRank,
  getRelicLevel,
  getRelicStatsAtLevel,
  getRelicUpgradeCost,
  getTodayDateString,
  isNearBingo,
  loadPlayerProfile,
  savePlayerProfile,
} from './utils/bingoEngine';
import { soundEngine } from './utils/sound';
import { haptics } from './utils/haptics';
import { GAME_ASSETS } from './utils/visualAssets';
import { ParticleCanvas } from './components/ParticleCanvas';
import { VictoryCelebrationCanvas } from './components/VictoryCelebrationCanvas';
import { BingoCard } from './components/BingoCard';
import { RoyalEmblem } from './components/RoyalEmblem';
import royalHall from './assets/royal-painted/hall.webp';
import paintedClassic from './assets/royal-painted/classic.webp';
import paintedMirror from './assets/royal-painted/mirror.webp';
import paintedTurbo from './assets/royal-painted/turbo.webp';
import royalCrest from './assets/royal-lobby/crest.svg';
import './royal-lobby.css';
import './royal-ui02.css';
import './royal-combat03.css';
import './royal-champions05.css';
import './royal-painted09.css';
import { RoyalChampionArt } from './components/RoyalChampionArt';
import { RoyalBattleStandard, RoyalSpellArt, RoyalBingoPatterns } from './components/RoyalCombatArt';
import { RoyalClanEmblem } from './components/RoyalClanEmblem';
import { BingoBall3D } from './components/BingoBall3D';
import { NextBallLinearBar, NextBallProgressRing } from './components/NextBallCountdown';
import { RivalPanel } from './components/RivalPanel';
import { LeaderboardModal } from './components/LeaderboardModal';
import { DailyRewardsModal } from './components/DailyRewardsModal';
import { DailyQuestsModal } from './components/DailyQuestsModal';
import { ClanModal } from './components/ClanModal';
import { CampaignModal } from './components/CampaignModal';
import { RoyalChronicleModal } from './components/RoyalChronicleModal';
import { SplashScreen } from './components/SplashScreen';
import { TutorialModal } from './components/TutorialModal';
import { CalledBallsBoardModal } from './components/CalledBallsBoardModal';

const TUTORIAL_DONE_KEY = 'bingo_kings_tutorial_done';

interface RoundSummary {
  won: boolean;
  draw: boolean;
  playerScore: number;
  rivalScore: number;
  rivalName: string;
  patternsClaimed: BingoPattern[];
  perfectDaubs: number;
  maxCombo: number;
  trophyDelta: number;
  coinsEarned: number;
  xpEarned: number;
  endedByBlackout: boolean;
  wasPvp: boolean;
  clanWarPointsEarned?: number;
  clanTag?: string;
  treasureGoldEarned?: number;
  bossClearedName?: string;
}

interface CursedAlert {
  number: number;
  letter: string;
  cardIndex: number;
  expiresAt: number;
}

const POWERUP_ICONS: Record<PowerUpId, React.ReactNode> = {
  wild: <Sparkles className="w-4 h-4 text-amber-400" />,
  scan: <Eye className="w-4 h-4 text-sky-400" />,
  magnet: <Magnet className="w-4 h-4 text-violet-400" />,
  double: <Flame className="w-4 h-4 text-emerald-400" />,
  freeze: <Snowflake className="w-4 h-4 text-cyan-300" />,
  ink: <Droplets className="w-4 h-4 text-indigo-300" />,
  shield: <Shield className="w-4 h-4 text-teal-300" />,
  overdrive: <Rocket className="w-4 h-4 text-rose-400" />,
};

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadPlayerProfile());
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() =>
    soundEngine.isMusicEnabled()
  );
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() => haptics.isEnabled());
  const [showSplash, setShowSplash] = useState<boolean>(true);

  // Modals
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showDailyRewards, setShowDailyRewards] = useState(false);
  const [showQuestsModal, setShowQuestsModal] = useState(false);
  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [showChronicleModal, setShowChronicleModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showTutorialModal, setShowTutorialModal] = useState(false);
  const [showCalledBoardModal, setShowCalledBoardModal] = useState(false);
  const [showClansModal, setShowClansModal] = useState(false);

  const handleEnterFromSplash = useCallback(() => {
    setShowSplash(false);
    try {
      if (localStorage.getItem(TUTORIAL_DONE_KEY) !== '1') {
        setShowTutorialModal(true);
      }
    } catch {
      setShowTutorialModal(true);
    }
  }, []);

  const handleCloseTutorial = useCallback(() => {
    try {
      localStorage.setItem(TUTORIAL_DONE_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setShowTutorialModal(false);
  }, []);

  // Medieval Clans & Weekly Clan War State
  const [clansLoading, setClansLoading] = useState(true);
  const [clanWarState, setClanWarState] = useState<ClanWarState>({
    weekLabel: 'Guerra de la Corona',
    endsAtMs: Date.now() + 5 * 86400000,
    playerClanId: null,
    clans: [],
  });

  // Lobby & Matchmaking config
  const [arenaMode, setArenaMode] = useState<ArenaMode>('classic');
  const [cardCount, setCardCount] = useState<1 | 2>(() =>
    profile.preferredCardCount === 2 ? 2 : 1
  );
  const [useTurboStart, setUseTurboStart] = useState(false);
  const [activeBoss, setActiveBoss] = useState<CampaignBoss | null>(null);
  const [lobbySection, setLobbySection] = useState<'arena' | 'grimoire' | 'relics'>('arena');
  const [joinCodeInput, setJoinCodeInput] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').toUpperCase().slice(0, 6);
  });
  const [pvpRoomCode, setPvpRoomCode] = useState<string | null>(null);
  const [pvpStatusMsg, setPvpStatusMsg] = useState<string>('');
  const [pvpError, setPvpError] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Game State Machine
  const [phase, setPhase] = useState<GamePhase>('LOBBY');
  const [isPvpMatch, setIsPvpMatch] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Active Match State (supports 1 or 2 cards)
  const [playerCards, setPlayerCards] = useState<BingoCell[][][]>(() => [
    generateBingoCard(),
  ]);
  const [activeCardIndex, setActiveCardIndex] = useState<number>(0);
  const [matchBallIntervalMs, setMatchBallIntervalMs] = useState<number>(
    ARENA_MODES.classic.ballIntervalMs
  );
  const [ballDeck, setBallDeck] = useState<CalledBall[]>([]);
  const [calledBalls, setCalledBalls] = useState<CalledBall[]>([]);
  const [timeLeftSec, setTimeLeftSec] = useState<number>(90);
  const [score, setScore] = useState<number>(0);
  const [energy, setEnergy] = useState<number>(30);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [perfectDaubs, setPerfectDaubs] = useState<number>(0);
  const [matchDaubsCount, setMatchDaubsCount] = useState<number>(0);
  const [matchTreasuresFound, setMatchTreasuresFound] = useState<number>(0);
  const [matchTreasureGold, setMatchTreasureGold] = useState<number>(0);
  const [claimedPatterns, setClaimedPatterns] = useState<BingoPattern[]>([]);
  const [wildMode, setWildMode] = useState<boolean>(false);
  const [scanUntil, setScanUntil] = useState<number>(0);
  const [doubleUntil, setDoubleUntil] = useState<number>(0);
  const [shieldUntil, setShieldUntil] = useState<number>(0);
  const [lockedUntil, setLockedUntil] = useState<number>(0);
  const [activeSkill, setActiveSkill] = useState<SkillChallenge | null>(null);
  const [cursedAlert, setCursedAlert] = useState<CursedAlert | null>(null);
  const [attackToast, setAttackToast] = useState<string | null>(null);
  const [playerReaction, setPlayerReaction] = useState<string | null>(null);
  const [rivalReaction, setRivalReaction] = useState<string | null>(null);
  const [rival, setRival] = useState<RivalState | null>(null);
  const [roundSummary, setRoundSummary] = useState<RoundSummary | null>(null);

  // Visual FX
  const [particles, setParticles] = useState<ParticleBurstEvent[]>([]);
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);
  const [bingoBurstKey, setBingoBurstKey] = useState<number>(0);
  const [castingSpellId, setCastingSpellId] = useState<PowerUpId | null>(null);

  // Refs
  const wsRef = useRef<WebSocket | null>(null);
  const pvpConnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextIdRef = useRef<number>(1);
  const deckIndexRef = useRef<number>(0);
  const rivalClaimedIdsRef = useRef<Set<string>>(new Set());
  const matchEndedRef = useRef<boolean>(false);
  const goldenHourNotifiedRef = useRef<boolean>(false);
  const cardCountRef = useRef<1 | 2>(cardCount);
  cardCountRef.current = cardCount;
  const latestMatchRef = useRef({
    score: 0,
    rival: null as RivalState | null,
    claimedPatterns: [] as BingoPattern[],
    perfectDaubs: 0,
    maxCombo: 0,
    isPvpMatch: false,
    shieldUntil: 0,
  });

  latestMatchRef.current = {
    score,
    rival,
    claimedPatterns,
    perfectDaubs,
    maxCombo,
    isPvpMatch,
    shieldUntil,
  };

  const todayStr = getTodayDateString();
  const hasUnclaimedDaily = profile.lastClaimDate !== todayStr;
  const activeArena = ARENA_MODES[arenaMode];
  const dailyBlessing = useMemo(() => getDailyKingdomBlessing(todayStr), [todayStr]);
  const equippedRelicIds = useMemo<RelicId[]>(
    () =>
      profile.equippedRelics && profile.equippedRelics.length > 0
        ? profile.equippedRelics
        : ['chalice', 'crown'],
    [profile.equippedRelics]
  );
  const relicBonuses = useMemo(
    () => getActiveRelicBonuses(equippedRelicIds, profile.relicLevels),
    [equippedRelicIds, profile.relicLevels]
  );
  const effectiveManaSpeedMult =
    relicBonuses.manaSpeedMult * dailyBlessing.manaSpeedMult;
  const effectivePassiveMana =
    relicBonuses.passiveManaPerSec + dailyBlessing.passiveManaPerSec;
  const effectiveScoreMult =
    relicBonuses.scoreBonusMult * dailyBlessing.scoreMult;
  const effectivePerfectBonusMs =
    relicBonuses.perfectWindowBonusMs + dailyBlessing.perfectWindowBonusMs;
  const effectiveBingoMult =
    relicBonuses.bingoBonusMult * dailyBlessing.bingoMult;
  const effectiveStartMana =
    relicBonuses.startManaBonus +
    dailyBlessing.startManaBonus +
    (activeBoss?.startManaBonus ?? 0);
  const effectiveGoldMult =
    dailyBlessing.goldMult * (activeBoss?.goldMult ?? 1);
  const dailyQuestsState = useMemo(
    () => ensureDailyQuests(profile.dailyQuests, todayStr),
    [profile.dailyQuests, todayStr]
  );
  const readyQuestsCount = useMemo(
    () => dailyQuestsState.quests.filter((q) => !q.claimed && q.progress >= q.target).length,
    [dailyQuestsState]
  );

  const updateProfile = useCallback((updater: (prev: PlayerProfile) => PlayerProfile) => {
    setProfile((prev) => {
      const next = updater(prev);
      savePlayerProfile(next);
      return next;
    });
  }, []);

  const trackQuestProgress = useCallback(
    (increments: Partial<Record<DailyQuestMetric, number>>) => {
      const dateStr = getTodayDateString();
      updateProfile((prev) => ({
        ...prev,
        dailyQuests: advanceDailyQuests(prev.dailyQuests, increments, dateStr),
      }));
    },
    [updateProfile]
  );

  const syncProfileToServer = useCallback((p: PlayerProfile) => {
    fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: p.clientId,
        name: p.name,
        avatarId: p.avatarId,
        trophies: p.trophies,
        bestScore: p.bestScore,
        wins: p.wins,
      }),
    }).catch(() => {});
  }, []);

  const refreshClanWar = useCallback(async () => {
    try {
      const res = await fetch(`/api/clans?clientId=${encodeURIComponent(profile.clientId)}`);
      const data = await res.json();
      if (Array.isArray(data?.clans)) {
        // Reconcile saved localStorage clanId if server restarted
        if (!data.playerClanId && profile.clanId) {
          const exists = data.clans.some((c: { id: string }) => c.id === profile.clanId);
          if (exists) {
            const joinRes = await fetch('/api/clans/join', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                clientId: profile.clientId,
                playerName: profile.name,
                avatarId: profile.avatarId,
                clanId: profile.clanId,
              }),
            });
            const joined = await joinRes.json();
            if (Array.isArray(joined?.clans)) {
              setClanWarState({
                weekLabel: joined.weekLabel,
                endsAtMs: joined.endsAtMs,
                playerClanId: joined.playerClanId,
                clans: joined.clans,
              });
              return;
            }
          }
        }
        setClanWarState({
          weekLabel: data.weekLabel,
          endsAtMs: data.endsAtMs,
          playerClanId: data.playerClanId,
          clans: data.clans,
        });
      }
    } catch {
      // ignore offline
    } finally {
      setClansLoading(false);
    }
  }, [profile.avatarId, profile.clanId, profile.clientId, profile.name]);

  useEffect(() => {
    refreshClanWar();
  }, [refreshClanWar]);

  const handleJoinClan = useCallback(
    async (clanId: string) => {
      const res = await fetch('/api/clans/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: profile.clientId,
          playerName: profile.name,
          avatarId: profile.avatarId,
          clanId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Error al unirse');
      soundEngine.playPowerUp();
      updateProfile((prev) => ({ ...prev, clanId }));
      setClanWarState({
        weekLabel: data.weekLabel,
        endsAtMs: data.endsAtMs,
        playerClanId: data.playerClanId,
        clans: data.clans,
      });
    },
    [profile.avatarId, profile.clientId, profile.name, updateProfile]
  );

  const handleLeaveClan = useCallback(async () => {
    const res = await fetch('/api/clans/leave', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientId: profile.clientId,
        playerName: profile.name,
      }),
    });
    const data = await res.json();
    updateProfile((prev) => ({ ...prev, clanId: null }));
    if (Array.isArray(data?.clans)) {
      setClanWarState({
        weekLabel: data.weekLabel,
        endsAtMs: data.endsAtMs,
        playerClanId: null,
        clans: data.clans,
      });
    }
  }, [profile.clientId, profile.name, updateProfile]);

  const handleCreateClan = useCallback(
    async (payload: {
      name: string;
      tag: string;
      motto: string;
      emblemId: ClanEmblemId;
    }): Promise<boolean> => {
      if (profile.coins < 250) return false;
      try {
        const res = await fetch('/api/clans/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId: profile.clientId,
            playerName: profile.name,
            avatarId: profile.avatarId,
            ...payload,
          }),
        });
        const data = await res.json();
        if (!res.ok) return false;
        soundEngine.playVictory();
        updateProfile((prev) => ({
          ...prev,
          coins: Math.max(0, prev.coins - 250),
          clanId: data.playerClanId,
        }));
        setClanWarState({
          weekLabel: data.weekLabel,
          endsAtMs: data.endsAtMs,
          playerClanId: data.playerClanId,
          clans: data.clans,
        });
        return true;
      } catch {
        return false;
      }
    },
    [profile.avatarId, profile.clientId, profile.coins, profile.name, updateProfile]
  );

  const handleDonateGold = useCallback(
    async (amount: number): Promise<boolean> => {
      const targetClanId = clanWarState.playerClanId || profile.clanId;
      if (!targetClanId || profile.coins < amount) return false;
      try {
        const res = await fetch('/api/clans/donate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId: profile.clientId,
            playerName: profile.name,
            avatarId: profile.avatarId,
            clanId: targetClanId,
            amount,
          }),
        });
        const data = await res.json();
        if (!res.ok) return false;
        soundEngine.playPowerUp();
        updateProfile((prev) => ({
          ...prev,
          coins: Math.max(0, prev.coins - amount),
        }));
        setClanWarState({
          weekLabel: data.weekLabel,
          endsAtMs: data.endsAtMs,
          playerClanId: data.playerClanId,
          clans: data.clans,
        });
        return true;
      } catch {
        return false;
      }
    },
    [clanWarState.playerClanId, profile.avatarId, profile.clanId, profile.clientId, profile.coins, profile.name, updateProfile]
  );

  const spawnParticles = useCallback(
    (x: number, y: number, type: ParticleBurstEvent['type']) => {
      const id = nextIdRef.current++;
      setParticles((prev) => [...prev.slice(-14), { id, x, y, type }]);
    },
    []
  );

  const spawnCellParticles = useCallback(
    (cardIndex: number, row: number, col: number, type: ParticleBurstEvent['type']) => {
      if (typeof document === 'undefined') return;
      const el = document.querySelector(`[data-cell-key="${cardIndex}-${row}-${col}"]`);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      spawnParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, type);
    },
    [spawnParticles]
  );

  const spawnElementParticles = useCallback(
    (
      selector: string,
      fallbackXRatio: number,
      fallbackYRatio: number,
      type: ParticleBurstEvent['type']
    ) => {
      if (typeof window === 'undefined') return;
      const el =
        typeof document !== 'undefined' ? document.querySelector(selector) : null;
      if (el) {
        const rect = el.getBoundingClientRect();
        spawnParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, type);
      } else {
        spawnParticles(
          window.innerWidth * fallbackXRatio,
          window.innerHeight * fallbackYRatio,
          type
        );
      }
    },
    [spawnParticles]
  );

  const spawnFloatingText = useCallback(
    (cardIndex: number, row: number, col: number, text: string, color: string) => {
      const id = nextIdRef.current++;
      setFloatingScores((prev) => [
        ...prev.slice(-10),
        { id, cardIndex, row, col, text, color },
      ]);
      setTimeout(() => {
        setFloatingScores((prev) => prev.filter((f) => f.id !== id));
      }, 780);
    },
    []
  );

  const showToast = useCallback((msg: string) => {
    setAttackToast(msg);
    setTimeout(() => {
      setAttackToast((cur) => (cur === msg ? null : cur));
    }, 2600);
  }, []);

  const calledNumberSet = useMemo(() => {
    const s = new Set<number>();
    for (const b of calledBalls) s.add(b.number);
    return s;
  }, [calledBalls]);

  const allCompletedPatterns = useMemo(() => {
    const isMulti = playerCards.length > 1;
    const list: BingoPattern[] = [];
    playerCards.forEach((card, cardIdx) => {
      const patterns = detectCompletedPatterns(card);
      patterns.forEach((p) => {
        list.push({
          ...p,
          id: `c${cardIdx}-${p.id}`,
          name: isMulti ? `${p.name} (C${cardIdx + 1})` : p.name,
          cardIndex: cardIdx,
        });
      });
    });
    return list;
  }, [playerCards]);

  const unclaimedPatterns = useMemo(() => {
    const claimedSet = new Set(claimedPatterns.map((p) => p.id));
    return allCompletedPatterns.filter((p) => !claimedSet.has(p.id));
  }, [allCompletedPatterns, claimedPatterns]);

  const winningCellKeysPerCard = useMemo(() => {
    return playerCards.map((_, cardIdx) => {
      const keys = new Set<string>();
      for (const p of claimedPatterns) {
        if ((p.cardIndex ?? 0) !== cardIdx) continue;
        for (const [r, c] of p.cells) {
          keys.add(`${r}-${c}`);
        }
      }
      return keys;
    });
  }, [claimedPatterns, playerCards]);

  const softAssistEnabled = profile.softAssistEnabled ?? true;
  const relaxedMode = Boolean(profile.relaxedMode);

  const assistNumberSet = useMemo(() => {
    const s = new Set<number>();
    if (!softAssistEnabled) return s;
    for (let i = 0; i < calledBalls.length; i++) {
      const b = calledBalls[i];
      if (i > 0 || nowMs - b.calledAt >= 3200) {
        s.add(b.number);
      }
    }
    return s;
  }, [calledBalls, nowMs, softAssistEnabled]);

  const unclaimedWinningCellKeysPerCard = useMemo(() => {
    return playerCards.map((_, cardIdx) => {
      const keys = new Set<string>();
      for (const p of unclaimedPatterns) {
        if ((p.cardIndex ?? 0) !== cardIdx) continue;
        for (const [r, c] of p.cells) {
          keys.add(`${r}-${c}`);
        }
      }
      return keys;
    });
  }, [playerCards, unclaimedPatterns]);

  const nearBingoCellKeysPerCard = useMemo(
    () => playerCards.map((card) => getNearBingoCellKeys(card)),
    [playerCards]
  );

  const nearBingoAnyCard = useMemo(
    () => nearBingoCellKeysPerCard.some((s) => s.size > 0),
    [nearBingoCellKeysPerCard]
  );

  // Adaptive medieval soundtrack intensity
  useEffect(() => {
    if (phase !== 'PLAYING') {
      soundEngine.setMusicIntensity('lobby');
    } else if (timeLeftSec <= 20 || nearBingoAnyCard) {
      soundEngine.setMusicIntensity('tension');
    } else {
      soundEngine.setMusicIntensity('battle');
    }
  }, [nearBingoAnyCard, phase, timeLeftSec]);

  useEffect(() => {
    return () => soundEngine.stopAmbientMusic();
  }, []);

  // Apply an incoming counter-attack (ink or freeze) to player's board
  const applyIncomingAttackToPlayer = useCallback(
    (attackType: 'ink' | 'freeze', fromName: string) => {
      const now = Date.now();
      if (now < latestMatchRef.current.shieldUntil) {
        soundEngine.playShieldBlock();
        haptics.spell();
        showToast(`¡Égida de Hierro bloqueó el hechizo de ${fromName}!`);
        if (latestMatchRef.current.isPvpMatch && wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'shield_block', attackType }));
        }
        return;
      }

      soundEngine.playIncomingAttack();
      haptics.incomingAttack();
      if (attackType === 'ink') {
        showToast(`¡${fromName} arrojó Brea Maldita! Toca para limpiar`);
        setPlayerCards((prevCards) => {
          const targetIdx = Math.floor(Math.random() * prevCards.length);
          return prevCards.map((card, idx) => {
            if (idx !== targetIdx) return card;
            const candidates = card
              .flat()
              .filter((c) => !c.isFree && !c.marked && !(c.inkHitsLeft || 0));
            const targets = new Set<string>();
            for (let i = 0; i < Math.min(3, candidates.length); i++) {
              const pick = candidates[Math.floor(Math.random() * candidates.length)];
              targets.add(`${pick.row}-${pick.col}`);
            }
            return card.map((r) =>
              r.map((c) =>
                targets.has(`${c.row}-${c.col}`) ? { ...c, inkHitsLeft: 2 } : c
              )
            );
          });
        });
      } else {
        showToast(`¡${fromName} lanzó Ventisca Rúnica! Toca para romper el hielo`);
        setPlayerCards((prevCards) => {
          const targetIdx = Math.floor(Math.random() * prevCards.length);
          return prevCards.map((card, idx) => {
            if (idx !== targetIdx) return card;
            const candidates = card
              .flat()
              .filter((c) => !c.isFree && !c.marked && !(c.iceHitsLeft || 0));
            const targets = new Set<string>();
            for (let i = 0; i < Math.min(4, candidates.length); i++) {
              const pick = candidates[Math.floor(Math.random() * candidates.length)];
              targets.add(`${pick.row}-${pick.col}`);
            }
            return card.map((r) =>
              r.map((c) =>
                targets.has(`${c.row}-${c.col}`) ? { ...c, iceHitsLeft: 2 } : c
              )
            );
          });
        });
      }
    },
    [showToast]
  );

  // Trigger a skill shot or cursed ball alert when a ball arrives
  const handleNewBallEvents = useCallback(
    (ball: CalledBall, ballCount: number, currentCards: BingoCell[][][]) => {
      const now = Date.now();
      soundEngine.playBallDrop(Boolean(ball.isCursed));

      // Check Cursed Ball across player's cards
      if (ball.isCursed) {
        for (let cardIdx = 0; cardIdx < currentCards.length; cardIdx++) {
          const matchCell = currentCards[cardIdx]
            .flat()
            .find((c) => c.number === ball.number && !c.marked);
          if (matchCell) {
            setCursedAlert({
              number: ball.number,
              letter: ball.letter,
              cardIndex: cardIdx,
              expiresAt: now + (relaxedMode && !isPvpMatch ? 5600 : 4200),
            });
            break;
          }
        }
      }

      // Every 6 balls, trigger a Skill Challenge
      if (ballCount % 6 === 0) {
        const candidates: { cardIndex: number; cell: BingoCell }[] = [];
        currentCards.forEach((card, cardIndex) => {
          card.flat().forEach((c) => {
            if (!c.marked && !c.isFree) candidates.push({ cardIndex, cell: c });
          });
        });
        if (candidates.length > 0) {
          const isTapHighest = Math.random() < 0.5;
          if (isTapHighest) {
            const highest = candidates.reduce((best, cur) =>
              cur.cell.number > best.cell.number ? cur : best
            );
            setActiveSkill({
              id: nextIdRef.current++,
              type: 'TAP_HIGHEST',
              title: 'Desafío Relámpago',
              instruction:
                currentCards.length > 1
                  ? `Cartón ${highest.cardIndex + 1}: toca el más alto`
                  : 'Toca el número MÁS ALTO sin marcar',
              cardIndex: highest.cardIndex,
              targetRow: highest.cell.row,
              targetCol: highest.cell.col,
              clicksRequired: 1,
              clicksDone: 0,
              expiresAt: now + 6500,
              rewardText: '+250 pts · +30⚡',
            });
          } else {
            const target = candidates[Math.floor(Math.random() * candidates.length)];
            setActiveSkill({
              id: nextIdRef.current++,
              type: 'RAPID_CHARGE',
              title: 'Reflejo Dorado',
              instruction:
                currentCards.length > 1
                  ? `C${target.cardIndex + 1}: pulsa ${target.cell.letter}-${target.cell.number} 3 veces`
                  : `Pulsa ${target.cell.letter}-${target.cell.number} 3 veces`,
              cardIndex: target.cardIndex,
              targetRow: target.cell.row,
              targetCol: target.cell.col,
              clicksRequired: 3,
              clicksDone: 0,
              expiresAt: now + 5500,
              rewardText: '+250 pts · +35⚡',
            });
          }
        }
      }
    },
    [isPvpMatch, relaxedMode]
  );

  const finishMatch = useCallback(
    (
      finalPlayerScore: number,
      finalRival: RivalState,
      finalPatterns: BingoPattern[],
      finalPerfects: number,
      finalMaxCombo: number,
      endedByBlackout: boolean,
      wasPvp: boolean
    ) => {
      if (matchEndedRef.current) return;
      matchEndedRef.current = true;

      const draw = finalPlayerScore === finalRival.score;
      const won = finalPlayerScore > finalRival.score;
      const bossWon = Boolean(activeBoss && won);

      const baseTrophyDelta = draw
        ? 5
        : won
        ? (wasPvp ? 40 : 28) + Math.min(profile.winStreak * 4, 20)
        : -12;
      const trophyDelta =
        baseTrophyDelta + (bossWon && activeBoss ? activeBoss.rewardTrophies : 0);

      const baseCoins = won
        ? (wasPvp ? 260 : 180) + finalPatterns.length * 40
        : draw
        ? 95
        : 55;
      const coinsEarned =
        Math.round(baseCoins * effectiveGoldMult) +
        (bossWon && activeBoss ? activeBoss.rewardCoins : 0);
      const bossTokens = bossWon && activeBoss ? activeBoss.rewardTokens : 0;
      const xpEarned = (won ? 140 : 60) + (bossWon ? 80 : 0);

      if (won) soundEngine.playVictory();
      else soundEngine.playDefeat();

      if (won && typeof window !== 'undefined') {
        spawnParticles(window.innerWidth * 0.5, window.innerHeight * 0.35, 'bingo');
      }

      const historyEntry: MatchHistoryEntry = {
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        playedAt: Date.now(),
        opponentName: finalRival.profile.name,
        arenaName: activeArena.name,
        playerScore: finalPlayerScore,
        rivalScore: finalRival.score,
        won,
        draw,
        bingosCount: finalPatterns.length,
        perfects: finalPerfects,
        wasPvp,
        bossStage: activeBoss?.stage,
      };

      setProfile((prev) => {
        const prevStats = prev.stats || DEFAULT_PLAYER_STATS;
        const nextWinStreak = won ? prev.winStreak + 1 : 0;
        const next: PlayerProfile = {
          ...prev,
          trophies: Math.max(0, prev.trophies + trophyDelta),
          coins: prev.coins + coinsEarned,
          xp: prev.xp + xpEarned,
          freePowerTokens: prev.freePowerTokens + bossTokens,
          bestScore: Math.max(prev.bestScore, finalPlayerScore),
          wins: won ? prev.wins + 1 : prev.wins,
          gamesPlayed: prev.gamesPlayed + 1,
          winStreak: nextWinStreak,
          campaignStage:
            bossWon && activeBoss
              ? Math.max(prev.campaignStage ?? 0, activeBoss.stage)
              : prev.campaignStage ?? 0,
          stats: {
            totalPerfects: prevStats.totalPerfects + finalPerfects,
            totalBingos: prevStats.totalBingos + finalPatterns.length,
            totalDaubs: prevStats.totalDaubs + matchDaubsCount,
            totalTreasures: prevStats.totalTreasures + matchTreasuresFound,
            totalCoinsEarned:
              prevStats.totalCoinsEarned + coinsEarned + matchTreasureGold,
            bestWinStreak: Math.max(prevStats.bestWinStreak, nextWinStreak),
            highestCombo: Math.max(prevStats.highestCombo, finalMaxCombo),
          },
          matchHistory: [historyEntry, ...(prev.matchHistory || [])].slice(0, 12),
          dailyQuests: advanceDailyQuests(
            prev.dailyQuests,
            {
              matches_played: 1,
              matches_won: won ? 1 : 0,
            },
            getTodayDateString()
          ),
        };
        savePlayerProfile(next);
        syncProfileToServer(next);
        return next;
      });

      const activeClanId = clanWarState.playerClanId || profile.clanId;
      const activeClan = activeClanId
        ? clanWarState.clans.find((c) => c.id === activeClanId)
        : undefined;
      const clanWarPointsEarned = activeClan
        ? won
          ? (wasPvp ? 220 : 180) + finalPatterns.length * 35 + (bossWon ? 90 : 0)
          : draw
          ? 100
          : 65
        : undefined;

      if (activeClanId && clanWarPointsEarned) {
        fetch('/api/clans/war-score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId: profile.clientId,
            playerName: profile.name,
            avatarId: profile.avatarId,
            clanId: activeClanId,
            points: clanWarPointsEarned,
            won,
          }),
        })
          .then((r) => r.json())
          .then((data) => {
            if (Array.isArray(data?.clans)) {
              setClanWarState({
                weekLabel: data.weekLabel,
                endsAtMs: data.endsAtMs,
                playerClanId: data.playerClanId,
                clans: data.clans,
              });
            }
          })
          .catch(() => {});
      }

      setRoundSummary({
        won,
        draw,
        playerScore: finalPlayerScore,
        rivalScore: finalRival.score,
        rivalName: finalRival.profile.name,
        patternsClaimed: finalPatterns,
        perfectDaubs: finalPerfects,
        maxCombo: finalMaxCombo,
        trophyDelta,
        coinsEarned,
        xpEarned,
        endedByBlackout,
        wasPvp,
        clanWarPointsEarned,
        clanTag: activeClan?.tag,
        treasureGoldEarned: matchTreasureGold > 0 ? matchTreasureGold : undefined,
        bossClearedName: bossWon && activeBoss ? activeBoss.name : undefined,
      });
      setPhase('ROUND_OVER');
    },
    [
      activeArena.name,
      activeBoss,
      clanWarState.clans,
      clanWarState.playerClanId,
      effectiveGoldMult,
      matchDaubsCount,
      matchTreasureGold,
      matchTreasuresFound,
      profile.avatarId,
      profile.clanId,
      profile.clientId,
      profile.name,
      profile.winStreak,
      spawnParticles,
      syncProfileToServer,
    ]
  );

  // Close WebSocket cleanly helper
  const closeSocket = useCallback(() => {
    if (pvpConnectTimeoutRef.current !== null) {
      clearTimeout(pvpConnectTimeoutRef.current);
      pvpConnectTimeoutRef.current = null;
    }
    const ws = wsRef.current;
    wsRef.current = null;
    if (!ws) return;

    // Intentional cancellation must not trigger the reconnect/error path.
    ws.onopen = null;
    ws.onmessage = null;
    ws.onerror = null;
    ws.onclose = null;
    try {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'leave_queue' }));
      }
    } catch {
      // Closing the transport must still happen if sending fails.
    }
    try {
      ws.close();
    } catch {
      // The socket may already have closed.
    }
  }, []);

  useEffect(() => {
    return () => closeSocket();
  }, [closeSocket]);

  // Connect WebSocket for PvP Room or Queue
  const connectPvpSocket = useCallback(
    (action: { type: 'create_room' | 'join_room' | 'quick_pvp'; roomCode?: string }) => {
      closeSocket();
      setPvpError('');
      setPvpRoomCode(null);
      setPvpStatusMsg('Conectando con el servidor de justas...');
      setPhase('PVP_WAITING');

      const returnToLobby = (message: string) => {
        closeSocket();
        setPvpError(message);
        setPvpRoomCode(null);
        setPvpStatusMsg('');
        setIsPvpMatch(false);
        setPhase('LOBBY');
        showToast(message);
      };
      const unavailable = 'No se pudo conectar al servidor PvP. Puedes jugar contra IA.';
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      let ws: WebSocket;
      try {
        ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      } catch {
        returnToLobby(unavailable);
        return;
      }
      wsRef.current = ws;
      let matchStarted = false;

      const connectionFailed = () => {
        if (wsRef.current !== ws) return;
        if (matchStarted) matchEndedRef.current = true;
        returnToLobby(matchStarted
          ? 'Conexión perdida. La justa se ha cancelado sin resultado.'
          : unavailable);
      };

      // Bound the handshake, including servers that open a socket but never reply.
      pvpConnectTimeoutRef.current = setTimeout(connectionFailed, 10000);

      ws.onopen = () => {
        if (wsRef.current !== ws) return;
        try {
          ws.send(
            JSON.stringify({
              ...action,
              arenaMode,
              clientId: profile.clientId,
              name: profile.name,
              avatarId: profile.avatarId,
              trophies: profile.trophies,
            })
          );
        } catch {
          connectionFailed();
        }
      };

      ws.onmessage = (event) => {
        if (wsRef.current !== ws) return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }
        if (!msg || typeof msg !== 'object') return;
        if (
          msg.type === 'room_created' || msg.type === 'queue_waiting' ||
          msg.type === 'room_error' || msg.type === 'match_start'
        ) {
          if (pvpConnectTimeoutRef.current !== null) {
            clearTimeout(pvpConnectTimeoutRef.current);
            pvpConnectTimeoutRef.current = null;
          }
        }

        if (msg.type === 'room_created') {
          setPvpRoomCode(String(msg.roomCode));
          setPvpStatusMsg('Comparte el código para iniciar el duelo en vivo');
          setPhase('PVP_WAITING');
        } else if (msg.type === 'queue_waiting') {
          setPvpRoomCode(null);
          setPvpStatusMsg('Buscando jugador real en esta arena...');
          setPhase('PVP_WAITING');
        } else if (msg.type === 'room_error') {
          returnToLobby(String(msg.message || 'No se pudo entrar a la sala'));
        } else if (msg.type === 'match_start') {
          matchStarted = true;
          const mode = (msg.arenaMode as ArenaMode) || arenaMode;
          setArenaMode(mode);
          setActiveBoss(null);
          const startWithBoost = useTurboStart && profile.freePowerTokens > 0;
          if (startWithBoost) {
            updateProfile((prev) => ({
              ...prev,
              freePowerTokens: Math.max(0, prev.freePowerTokens - 1),
            }));
          }

          const myCard = blessTreasureCells(
            msg.mirrorCard
              ? cloneCard(msg.mirrorCard as BingoCell[][])
              : generateBingoCard(),
            2
          );
          const desiredCards = cardCountRef.current;
          const myCards =
            desiredCards === 2
              ? [myCard, blessTreasureCells(generateBingoCard(), 2)]
              : [myCard];
          const oppData = msg.opponent as {
            name: string;
            avatarId: string;
            trophies: number;
          };
          const firstBall = msg.firstBall as CalledBall;

          matchEndedRef.current = false;
          goldenHourNotifiedRef.current = false;
          setIsPvpMatch(true);
          setPlayerCards(myCards);
          setActiveCardIndex(0);
          setMatchBallIntervalMs(
            Number(msg.ballIntervalMs) || ARENA_MODES[mode].ballIntervalMs
          );
          setCalledBalls([firstBall]);
          setTimeLeftSec(Number(msg.durationSec) || ARENA_MODES[mode].durationSec);
          setScore(0);
          setEnergy(
            Math.min(100, (startWithBoost ? 75 : 30) + effectiveStartMana)
          );
          setCombo(0);
          setMaxCombo(0);
          setPerfectDaubs(0);
          setMatchDaubsCount(0);
          setMatchTreasuresFound(0);
          setMatchTreasureGold(0);
          setPlayerReaction(null);
          setRivalReaction(null);
          setClaimedPatterns([]);
          setWildMode(false);
          setScanUntil(0);
          setDoubleUntil(0);
          setShieldUntil(0);
          setLockedUntil(0);
          setActiveSkill(null);
          setCursedAlert(null);
          setRoundSummary(null);
          setRival({
            profile: {
              name: oppData.name,
              avatarId: oppData.avatarId,
              trophies: oppData.trophies,
              league: getLeagueInfo(oppData.trophies).name,
              skillFactor: 1,
            },
            card: generateBingoCard(),
            score: 0,
            bingosClaimed: 0,
            frozenUntil: 0,
            inkedUntil: 0,
            shieldedUntil: 0,
            lastActionText: 'Conectado en vivo',
            nearBingo: false,
            isHumanPvp: true,
          });
          setPhase('PLAYING');
          handleNewBallEvents(firstBall, 1, myCards);
        } else if (msg.type === 'ball_drop') {
          const ball = msg.ball as CalledBall;
          setCalledBalls((prev) => {
            const next = [ball, ...prev];
            setPlayerCards((curCards) => {
              handleNewBallEvents(ball, next.length, curCards);
              return curCards;
            });
            return next;
          });
        } else if (msg.type === 'time_sync') {
          setTimeLeftSec(Number(msg.timeLeftSec) || 0);
        } else if (msg.type === 'opponent_progress') {
          const gridMask = msg.markedGrid as boolean[][] | undefined;
          setRival((prev) => {
            if (!prev) return prev;
            const nextCard = gridMask
              ? prev.card.map((row, r) =>
                  row.map((c, col) => ({ ...c, marked: Boolean(gridMask[r]?.[col]) }))
                )
              : prev.card;
            return {
              ...prev,
              card: nextCard,
              score: Number(msg.score) || 0,
              bingosClaimed: Number(msg.bingosClaimed) || 0,
              nearBingo: Boolean(msg.nearBingo),
              lastActionText: String(msg.lastActionText || 'Jugando'),
            };
          });
        } else if (msg.type === 'incoming_attack') {
          const attackType = msg.attackType === 'ink' ? 'ink' : 'freeze';
          const oppName = latestMatchRef.current.rival?.profile.name || 'Rival';
          applyIncomingAttackToPlayer(attackType, oppName);
        } else if (msg.type === 'opponent_shielded') {
          const impactNow = Date.now();
          setRival((prev) =>
            prev
              ? {
                  ...prev,
                  shieldedUntil: impactNow + 6000,
                  shieldImpactAt: impactNow,
                  lastActionText: '¡Bloqueó con Égida!',
                }
              : prev
          );
          soundEngine.playShieldBlock();
          showToast('¡El rival bloqueó tu ataque con su Égida de Hierro!');
        } else if (msg.type === 'opponent_emote') {
          const emoteText = String(msg.text || '').slice(0, 48);
          if (emoteText) {
            soundEngine.playGrimoireEquip();
            setRivalReaction(emoteText);
            setTimeout(() => {
              setRivalReaction((cur) => (cur === emoteText ? null : cur));
            }, 2800);
          }
        } else if (msg.type === 'match_ended') {
          const snap = latestMatchRef.current;
          if (snap.rival && !matchEndedRef.current) {
            finishMatch(
              snap.score,
              snap.rival,
              snap.claimedPatterns,
              snap.perfectDaubs,
              snap.maxCombo,
              msg.reason === 'blackout',
              true
            );
          }
          closeSocket();
        } else if (msg.type === 'opponent_left') {
          if (!matchStarted) {
            returnToLobby('El rival abandonó antes de empezar. Puedes iniciar otra justa.');
            return;
          }
          const snap = latestMatchRef.current;
          if (!matchEndedRef.current && snap.rival) {
            showToast('El rival abandonó la sala · ¡Victoria automática!');
            finishMatch(
              Math.max(snap.score, snap.rival.score + 100),
              snap.rival,
              snap.claimedPatterns,
              snap.perfectDaubs,
              snap.maxCombo,
              false,
              true
            );
          }
          closeSocket();
        }
      };

      ws.onerror = connectionFailed;
      ws.onclose = connectionFailed;
    },
    [
      applyIncomingAttackToPlayer,
      arenaMode,
      closeSocket,
      effectiveStartMana,
      finishMatch,
      handleNewBallEvents,
      profile.avatarId,
      profile.clientId,
      profile.freePowerTokens,
      profile.name,
      profile.trophies,
      showToast,
      updateProfile,
      useTurboStart,
    ]
  );

  // Start Solo / AI Battle or Campaign Boss Duel
  const launchAiDuel = useCallback(
    (boss: CampaignBoss | null) => {
      closeSocket();
      const chosenMode = boss ? boss.arenaMode : arenaMode;
      if (boss) setArenaMode(boss.arenaMode);
      setActiveBoss(boss);
      setShowCampaignModal(false);

      const arenaCfg = ARENA_MODES[chosenMode];
      const pickedRival = boss
        ? {
            name: boss.name,
            avatarId: boss.avatarId,
            trophies: boss.trophies,
            league: boss.league,
            skillFactor: boss.skillFactor,
          }
        : RIVAL_POOL[Math.floor(Math.random() * RIVAL_POOL.length)];

      const startWithBoost = useTurboStart && profile.freePowerTokens > 0;
      if (startWithBoost) {
        updateProfile((prev) => ({
          ...prev,
          freePowerTokens: Math.max(0, prev.freePowerTokens - 1),
        }));
      }

      const rawBaseCard = generateBingoCard();
      const rivalCard =
        chosenMode === 'mirror' ? cloneCard(rawBaseCard) : generateBingoCard();
      const myPrimary = blessTreasureCells(rawBaseCard, 2);
      const myCards =
        cardCount === 2
          ? [myPrimary, blessTreasureCells(generateBingoCard(), 2)]
          : [myPrimary];
      const freshDeck = generateBallDeck();

      deckIndexRef.current = 0;
      rivalClaimedIdsRef.current = new Set();
      matchEndedRef.current = false;
      goldenHourNotifiedRef.current = false;

      const bossManaBonus = boss?.startManaBonus ?? 0;
      setIsPvpMatch(false);
      setShowCalledBoardModal(false);
      setPlayerCards(myCards);
      setActiveCardIndex(0);
      setMatchBallIntervalMs(
        relaxedMode ? arenaCfg.ballIntervalMs + 1150 : arenaCfg.ballIntervalMs
      );
      setBallDeck(freshDeck);
      setCalledBalls([]);
      setTimeLeftSec(arenaCfg.durationSec);
      setScore(0);
      setEnergy(
        Math.min(
          100,
          (startWithBoost ? 75 : 30) +
            relicBonuses.startManaBonus +
            dailyBlessing.startManaBonus +
            bossManaBonus
        )
      );
      setCombo(0);
      setMaxCombo(0);
      setPerfectDaubs(0);
      setMatchDaubsCount(0);
      setMatchTreasuresFound(0);
      setMatchTreasureGold(0);
      setPlayerReaction(null);
      setRivalReaction(null);
      setClaimedPatterns([]);
      setWildMode(false);
      setScanUntil(0);
      setDoubleUntil(0);
      setShieldUntil(0);
      setLockedUntil(0);
      setActiveSkill(null);
      setCursedAlert(null);
      setRoundSummary(null);
      setBingoBurstKey(0);
      setRival({
        profile: pickedRival,
        card: rivalCard,
        score: 0,
        bingosClaimed: 0,
        frozenUntil: 0,
        inkedUntil: 0,
        shieldedUntil: 0,
        lastActionText: boss ? boss.ruleLabel : 'Preparando cartón...',
        nearBingo: false,
        isHumanPvp: false,
      });

      setPhase('MATCHMAKING');
    },
    [
      arenaMode,
      cardCount,
      closeSocket,
      dailyBlessing.startManaBonus,
      profile.freePowerTokens,
      relaxedMode,
      relicBonuses.startManaBonus,
      updateProfile,
      useTurboStart,
    ]
  );

  const startBotBattle = useCallback(() => launchAiDuel(null), [launchAiDuel]);
  const startCampaignBoss = useCallback(
    (boss: CampaignBoss) => launchAiDuel(boss),
    [launchAiDuel]
  );

  // Auto-transition from MATCHMAKING -> PLAYING for Bot match
  useEffect(() => {
    if (phase !== 'MATCHMAKING') return;
    const t = setTimeout(() => {
      if (ballDeck.length > 0) {
        const first = { ...ballDeck[0], calledAt: Date.now() };
        deckIndexRef.current = 1;
        setCalledBalls([first]);
        handleNewBallEvents(first, 1, playerCards);
      }
      setPhase('PLAYING');
    }, 1050);
    return () => clearTimeout(t);
  }, [ballDeck, handleNewBallEvents, phase, playerCards]);

  // Master 500ms Clock for Expirations, Cursed Ball Penalty & Bot Match Timer
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const timer = setInterval(() => {
      const now = Date.now();
      setNowMs(now);

      setActiveSkill((prev) => (prev && now >= prev.expiresAt ? null : prev));

      // Check Cursed Ball expiration penalty
      setCursedAlert((prev) => {
        if (prev && now >= prev.expiresAt) {
          soundEngine.playError();
          setScore((s) => Math.max(0, s - 120));
          setEnergy((e) => Math.max(0, e - 15));
          showToast(`¡Orbe Maldito ${prev.letter}-${prev.number} expirado! -120 pts`);
          return null;
        }
        return prev;
      });
    }, 400);

    return () => clearInterval(timer);
  }, [phase, showToast]);

  // Bot Match 1-Second Clock
  useEffect(() => {
    if (phase !== 'PLAYING' || isPvpMatch) return;
    const secTimer = setInterval(() => {
      setTimeLeftSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(secTimer);
  }, [isPvpMatch, phase]);

  // Passive Mythic Relic + Daily Blessing Mana Regeneration (Bot and PvP matches)
  useEffect(() => {
    if (phase !== 'PLAYING' || effectivePassiveMana <= 0) return;
    const manaTimer = setInterval(() => {
      setEnergy((en) =>
        Math.min(100, Number((en + effectivePassiveMana).toFixed(2)))
      );
    }, 1000);
    return () => clearInterval(manaTimer);
  }, [effectivePassiveMana, phase]);

  // Golden Hour Climax Alert (last 20 seconds -> 2x Points!)
  useEffect(() => {
    if (
      phase === 'PLAYING' &&
      timeLeftSec > 0 &&
      timeLeftSec <= 20 &&
      !goldenHourNotifiedRef.current
    ) {
      goldenHourNotifiedRef.current = true;
      soundEngine.playSkillSuccess();
      haptics.spell();
      showToast('¡Hora Dorada! Últimos 20s con Puntos ×2');
    }
  }, [phase, showToast, timeLeftSec]);

  // End Bot Match on Time 0
  useEffect(() => {
    if (
      phase === 'PLAYING' &&
      !isPvpMatch &&
      timeLeftSec <= 0 &&
      rival &&
      !matchEndedRef.current
    ) {
      finishMatch(score, rival, claimedPatterns, perfectDaubs, maxCombo, false, false);
    }
  }, [
    claimedPatterns,
    finishMatch,
    isPvpMatch,
    maxCombo,
    perfectDaubs,
    phase,
    rival,
    score,
    timeLeftSec,
  ]);

  // Bot Match Ball Drop Cadence
  useEffect(() => {
    if (phase !== 'PLAYING' || isPvpMatch) return;

    const dropTimer = setInterval(() => {
      const idx = deckIndexRef.current;
      if (idx >= ballDeck.length) return;
      const nextBall: CalledBall = { ...ballDeck[idx], calledAt: Date.now() };
      deckIndexRef.current = idx + 1;

      setCalledBalls((prev) => [nextBall, ...prev]);
      setPlayerCards((curCards) => {
        handleNewBallEvents(nextBall, idx + 1, curCards);
        return curCards;
      });
    }, activeArena.ballIntervalMs);

    return () => clearInterval(dropTimer);
  }, [activeArena.ballIntervalMs, ballDeck, handleNewBallEvents, isPvpMatch, phase]);

  // Bot Rival AI Loop + Counter-Attacks
  useEffect(() => {
    if (phase !== 'PLAYING' || isPvpMatch) return;

    const rivalTimer = setInterval(() => {
      const now = Date.now();
      setRival((prev) => {
        if (!prev) return prev;
        if (now < prev.frozenUntil) {
          return { ...prev, lastActionText: 'Congelado por tu ataque' };
        }
        if (now < prev.inkedUntil && Math.random() < 0.6) {
          return { ...prev, lastActionText: 'Limpiando tinta...' };
        }

        // Occasional rival defensive shield (~4% per tick, scaled for bosses)
        const freqScale = activeBoss?.attackFreqMult ?? 1;
        let nextShieldedUntil = prev.shieldedUntil;
        if (
          now >= prev.shieldedUntil &&
          now >= prev.frozenUntil &&
          Math.random() < 0.04 * freqScale
        ) {
          nextShieldedUntil = now + 6000;
        }

        // Occasional rival counter-attack (~6% per tick, scaled for bosses)
        if (Math.random() < 0.06 * freqScale) {
          const atk = Math.random() < 0.5 ? 'ink' : 'freeze';
          applyIncomingAttackToPlayer(atk, prev.profile.name);
        }

        const available: BingoCell[] = [];
        for (const row of prev.card) {
          for (const c of row) {
            if (!c.marked && calledNumberSet.has(c.number)) {
              available.push(c);
            }
          }
        }
        if (available.length === 0) {
          return nextShieldedUntil !== prev.shieldedUntil
            ? { ...prev, shieldedUntil: nextShieldedUntil, lastActionText: 'Égida activada' }
            : prev;
        }
        if (Math.random() > prev.profile.skillFactor) {
          return nextShieldedUntil !== prev.shieldedUntil
            ? { ...prev, shieldedUntil: nextShieldedUntil, lastActionText: 'Égida activada' }
            : prev;
        }

        const target = available[0];
        const nextCard = prev.card.map((r, rIdx) =>
          r.map((c, cIdx) =>
            rIdx === target.row && cIdx === target.col ? { ...c, marked: true } : c
          )
        );

        let addedScore = 95;
        let newBingos = prev.bingosClaimed;
        let actionText = `Marcó ${target.letter}-${target.number}`;

        const rivalPatterns = detectCompletedPatterns(nextCard);
        for (const p of rivalPatterns) {
          if (!rivalClaimedIdsRef.current.has(p.id)) {
            rivalClaimedIdsRef.current.add(p.id);
            addedScore += p.points;
            newBingos += 1;
            actionText = `¡Cantó ${p.name}!`;
          }
        }

        return {
          ...prev,
          card: nextCard,
          score: prev.score + addedScore,
          bingosClaimed: newBingos,
          shieldedUntil: nextShieldedUntil,
          lastActionText: actionText,
          nearBingo: isNearBingo(nextCard),
        };
      });
    }, 1500);

    return () => clearInterval(rivalTimer);
  }, [applyIncomingAttackToPlayer, calledNumberSet, isPvpMatch, phase]);

  // Sync player progress to PvP server whenever score/card changes
  useEffect(() => {
    if (phase !== 'PLAYING' || !isPvpMatch || wsRef.current?.readyState !== WebSocket.OPEN) {
      return;
    }
    const primaryCard = playerCards[0];
    const markedGrid = primaryCard.map((r) => r.map((c) => c.marked));
    wsRef.current.send(
      JSON.stringify({
        type: 'player_progress',
        score,
        bingosClaimed: claimedPatterns.length,
        markedGrid,
        nearBingo: playerCards.some((card) => isNearBingo(card)),
        lastActionText: `${claimedPatterns.length} Bingos`,
      })
    );
  }, [claimedPatterns.length, isPvpMatch, phase, playerCards, score]);

  // Cell Click Handler (Hazards Scrub -> Skill Challenge -> Wild -> Normal Daub)
  const handleCellClick = (
    row: number,
    col: number,
    e: React.MouseEvent<HTMLButtonElement>,
    cardIndex: number = 0
  ) => {
    if (phase !== 'PLAYING') return;
    const now = Date.now();
    const targetCard = playerCards[cardIndex];
    if (!targetCard) return;
    const cell = targetCard[row][col];
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dualCardMult = playerCards.length > 1 ? 1.25 : 1;

    // 0. Scrub Ink or Crack Ice Counter-Attack Hazard!
    if ((cell.inkHitsLeft || 0) > 0) {
      soundEngine.playScrub();
      haptics.scrub();
      const left = (cell.inkHitsLeft || 1) - 1;
      setPlayerCards((prevCards) =>
        prevCards.map((card, cIdx) =>
          cIdx === cardIndex
            ? card.map((r, rI) =>
                r.map((c, cI) =>
                  rI === row && cI === col ? { ...c, inkHitsLeft: left } : c
                )
              )
            : card
        )
      );
      if (left === 0) {
        spawnParticles(cx, cy, 'ink');
        spawnFloatingText(cardIndex, row, col, '¡LIMPIO!', 'text-indigo-300');
      }
      return;
    }

    if ((cell.iceHitsLeft || 0) > 0) {
      soundEngine.playScrub();
      haptics.scrub();
      const left = (cell.iceHitsLeft || 1) - 1;
      setPlayerCards((prevCards) =>
        prevCards.map((card, cIdx) =>
          cIdx === cardIndex
            ? card.map((r, rI) =>
                r.map((c, cI) =>
                  rI === row && cI === col ? { ...c, iceHitsLeft: left } : c
                )
              )
            : card
        )
      );
      if (left === 0) {
        spawnParticles(cx, cy, 'freeze');
        spawnFloatingText(cardIndex, row, col, '¡ROTO!', 'text-cyan-300');
      }
      return;
    }

    const goldenMult = timeLeftSec > 0 && timeLeftSec <= 20 ? 2 : 1;

    // 1. Skill Challenge
    if (
      activeSkill &&
      activeSkill.cardIndex === cardIndex &&
      activeSkill.targetRow === row &&
      activeSkill.targetCol === col &&
      !cell.marked &&
      now < activeSkill.expiresAt
    ) {
      const nextClicks = activeSkill.clicksDone + 1;
      if (nextClicks >= activeSkill.clicksRequired) {
        soundEngine.playSkillSuccess();
        haptics.daub(true);
        const mult = (now < doubleUntil ? 2 : 1) * goldenMult;
        const bonus = Math.round(
          250 * mult * effectiveScoreMult * dualCardMult
        );
        setScore((s) => s + bonus);
        setEnergy((en) =>
          Math.min(
            100,
            en +
              Math.round(
                (activeSkill.type === 'RAPID_CHARGE' ? 35 : 30) *
                  activeArena.energyMult *
                  effectiveManaSpeedMult
              )
          )
        );
        spawnParticles(cx, cy, 'skill');
        spawnFloatingText(cardIndex, row, col, `+${bonus} ¡HABILIDAD!`, 'text-emerald-300');
        setActiveSkill(null);

        if (activeSkill.type === 'TAP_HIGHEST') {
          setPlayerCards((prevCards) =>
            prevCards.map((card, cIdx) =>
              cIdx === cardIndex
                ? card.map((r, rI) =>
                    r.map((c, cI) =>
                      rI === row && cI === col
                        ? { ...c, marked: true, markedByWild: true, justMarked: true }
                        : c
                    )
                  )
                : card
            )
          );
        }
        return;
      } else {
        soundEngine.playDaub(nextClicks, false);
        haptics.daub(false);
        setActiveSkill((prev) => (prev ? { ...prev, clicksDone: nextClicks } : null));
        spawnFloatingText(
          cardIndex,
          row,
          col,
          `${nextClicks}/${activeSkill.clicksRequired}`,
          'text-amber-300'
        );
        return;
      }
    }

    if (cell.marked) {
      if (unclaimedWinningCellKeysPerCard[cardIndex]?.has(`${row}-${col}`)) {
        claimBingoAt(cx, cy);
      }
      return;
    }

    // 2. Wild Mode
    if (wildMode) {
      soundEngine.playPowerUp();
      haptics.daub(true);
      const mult = (now < doubleUntil ? 2 : 1) * goldenMult;
      const pts = Math.round(180 * mult * effectiveScoreMult * dualCardMult);
      setWildMode(false);
      setScore((s) => s + pts);
      setMatchDaubsCount((d) => d + 1);
      setPlayerCards((prevCards) =>
        prevCards.map((card, cIdx) =>
          cIdx === cardIndex
            ? card.map((r, rI) =>
                r.map((c, cI) =>
                  rI === row && cI === col
                    ? { ...c, marked: true, markedByWild: true, justMarked: true, markedAt: now }
                    : c
                )
              )
            : card
        )
      );
      spawnParticles(cx, cy, 'perfect');
      spawnFloatingText(cardIndex, row, col, `+${pts} COMODÍN`, 'text-amber-300');
      return;
    }

    if (now < lockedUntil) return;

    // 3. Normal Daub
    const calledMatch = calledBalls.find((b) => b.number === cell.number);
    if (calledMatch) {
      const elapsed = now - calledMatch.calledAt;
      const isPerfect = elapsed <= 1850 + effectivePerfectBonusMs;
      const isFast = elapsed <= matchBallIntervalMs;
      const isTreasureHit = Boolean(cell.isTreasure);

      const isCursedHit = cursedAlert && cursedAlert.number === cell.number;
      if (isCursedHit) {
        setCursedAlert(null);
      }

      const nextCombo = combo + 1;
      const comboMult =
        nextCombo >= 9 ? 2.5 : nextCombo >= 6 ? 2 : nextCombo >= 3 ? 1.5 : 1;
      const doubleMult = (now < doubleUntil ? 2 : 1) * goldenMult;
      const cursedFactor = isCursedHit ? relicBonuses.cursedBonusMult : 1;

      const basePts =
        (isCursedHit ? 250 : isPerfect ? 150 : isFast ? 100 : 65) +
        (isTreasureHit ? (isPerfect ? 120 : 65) : 0);
      const gainedPts = Math.round(
        basePts *
          comboMult *
          doubleMult *
          effectiveScoreMult *
          cursedFactor *
          dualCardMult
      );
      const rawEnergy =
        (isCursedHit ? 40 : isPerfect ? 24 : isFast ? 16 : 10) +
        (isTreasureHit ? 12 : 0);
      const gainedEnergy = Math.round(
        rawEnergy * activeArena.energyMult * effectiveManaSpeedMult
      );

      if (isTreasureHit) {
        const goldFound = Math.round((isPerfect ? 60 : 30) * effectiveGoldMult);
        soundEngine.playForge();
        haptics.forge();
        setMatchTreasuresFound((t) => t + 1);
        setMatchTreasureGold((g) => g + goldFound);
        updateProfile((prev) => ({
          ...prev,
          coins: prev.coins + goldFound,
        }));
        spawnFloatingText(
          cardIndex,
          row,
          col,
          `+${gainedPts} · 💎+${goldFound} oro`,
          'text-amber-200'
        );
      } else {
        soundEngine.playDaub(nextCombo, isPerfect || Boolean(isCursedHit));
        haptics.daub(isPerfect || Boolean(isCursedHit));
        spawnFloatingText(
          cardIndex,
          row,
          col,
          isCursedHit
            ? `+${gainedPts} ¡MALDITA!`
            : isPerfect
            ? `+${gainedPts} ¡PERFECTO!`
            : `+${gainedPts}`,
          isCursedHit
            ? 'text-rose-300'
            : isPerfect
            ? 'text-amber-300'
            : 'text-sky-300'
        );
      }

      setScore((s) => s + gainedPts);
      setEnergy((en) => Math.min(100, en + gainedEnergy));
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setMatchDaubsCount((d) => d + 1);
      if (isPerfect) setPerfectDaubs((p) => p + 1);

      if (isPerfect || isCursedHit) {
        trackQuestProgress({
          perfect_daubs: isPerfect ? 1 : 0,
          cursed_purified: isCursedHit ? 1 : 0,
        });
      }

      setPlayerCards((prevCards) =>
        prevCards.map((card, cIdx) =>
          cIdx === cardIndex
            ? card.map((r, rI) =>
                r.map((c, cI) =>
                  rI === row && cI === col
                    ? { ...c, marked: true, justMarked: true, markedAt: now }
                    : c
                )
              )
            : card
        )
      );

      spawnParticles(
        cx,
        cy,
        isCursedHit ? 'cursed' : isPerfect || isTreasureHit ? 'perfect' : 'daub'
      );
    } else {
      soundEngine.playError();
      haptics.error();
      if (relaxedMode && !isPvpMatch) {
        spawnFloatingText(cardIndex, row, col, 'Aún no salió', 'text-amber-300');
      } else {
        setCombo(0);
        setScore((s) => Math.max(0, s - 40));
        setLockedUntil(now + 600);
        spawnFloatingText(cardIndex, row, col, '-40 ERROR', 'text-rose-400');
      }

      setPlayerCards((prevCards) =>
        prevCards.map((card, cIdx) =>
          cIdx === cardIndex
            ? card.map((r, rI) =>
                r.map((c, cI) =>
                  rI === row && cI === col ? { ...c, wrongShake: true } : c
                )
              )
            : card
        )
      );
      setTimeout(() => {
        setPlayerCards((prevCards) =>
          prevCards.map((card, cIdx) =>
            cIdx === cardIndex
              ? card.map((r, rI) =>
                  r.map((c, cI) =>
                    rI === row && cI === col ? { ...c, wrongShake: false } : c
                  )
                )
              : card
          )
        );
      }, 360);
    }
  };

  // Claim Bingo
  const claimBingoAt = (originX: number, originY: number) => {
    if (phase !== 'PLAYING' || unclaimedPatterns.length === 0) return;

    const now = Date.now();
    const goldenMult = timeLeftSec > 0 && timeLeftSec <= 20 ? 2 : 1;
    const mult = (now < doubleUntil ? 2 : 1) * goldenMult;
    const dualCardMult = playerCards.length > 1 ? 1.25 : 1;
    const totalBonus = unclaimedPatterns.reduce(
      (acc, p) =>
        acc +
        Math.round(p.points * mult * effectiveBingoMult * dualCardMult),
      0
    );

    soundEngine.playBingo();
    haptics.bingo();
    spawnParticles(originX, originY, 'bingo');
    setBingoBurstKey((k) => k + 1);

    const diagonalHits = unclaimedPatterns.filter(
      (p) =>
        p.id.includes('diag-main') ||
        p.id.includes('diag-anti') ||
        p.id.includes('x-pattern')
    ).length;
    trackQuestProgress({
      bingos_claimed: unclaimedPatterns.length,
      diagonal_bingos: diagonalHits,
    });

    const newClaimed = [...claimedPatterns, ...unclaimedPatterns];
    const newScore = score + totalBonus;

    setClaimedPatterns(newClaimed);
    setScore(newScore);
    setEnergy((en) =>
      Math.min(100, en + Math.round(25 * effectiveManaSpeedMult))
    );

    const hasBlackout = unclaimedPatterns.some((p) => p.id.endsWith('blackout'));
    if (hasBlackout) {
      if (isPvpMatch && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type: 'claim_blackout', clientId: profile.clientId })
        );
      } else if (rival) {
        finishMatch(
          newScore,
          rival,
          newClaimed,
          perfectDaubs,
          maxCombo,
          true,
          false
        );
      }
    }
  };

  const handleClaimBingo = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    claimBingoAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
  };

  // Activate one of the 8 Power-Ups
  const activatePowerUp = (
    id: PowerUpId,
    e?: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (phase !== 'PLAYING') return;
    const meta = POWERUP_CATALOG.find((p) => p.id === id);
    if (!meta) return;
    const now = Date.now();
    const dualCardMult = playerCards.length > 1 ? 1.25 : 1;

    const triggerCastVisuals = (burstType: ParticleBurstEvent['type']) => {
      setCastingSpellId(id);
      setTimeout(() => {
        setCastingSpellId((cur) => (cur === id ? null : cur));
      }, 420);
      if (e?.currentTarget) {
        const rect = e.currentTarget.getBoundingClientRect();
        spawnParticles(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
          burstType
        );
      }
    };

    if (id === 'wild') {
      if (wildMode) {
        setWildMode(false);
        return;
      }
      if (energy < meta.cost) return;
      setEnergy((en) => en - meta.cost);
      setWildMode(true);
      soundEngine.playSpellCast('wild');
      haptics.spell();
      trackQuestProgress({ spells_cast: 1 });
      triggerCastVisuals('wild');
      spawnElementParticles('[data-bingo-board]', 0.5, 0.55, 'wild');
      return;
    }

    if (energy < meta.cost) return;
    setEnergy((en) => en - meta.cost);
    soundEngine.playSpellCast(id);
    haptics.spell();
    trackQuestProgress({ spells_cast: 1 });
    triggerCastVisuals(id);

    if (id === 'scan') {
      setScanUntil(now + 6000);
      spawnElementParticles('[data-bingo-board]', 0.5, 0.55, 'scan');
      // Check active card first, then fallback to other card
      const order = [
        activeCardIndex,
        ...playerCards.map((_, i) => i).filter((i) => i !== activeCardIndex),
      ];
      let targetCardIdx = -1;
      let missed: BingoCell | undefined;
      for (const idx of order) {
        const card = playerCards[idx];
        const found = card?.flat().find((c) => !c.marked && calledNumberSet.has(c.number));
        if (found) {
          targetCardIdx = idx;
          missed = found;
          break;
        }
      }
      if (missed && targetCardIdx >= 0) {
        const goldenMult = timeLeftSec > 0 && timeLeftSec <= 20 ? 2 : 1;
        const mult = (now < doubleUntil ? 2 : 1) * goldenMult;
        const pts = Math.round(110 * mult * effectiveScoreMult * dualCardMult);
        setScore((s) => s + pts);
        setPlayerCards((prevCards) =>
          prevCards.map((card, cIdx) =>
            cIdx === targetCardIdx
              ? card.map((r, rI) =>
                  r.map((c, cI) =>
                    rI === missed!.row && cI === missed!.col
                      ? { ...c, marked: true, justMarked: true, markedAt: now }
                      : c
                  )
                )
              : card
          )
        );
        spawnCellParticles(targetCardIdx, missed.row, missed.col, 'daub');
        spawnFloatingText(targetCardIdx, missed.row, missed.col, `+${pts} RAYO`, 'text-sky-300');
      }
    } else if (id === 'magnet') {
      spawnElementParticles('[data-bingo-board]', 0.5, 0.55, 'magnet');
      const order = [
        activeCardIndex,
        ...playerCards.map((_, i) => i).filter((i) => i !== activeCardIndex),
      ];
      let chosenCardIdx = -1;
      let bestCol = -1;
      let bestScore = -1;

      for (const idx of order) {
        const card = playerCards[idx];
        if (!card) continue;
        for (let c = 0; c < 5; c++) {
          const colCells = [0, 1, 2, 3, 4].map((r) => card[r][c]);
          const markedCount = colCells.filter((x) => x.marked).length;
          const availableCalled = colCells.filter(
            (x) => !x.marked && calledNumberSet.has(x.number)
          );
          if (availableCalled.length > 0 && markedCount > bestScore) {
            bestScore = markedCount;
            bestCol = c;
            chosenCardIdx = idx;
          }
        }
        if (bestCol >= 0) break;
      }

      if (bestCol >= 0 && chosenCardIdx >= 0) {
        const card = playerCards[chosenCardIdx];
        const toMark = [0, 1, 2, 3, 4]
          .map((r) => card[r][bestCol])
          .filter((x) => !x.marked && calledNumberSet.has(x.number))
          .slice(0, 2);
        const goldenMult = timeLeftSec > 0 && timeLeftSec <= 20 ? 2 : 1;
        const mult = (now < doubleUntil ? 2 : 1) * goldenMult;
        const perCellPts = Math.round(
          125 * mult * effectiveScoreMult * dualCardMult
        );
        setScore((s) => s + toMark.length * perCellPts);
        setPlayerCards((prevCards) =>
          prevCards.map((cGrid, cIdx) =>
            cIdx === chosenCardIdx
              ? cGrid.map((r) =>
                  r.map((c) =>
                    toMark.some((t) => t.row === c.row && t.col === c.col)
                      ? { ...c, marked: true, justMarked: true, markedAt: now }
                      : c
                  )
                )
              : cGrid
          )
        );
        toMark.forEach((t) => {
          spawnCellParticles(chosenCardIdx, t.row, t.col, 'perfect');
          spawnFloatingText(chosenCardIdx, t.row, t.col, '+IMÁN', 'text-violet-300');
        });
      } else {
        showToast('Imán activado · Sin bolas pendientes en columnas');
      }
    } else if (id === 'double') {
      setDoubleUntil(now + 10000);
      spawnElementParticles('[data-bingo-board]', 0.5, 0.55, 'double');
      showToast('¡Furia ×2 activa durante 10s!');
    } else if (id === 'freeze') {
      if (isPvpMatch && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'send_attack', attackType: 'freeze' }));
      }
      if (!isPvpMatch && rival && now < rival.shieldedUntil) {
        soundEngine.playShieldBlock();
        setRival((prev) =>
          prev
            ? {
                ...prev,
                shieldImpactAt: now,
                lastActionText: '¡Bloqueó Ventisca!',
              }
            : prev
        );
        showToast(`¡${rival.profile.name} bloqueó tu Ventisca con su Égida!`);
      } else {
        setRival((prev) =>
          prev
            ? {
                ...prev,
                frozenUntil: now + 6000,
                lastActionText: 'Congelado por 6s',
              }
            : prev
        );
      }
      spawnElementParticles('[data-rival-panel]', 0.78, 0.35, 'freeze');
    } else if (id === 'ink') {
      if (isPvpMatch && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'send_attack', attackType: 'ink' }));
      }
      if (!isPvpMatch && rival && now < rival.shieldedUntil) {
        soundEngine.playShieldBlock();
        setRival((prev) =>
          prev
            ? {
                ...prev,
                shieldImpactAt: now,
                lastActionText: '¡Bloqueó Brea Maldita!',
              }
            : prev
        );
        showToast(`¡${rival.profile.name} bloqueó tu Brea Maldita con su Égida!`);
      } else {
        setRival((prev) =>
          prev
            ? {
                ...prev,
                inkedUntil: now + 7000,
                lastActionText: 'Entintado por 7s',
              }
            : prev
        );
      }
      spawnElementParticles('[data-rival-panel]', 0.78, 0.35, 'ink');
    } else if (id === 'shield') {
      setShieldUntil(now + 10000);
      // Immediately clear any ink or ice hazards across ALL player cards!
      setPlayerCards((prevCards) =>
        prevCards.map((card) =>
          card.map((r) => r.map((c) => ({ ...c, inkHitsLeft: 0, iceHitsLeft: 0 })))
        )
      );
      spawnElementParticles('[data-bingo-board]', 0.5, 0.55, 'shield');
      showToast('¡Égida de Hierro activa 10s! Tabla purificada');
    } else if (id === 'overdrive') {
      const goldenMult = timeLeftSec > 0 && timeLeftSec <= 20 ? 2 : 1;
      const mult = (now < doubleUntil ? 2 : 1) * goldenMult;
      const pts = Math.round(
        250 * mult * effectiveScoreMult * dualCardMult
      );
      setScore((s) => s + pts);
      setCombo((c) => c + 2);
      setMaxCombo((m) => Math.max(m, combo + 2));
      spawnElementParticles('[data-bingo-board]', 0.5, 0.55, 'overdrive');
      showToast(`¡Golpe de Asedio! +${pts} pts y +2 Combo`);
    }
  };

  // Toggle loadout skill (keep exactly 3 equipped)
  const toggleLoadoutSkill = (id: PowerUpId) => {
    soundEngine.playGrimoireEquip();
    haptics.scrub();
    updateProfile((prev) => {
      if (prev.loadout.includes(id)) {
        if (prev.loadout.length <= 1) return prev;
        return { ...prev, loadout: prev.loadout.filter((x) => x !== id) };
      }
      const next = [...prev.loadout, id];
      if (next.length > 3) next.shift();
      return { ...prev, loadout: next };
    });
  };

  // Toggle Mythic Relic (keep 1 to 2 equipped)
  const toggleRelic = (id: RelicId) => {
    soundEngine.playPowerUp();
    haptics.scrub();
    updateProfile((prev) => {
      const current: RelicId[] =
        prev.equippedRelics && prev.equippedRelics.length > 0
          ? prev.equippedRelics
          : ['chalice', 'crown'];
      if (current.includes(id)) {
        if (current.length <= 1) return prev;
        return { ...prev, equippedRelics: current.filter((x) => x !== id) };
      }
      const next = [...current, id];
      if (next.length > 2) next.shift();
      return { ...prev, equippedRelics: next };
    });
  };

  // Upgrade / Forge a Mythic Relic with coins
  const handleUpgradeRelic = (id: RelicId) => {
    const currentLevel = getRelicLevel(id, profile.relicLevels);
    const cost = getRelicUpgradeCost(currentLevel);
    if (cost === null || profile.coins < cost) return;

    soundEngine.playForge();
    haptics.forge();
    updateProfile((prev) => ({
      ...prev,
      coins: Math.max(0, prev.coins - cost),
      relicLevels: {
        ...(prev.relicLevels || {}),
        [id]: Math.min(MAX_RELIC_LEVEL, currentLevel + 1),
      },
    }));
  };

  // Claim a completed Daily Kingdom Quest
  const handleClaimQuest = (questId: string) => {
    const targetQuest = dailyQuestsState.quests.find((q) => q.id === questId);
    if (!targetQuest || targetQuest.claimed || targetQuest.progress < targetQuest.target) {
      return;
    }

    soundEngine.playVictory();
    haptics.bingo();
    updateProfile((prev) => {
      const currentQ = ensureDailyQuests(prev.dailyQuests, getTodayDateString());
      return {
        ...prev,
        coins: prev.coins + targetQuest.rewardCoins,
        freePowerTokens: prev.freePowerTokens + targetQuest.rewardTokens,
        dailyQuests: {
          ...currentQ,
          quests: currentQ.quests.map((q) =>
            q.id === questId ? { ...q, claimed: true } : q
          ),
        },
      };
    });

    const activeClanId = clanWarState.playerClanId || profile.clanId;
    if (activeClanId && targetQuest.rewardWarPoints > 0) {
      fetch('/api/clans/war-score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: profile.clientId,
          playerName: profile.name,
          avatarId: profile.avatarId,
          clanId: activeClanId,
          points: targetQuest.rewardWarPoints,
          won: true,
        }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data?.clans)) {
            setClanWarState({
              weekLabel: data.weekLabel,
              endsAtMs: data.endsAtMs,
              playerClanId: data.playerClanId,
              clans: data.clans,
            });
          }
        })
        .catch(() => {});
    }
  };

  const handleSelectCardCount = (count: 1 | 2) => {
    soundEngine.playGrimoireEquip();
    haptics.scrub();
    setCardCount(count);
    updateProfile((prev) => ({ ...prev, preferredCardCount: count }));
  };

  const handleSelectDaubStamp = (stampId: DaubStampId) => {
    soundEngine.playGrimoireEquip();
    haptics.scrub();
    updateProfile((prev) => ({ ...prev, daubStamp: stampId }));
  };

  const handleToggleSoftAssist = (enabled: boolean) => {
    soundEngine.playGrimoireEquip();
    haptics.scrub();
    updateProfile((prev) => ({ ...prev, softAssistEnabled: enabled }));
  };

  const handleToggleRelaxedMode = (enabled: boolean) => {
    soundEngine.playGrimoireEquip();
    haptics.scrub();
    updateProfile((prev) => ({ ...prev, relaxedMode: enabled }));
  };

  const handleSendEmote = useCallback(
    (text: string) => {
      if (phase !== 'PLAYING') return;
      soundEngine.playGrimoireEquip();
      haptics.scrub();
      setPlayerReaction(text);
      setTimeout(() => {
        setPlayerReaction((cur) => (cur === text ? null : cur));
      }, 2800);

      if (isPvpMatch && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'emote', text }));
      } else if (!isPvpMatch) {
        const replies = [
          '⚔️ ¡Acepto tu desafío!',
          '👑 ¡Nadie detiene mi tabla!',
          '🛡️ ¡Buen estandarte!',
          '🔥 ¡Este duelo arde!',
        ];
        if (Math.random() < 0.7) {
          const reply = replies[Math.floor(Math.random() * replies.length)];
          setTimeout(() => {
            setRivalReaction(reply);
            setTimeout(() => {
              setRivalReaction((cur) => (cur === reply ? null : cur));
            }, 2600);
          }, 850);
        }
      }
    },
    [isPvpMatch, phase]
  );

  const handleClaimDaily = (reward: DailyRewardDay) => {
    const today = getTodayDateString();
    if (profile.lastClaimDate === today) return;
    soundEngine.playVictory();
    updateProfile((prev) => {
      const next = {
        ...prev,
        coins: prev.coins + reward.coins,
        freePowerTokens: prev.freePowerTokens + reward.tokens,
        trophies: prev.trophies + reward.trophies,
        dailyStreak: prev.dailyStreak + 1,
        lastClaimDate: today,
      };
      syncProfileToServer(next);
      return next;
    });
  };

  const handleCopyInvite = () => {
    if (!pvpRoomCode) return;
    const url = `${window.location.origin}/?room=${pvpRoomCode}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const currentBall = calledBalls[0] || null;
  const recentBalls = calledBalls.slice(1, 5);
  const league = getLeagueInfo(profile.trophies);
  const nobilityRank = getNobilityRank(profile.wins);
  const activeStampMeta =
    DAUB_STAMPS.find((s) => s.id === (profile.daubStamp || 'classic')) ||
    DAUB_STAMPS[0];
  const selectedAvatar =
    AVATARS.find((a) => a.id === profile.avatarId) || AVATARS[0];
  const isDoubleActive = nowMs < doubleUntil;
  const isScanActive = nowMs < scanUntil;
  const isShieldActive = nowMs < shieldUntil;
  const isGoldenHour = phase === 'PLAYING' && timeLeftSec > 0 && timeLeftSec <= 20;
  const nextCampaignBoss =
    CAMPAIGN_BOSSES[
      Math.min(CAMPAIGN_BOSSES.length - 1, Math.max(0, profile.campaignStage ?? 0))
    ];

  return (
    <div onErrorCapture={(event) => { const target = event.target; if (target instanceof HTMLImageElement && (target.alt === '' || target.getAttribute('aria-hidden') === 'true' || target.closest('[aria-hidden="true"]'))) target.dataset.royalImageFailed = 'true'; }} onLoadCapture={(event) => { if (event.target instanceof HTMLImageElement) delete event.target.dataset.royalImageFailed; }} data-royal-stage={phase} data-royal-lobby-active={phase === 'LOBBY' ? 'true' : undefined} className="min-h-screen flex flex-col bg-[#0C0A0F] text-[#FAF5E8] relative overflow-x-hidden">
      {showSplash && (
        <SplashScreen
          onEnter={handleEnterFromSplash}
          muted={muted}
          onToggleMute={() => setMuted(soundEngine.toggleMute())}
        />
      )}

      {/* Medieval Torchlit Colosseum Backdrop + Warm Obsidian Scrim */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <img
          src={phase === 'LOBBY' ? royalHall : (phase === 'PLAYING' || phase === 'MATCHMAKING' || phase === 'ROUND_OVER') ? ({ classic: paintedClassic, mirror: paintedMirror, turbo: paintedTurbo }[arenaMode]) : GAME_ASSETS.arenaBackdrop}
          alt=""
          referrerPolicy="no-referrer"
          className="royal-hall-image w-full h-full object-cover object-center opacity-55"
        />
        <div className="royal-hall-scrim absolute inset-0 bg-gradient-to-b from-[#09070B]/78 via-[#0C0A0F]/68 to-[#08060A]/90" />
      </div>

      <VictoryCelebrationCanvas
        active={phase === 'ROUND_OVER' && Boolean(roundSummary?.won)}
      />
      <ParticleCanvas events={particles} />

      {/* 3-Zone Forged Iron & Burnished Bronze Marquee Bar */}
      <header
        className={`w-full border-b-2 border-amber-400/35 bg-gradient-to-b from-[#231926]/95 via-[#161119]/95 to-[#0D0A10]/95 backdrop-blur-md shadow-[0_12px_32px_rgba(0,0,0,0.75)] z-30 ${
          phase === 'PLAYING' ? 'relative' : 'sticky top-0'
        }`}
      >
        <div
          className={`max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-8 ${
            phase === 'PLAYING' ? 'h-11 sm:h-12' : 'h-16'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              if (phase === 'ROUND_OVER' || phase === 'PVP_WAITING') {
                closeSocket();
                setPhase('LOBBY');
              }
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left group"
          >
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-b from-amber-200 via-amber-400 to-amber-700 border-b-[3px] border-amber-950 shadow-[inset_0_1px_2px_rgba(255,255,255,0.75),0_4px_12px_rgba(217,119,6,0.45)] flex items-center justify-center font-display font-black text-stone-950 text-xs sm:text-sm transition-transform group-hover:scale-105">
              75
            </span>
            <span className="font-display text-base sm:text-xl font-black tracking-wide text-[#FAF3E0] drop-shadow">
              BINGO <span className="text-amber-300">KINGS</span>
            </span>
          </button>

          <nav aria-label="Navegacion del reino" className="flex items-center gap-1 sm:gap-2.5 text-xs sm:text-sm font-display font-bold text-[#EDE4D3]">
            <button
              type="button"
              onClick={() => setShowLeaderboard(true)}
              className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-[#141018] hover:bg-[#241B29] border border-amber-400/20 border-b-[3px] border-b-[#070509] shadow-[inset_0_1px_1px_rgba(255,220,165,0.12)] hover:text-amber-100 transition-all active:translate-y-[1px] whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
              <span className="hidden md:inline">Leyendas</span>
            </button>

            <button
              type="button"
              onClick={() => {
                refreshClanWar();
                setShowClansModal(true);
              }}
              className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-[#141018] hover:bg-[#241B29] border border-amber-400/25 border-b-[3px] border-b-[#070509] shadow-[inset_0_1px_1px_rgba(255,220,165,0.14)] hover:text-amber-100 transition-all active:translate-y-[1px] whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
              <span className="hidden xs:inline sm:inline">Clanes</span>
            </button>

            <button
              type="button"
              onClick={() => setShowQuestsModal(true)}
              className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl border border-b-[3px] shadow-[inset_0_1px_1px_rgba(255,220,165,0.14)] transition-all active:translate-y-[1px] whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                readyQuestsCount > 0
                  ? 'bg-gradient-to-b from-amber-400/25 to-amber-950/60 border-amber-300/70 border-b-amber-950 text-amber-100 hover:text-white'
                  : 'bg-[#141018] hover:bg-[#241B29] border-amber-400/20 border-b-[#070509] hover:text-amber-100'
              }`}
            >
              <ScrollText
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                  readyQuestsCount > 0 ? 'text-amber-300' : 'text-amber-300/75'
                }`}
              />
              <span>
                Misiones{readyQuestsCount > 0 ? ` (${readyQuestsCount})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowDailyRewards(true)}
              className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl border border-b-[3px] shadow-[inset_0_1px_1px_rgba(255,220,165,0.14)] transition-all active:translate-y-[1px] whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                hasUnclaimedDaily
                  ? 'bg-gradient-to-b from-emerald-500/25 to-emerald-950/60 border-emerald-400/60 border-b-emerald-950 text-emerald-200 hover:text-white'
                  : 'bg-[#141018] hover:bg-[#241B29] border-amber-400/20 border-b-[#070509] hover:text-amber-100'
              }`}
            >
              <Gift
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                  hasUnclaimedDaily ? 'text-emerald-300' : 'text-amber-300/75'
                }`}
              />
              <span className="hidden sm:inline">
                Tesoro{hasUnclaimedDaily ? ' · ¡Hoy!' : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowTutorialModal(true)}
              aria-label="Abrir tutorial"
              className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-[#141018] hover:bg-[#241B29] border border-amber-400/20 border-b-[3px] border-b-[#070509] shadow-[inset_0_1px_1px_rgba(255,220,165,0.12)] hover:text-amber-100 transition-all active:translate-y-[1px] whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
              <span className="hidden sm:inline">Tutorial</span>
            </button>

            <button
              type="button"
              onClick={() => setShowRulesModal(true)}
              className="hidden lg:flex px-3 py-1.5 rounded-xl bg-[#141018] hover:bg-[#241B29] border border-amber-400/20 border-b-[3px] border-b-[#070509] shadow-[inset_0_1px_1px_rgba(255,220,165,0.12)] hover:text-amber-100 transition-all active:translate-y-[1px] whitespace-nowrap shrink-0 items-center gap-1.5"
            >
              <HelpCircle className="w-4 h-4 text-amber-300" />
              <span>Códice</span>
            </button>
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setMusicEnabled(soundEngine.toggleMusic())}
              aria-label={musicEnabled ? 'Silenciar música' : 'Activar música'}
              className="px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-gradient-to-b from-[#2B212F] to-[#161119] hover:from-[#382A3E] hover:to-[#1F1723] border border-amber-400/25 border-b-[3px] border-b-[#070509] shadow-[inset_0_1px_1px_rgba(255,220,165,0.18)] text-xs font-display font-bold text-[#FAF3E0] flex items-center gap-1.5 transition-all active:translate-y-[1px] whitespace-nowrap shrink-0"
            >
              <Music
                className={`w-4 h-4 ${
                  musicEnabled && !muted ? 'text-amber-300' : 'text-stone-500'
                }`}
              />
              <span className="hidden md:inline">
                {musicEnabled ? 'Música' : 'Sin Música'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMuted(soundEngine.toggleMute())}
              aria-label={muted ? 'Activar efectos' : 'Silenciar efectos'}
              className="px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-gradient-to-b from-[#2B212F] to-[#161119] hover:from-[#382A3E] hover:to-[#1F1723] border border-amber-400/25 border-b-[3px] border-b-[#070509] shadow-[inset_0_1px_1px_rgba(255,220,165,0.18)] text-xs font-display font-bold text-[#FAF3E0] flex items-center gap-1.5 transition-all active:translate-y-[1px] whitespace-nowrap shrink-0"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-400" />
              )}
              <span className="hidden md:inline">{muted ? 'Silencio' : 'Efectos'}</span>
            </button>
          </div>
        </div>
      </header>

      <main
        className={`relative z-10 flex-1 w-full max-w-7xl mx-auto flex flex-col ${
          phase === 'PLAYING'
            ? 'px-2 sm:px-5 py-1 sm:py-2'
            : 'px-4 sm:px-6 py-4 sm:py-6'
        }`}
      >
        {/* ================= LOBBY ================= */}
        {phase === 'LOBBY' && (
          <div data-royal-lobby className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left / Main Arena + Modes + Grimoire Draft */}
            <section data-lobby-section={lobbySection} className="royal-main-column lg:col-span-7 flex flex-col gap-5">
              <div className="royal-lobby-tabs" role="group" aria-label="Preparación de partida">
                <button type="button" aria-pressed={lobbySection === 'arena'} aria-controls="royal-lobby-arena" onClick={() => setLobbySection('arena')}><Swords className="w-4 h-4" aria-hidden="true" /><span>Arena</span></button>
                <button type="button" aria-pressed={lobbySection === 'grimoire'} aria-controls="royal-lobby-grimoire" onClick={() => setLobbySection('grimoire')}><BookOpen className="w-4 h-4" aria-hidden="true" /><span>Grimorio</span><small>{profile.loadout.length}/3</small></button>
                <button type="button" aria-pressed={lobbySection === 'relics'} aria-controls="royal-lobby-relics" onClick={() => setLobbySection('relics')}><Sparkles className="w-4 h-4" aria-hidden="true" /><span>Reliquias</span><small>{equippedRelicIds.length}/2</small></button>
              </div>
              {/* Arena Mode Selector & Launch */}
              <div id="royal-lobby-arena" data-lobby-panel="arena" className="royal-panel rounded-[26px] p-[2px] bg-gradient-to-b from-amber-300/75 via-amber-600/45 to-stone-950 shadow-[0_22px_50px_rgba(0,0,0,0.82)]">
                <div className="rounded-[24px] bg-gradient-to-b from-[#261B29]/95 via-[#18121B]/95 to-[#0E0A11]/95 backdrop-blur-md p-5 sm:p-6 shadow-[inset_0_2px_4px_rgba(255,220,165,0.16),inset_0_-8px_18px_rgba(0,0,0,0.75)]">
                  <div className="royal-lobby-intro flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-xs font-display font-extrabold text-amber-300 tracking-wide mb-1.5">
                        Elige Campo de Batalla · 75 Orbes en Tiempo Real
                      </div>
                      <h1 className="font-display text-2xl sm:text-4xl font-black text-[#FAF3E0] leading-tight [text-wrap:balance] drop-shadow">
                        Duelo de acero, hechizos y Bingo rúnico.
                      </h1>
                    </div>
                    <div className="royal-hero-crest hidden sm:block p-[2px] rounded-2xl bg-gradient-to-b from-amber-200 via-amber-500 to-amber-900 shadow-[0_10px_28px_rgba(217,119,6,0.38)] shrink-0">
                      <div className="w-20 h-20 rounded-[14px] overflow-hidden bg-[#0A080C]">
                        <img
                          src={royalCrest}
                          alt="Blasón del Campeón"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 3D Enchanted Runic Orb Tray */}
                  <div className="royal-orb-tray mt-4 rounded-2xl bg-[#09070B] border border-amber-400/25 px-4 py-3 shadow-[inset_0_4px_12px_rgba(0,0,0,0.88)] flex items-center justify-between gap-2 overflow-x-auto">
                    <div className="flex items-center gap-3 sm:gap-4 mx-auto sm:mx-0">
                      <BingoBall3D letter="B" number={7} size="md" />
                      <BingoBall3D letter="I" number={24} size="md" />
                      <BingoBall3D letter="N" number={38} size="md" />
                      <BingoBall3D letter="G" number={52} size="md" />
                      <BingoBall3D letter="O" number={69} size="md" />
                    </div>
                    <span className="hidden xl:block text-xs font-display font-bold text-amber-200/85 whitespace-nowrap">
                      Orbes Rúnicos · 75 reliquias
                    </span>
                  </div>

                  {/* 3 Medieval Arenas as Sculpted War Plaques */}
                  <div className="royal-arena-grid mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(Object.keys(ARENA_MODES) as ArenaMode[]).map((modeKey) => {
                      const m = ARENA_MODES[modeKey];
                      const selected = arenaMode === modeKey;
                      return (
                        <button
                          key={modeKey}
                          type="button"
                          onClick={() => setArenaMode(modeKey)}
                          data-royal-arena={modeKey}
                          aria-pressed={selected}
                          className={`rounded-2xl p-3.5 text-left transition-all border-b-4 active:translate-y-[2px] active:border-b-2 ${
                            selected
                              ? 'bg-gradient-to-b from-amber-400/25 via-amber-700/20 to-[#1B1316] border border-amber-300 border-b-amber-700 text-[#FAF3E0] shadow-[0_8px_22px_rgba(217,119,6,0.28),inset_0_1px_2px_rgba(255,235,190,0.28)]'
                              : 'bg-gradient-to-b from-[#251D29] to-[#140F17] border border-amber-400/15 border-b-[#070509] text-stone-300 hover:border-amber-300/45 shadow-[inset_0_1px_1px_rgba(255,220,165,0.1)]'
                          }`}
                        >
                          <div className="royal-arena-art" aria-hidden="true" />
                          <div className="royal-arena-title flex items-center justify-between gap-2">
                            <span className="font-display font-extrabold text-sm text-[#FAF3E0]">
                              {m.name}
                            </span>
                            {selected && (
                              <span className="w-2.5 h-2.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)] shrink-0" />
                            )}
                          </div>
                          <div className="text-xs text-stone-300/90 mt-1 leading-snug">
                            {m.subtitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Daily Kingdom Blessing Banner */}
                  <div className="royal-lobby-blessing mt-4 rounded-xl bg-[#09070B] border border-amber-400/25 px-3.5 py-2.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                      <span className="font-display font-extrabold text-amber-200 truncate">
                        Bendición de Hoy: {dailyBlessing.name}
                      </span>
                    </div>
                    <span className="font-mono-tabular font-bold text-emerald-300">
                      {dailyBlessing.effectDesc}
                    </span>
                  </div>

                  {/* Dual-Card Royal Challenge Selector + Launch */}
                  <div className="royal-lobby-options mt-4 pt-4 border-t border-amber-400/15 flex flex-col gap-3.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleSelectCardCount(1)}
                        data-royal-count="1"
                        aria-pressed={cardCount === 1}
                        className={`rounded-xl px-3.5 py-2.5 text-left border-b-[3px] transition-all active:translate-y-[1px] ${
                          cardCount === 1
                            ? 'bg-gradient-to-b from-amber-400/25 to-[#1B1316] border border-amber-300 border-b-amber-800 text-[#FAF3E0] shadow'
                            : 'bg-[#09070B] border border-amber-400/15 border-b-black text-stone-300 hover:border-amber-400/35'
                        }`}
                      >
                        <div className="font-display font-extrabold text-xs sm:text-sm">
                          1 Cartón · Clásico
                        </div>
                        <div className="text-[11px] text-stone-400 mt-0.5">
                          Enfoque táctico puro
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectCardCount(2)}
                        data-royal-count="2"
                        aria-pressed={cardCount === 2}
                        className={`rounded-xl px-3.5 py-2.5 text-left border-b-[3px] transition-all active:translate-y-[1px] ${
                          cardCount === 2
                            ? 'bg-gradient-to-b from-amber-400/25 to-[#1B1316] border border-amber-300 border-b-amber-800 text-[#FAF3E0] shadow'
                            : 'bg-[#09070B] border border-amber-400/15 border-b-black text-stone-300 hover:border-amber-400/35'
                        }`}
                      >
                        <div className="font-display font-extrabold text-xs sm:text-sm flex items-center justify-between gap-1">
                          <span>2 Cartones · Real</span>
                          <span className="font-mono-tabular text-[10px] font-black text-emerald-300">
                            +25% pts
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-400 mt-0.5">
                          Doble pergamino simultáneo
                        </div>
                      </button>
                    </div>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none text-xs sm:text-sm rounded-xl bg-[#09070B] border border-amber-400/20 px-3.5 py-2.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]">
                      <input
                        type="checkbox"
                        checked={useTurboStart && profile.freePowerTokens > 0}
                        disabled={profile.freePowerTokens <= 0}
                        onChange={(e) => setUseTurboStart(e.target.checked)}
                        className="w-4 h-4 accent-amber-400 rounded"
                      />
                      <span className="font-display font-bold text-[#FAF3E0]">
                        Carga de Maná Inicial (75% ⚡)
                      </span>
                      <span className="text-amber-300 font-mono-tabular font-bold ml-auto">
                        {profile.freePowerTokens} sellos
                      </span>
                    </label>

                    {/* Intuitive Gameplay Assists */}
                    <div className="royal-lobby-assists grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className="flex items-center gap-2.5 cursor-pointer select-none text-xs rounded-xl bg-[#09070B] border border-sky-400/20 px-3 py-2 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]">
                        <input
                          type="checkbox"
                          checked={softAssistEnabled}
                          onChange={(e) => handleToggleSoftAssist(e.target.checked)}
                          className="w-4 h-4 accent-sky-400 rounded shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[#FAF3E0] truncate">
                            Asistencia de Orbes
                          </div>
                          <div className="text-[10px] text-stone-400 truncate">
                            Brillo suave en bolas ya cantadas
                          </div>
                        </div>
                      </label>

                      <label className="flex items-center gap-2.5 cursor-pointer select-none text-xs rounded-xl bg-[#09070B] border border-emerald-400/20 px-3 py-2 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]">
                        <input
                          type="checkbox"
                          checked={relaxedMode}
                          onChange={(e) => handleToggleRelaxedMode(e.target.checked)}
                          className="w-4 h-4 accent-emerald-400 rounded shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[#FAF3E0] truncate">
                            Ritmo Relajado (IA)
                          </div>
                          <div className="text-[10px] text-stone-400 truncate">
                            Bolas más pausadas y sin bloqueo
                          </div>
                        </div>
                      </label>
                    </div>

                    <div className="royal-lobby-launch grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={startBotBattle}
                        data-royal-launch="duel"
                        className="py-3.5 px-4 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-500 to-orange-700 hover:from-amber-200 hover:to-orange-600 border-b-[5px] border-amber-950 text-stone-950 font-display font-black text-sm shadow-[inset_0_2px_2px_rgba(255,255,255,0.65),0_10px_24px_rgba(217,119,6,0.35)] flex items-center justify-center gap-2 transition-all active:translate-y-[3px] active:border-b-2 whitespace-nowrap"
                      >
                        <Play className="w-4 h-4 fill-stone-950" />
                        <span>Duelo IA</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowCampaignModal(true)}
                        data-royal-launch="campaign"
                        className="py-3.5 px-4 rounded-2xl bg-gradient-to-b from-rose-400 via-rose-600 to-red-900 hover:from-rose-300 hover:to-red-800 border-b-[5px] border-red-950 text-[#FFF8EB] font-display font-black text-sm shadow-[inset_0_2px_2px_rgba(255,255,255,0.35),0_10px_24px_rgba(225,29,72,0.28)] flex items-center justify-center gap-2 transition-all active:translate-y-[3px] active:border-b-2 whitespace-nowrap"
                      >
                        <Crown className="w-4 h-4 text-amber-200" />
                        <span>Torneo ({Math.min(5, profile.campaignStage ?? 0)}/5)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => connectPvpSocket({ type: 'quick_pvp' })}
                        data-royal-launch="pvp"
                        className="py-3.5 px-4 rounded-2xl bg-gradient-to-b from-emerald-300 via-emerald-500 to-teal-700 hover:from-emerald-200 hover:to-teal-600 border-b-[5px] border-teal-950 text-stone-950 font-display font-black text-sm shadow-[inset_0_2px_2px_rgba(255,255,255,0.65),0_10px_24px_rgba(16,185,129,0.28)] flex items-center justify-center gap-2 transition-all active:translate-y-[3px] active:border-b-2 whitespace-nowrap"
                      >
                        <Swords className="w-4 h-4" />
                        <span>Justa PvP</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 8-Skill Grimoire Draft */}
              <div id="royal-lobby-grimoire" data-lobby-panel="grimoire" className="royal-panel rounded-[24px] p-[2px] bg-gradient-to-b from-amber-300/55 via-stone-600/40 to-stone-950 shadow-[0_18px_38px_rgba(0,0,0,0.75)]">
                <div className="rounded-[22px] bg-gradient-to-b from-[#231B26]/95 via-[#16121A]/95 to-[#0D0A10]/95 p-5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.12),inset_0_-6px_14px_rgba(0,0,0,0.7)]">
                  <div className="flex items-center justify-between gap-2 mb-3.5">
                    <div>
                      <h2 className="font-display font-black text-base text-[#FAF3E0] drop-shadow">
                        Grimorio Táctico Pre-Batalla
                      </h2>
                      <p className="text-xs text-stone-300">
                        Equipa 3 hechizos o reliquias de nuestro arsenal de 8 artes
                      </p>
                    </div>
                    <span className="rounded-xl bg-[#09070B] border border-amber-400/35 px-3 py-1 font-mono-tabular font-black text-xs text-amber-300 shadow-[inset_0_2px_5px_rgba(0,0,0,0.8)] shrink-0">
                      {profile.loadout.length}/3 equipados
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {POWERUP_CATALOG.map((skill) => {
                      const equipped = profile.loadout.includes(skill.id);
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          onClick={() => toggleLoadoutSkill(skill.id)}
                          data-royal-spell
                          aria-pressed={equipped}
                          className={`rounded-2xl p-3 text-left transition-all flex flex-col justify-between gap-2 border-b-4 active:translate-y-[2px] active:border-b-2 ${
                            equipped
                              ? 'bg-gradient-to-b from-amber-400/25 via-amber-700/20 to-[#1B1316] border border-amber-300 border-b-amber-700 text-[#FAF3E0] shadow-[0_6px_16px_rgba(217,119,6,0.25),inset_0_1px_2px_rgba(255,235,190,0.25)]'
                              : 'bg-gradient-to-b from-[#261E2B] to-[#130E16] border border-amber-400/15 border-b-[#070509] text-stone-300 hover:border-amber-300/45 shadow-[inset_0_1px_1px_rgba(255,220,165,0.1)]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="w-8 h-8 rounded-xl bg-[#09070B] border border-amber-400/20 shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)] flex items-center justify-center">
                              <RoyalSpellArt id={skill.id} />
                            </div>
                            <span className="font-mono-tabular text-[11px] font-black text-amber-300 bg-[#09070B] border border-amber-400/20 rounded-lg px-2 py-0.5">
                              {skill.cost}⚡
                            </span>
                          </div>
                          <div>
                            <div className="font-display font-extrabold text-xs text-[#FAF3E0]">
                              {skill.name}
                            </div>
                            <div className="text-[11px] text-stone-300/85 leading-tight mt-0.5">
                              {skill.shortDesc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Passive Mythic Relics Showcase, Equip & Forge Upgrade */}
              <div id="royal-lobby-relics" data-lobby-panel="relics" className="royal-panel rounded-[24px] p-[2px] bg-gradient-to-b from-amber-300/65 via-amber-700/40 to-stone-950 shadow-[0_18px_38px_rgba(0,0,0,0.75)]">
                <div className="rounded-[22px] bg-gradient-to-b from-[#231B26]/95 via-[#16121A]/95 to-[#0D0A10]/95 p-5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.12),inset_0_-6px_14px_rgba(0,0,0,0.7)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h2 className="font-display font-black text-base text-[#FAF3E0] drop-shadow flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>Forja de Reliquias Míticas</span>
                      </h2>
                      <p className="text-xs text-stone-300">
                        Equipa hasta 2 reliquias y fórjalas con oro hasta Nivel 5
                      </p>
                    </div>
                    <span className="rounded-xl bg-[#09070B] border border-amber-400/35 px-3 py-1 font-mono-tabular font-black text-xs text-amber-300 shadow-[inset_0_2px_5px_rgba(0,0,0,0.8)] shrink-0">
                      {equippedRelicIds.length}/2 equipadas
                    </span>
                  </div>

                  {/* Active Combined Bonuses Strip */}
                  <div className="mb-3.5 rounded-xl bg-[#09070B] border border-amber-400/25 px-3.5 py-2 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-display font-bold text-amber-200">
                      Aura Pasiva Total:
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5 font-mono-tabular font-black">
                      <span className="text-cyan-300">
                        Vel. Maná ×{relicBonuses.manaSpeedMult.toFixed(2)}
                      </span>
                      <span className="text-emerald-300">
                        +{relicBonuses.passiveManaPerSec.toFixed(1)}⚡/s
                      </span>
                      <span className="text-amber-300">
                        +{Math.round((relicBonuses.scoreBonusMult - 1) * 100)}% Puntos
                      </span>
                      {relicBonuses.bingoBonusMult > 1 && (
                        <span className="text-rose-300">
                          +{Math.round((relicBonuses.bingoBonusMult - 1) * 100)}% Bingo
                        </span>
                      )}
                      {relicBonuses.startManaBonus > 0 && (
                        <span className="text-sky-300">
                          +{relicBonuses.startManaBonus}⚡ inicial
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {MYTHIC_RELICS.map((relic) => {
                      const equipped = equippedRelicIds.includes(relic.id);
                      const level = getRelicLevel(relic.id, profile.relicLevels);
                      const upgradeCost = getRelicUpgradeCost(level);
                      const canAfford =
                        upgradeCost !== null && profile.coins >= upgradeCost;
                      const scaled = getRelicStatsAtLevel(relic, level);
                      const frameAura =
                        level >= 5
                          ? 'from-yellow-200 via-amber-400 to-orange-700 shadow-[0_0_20px_rgba(251,191,36,0.65)]'
                          : level >= 3
                          ? 'from-cyan-200 via-amber-400 to-amber-800 shadow-[0_0_16px_rgba(34,211,238,0.45)]'
                          : equipped
                          ? 'from-amber-200 via-amber-400 to-amber-800 shadow-[0_0_14px_rgba(251,191,36,0.35)]'
                          : 'from-stone-600 to-stone-800';

                      return (
                        <div
                          key={relic.id}
                          className={`rounded-2xl p-3 transition-all flex flex-col justify-between gap-2.5 border-b-4 ${
                            equipped
                              ? 'bg-gradient-to-b from-amber-400/22 via-amber-700/18 to-[#1B1316] border border-amber-300 border-b-amber-700 text-[#FAF3E0] shadow-[0_8px_18px_rgba(217,119,6,0.25),inset_0_1px_2px_rgba(255,235,190,0.24)]'
                              : 'bg-gradient-to-b from-[#261E2B] to-[#130E16] border border-amber-400/15 border-b-[#070509] text-stone-300 shadow-[inset_0_1px_1px_rgba(255,220,165,0.1)]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleRelic(relic.id)}
                            className="flex items-center gap-3 text-left w-full group"
                          >
                            <div
                              className={`w-16 h-16 rounded-xl p-[2px] shrink-0 bg-gradient-to-b ${frameAura}`}
                            >
                              <div className="w-full h-full rounded-[10px] overflow-hidden bg-[#09070B]">
                                <img
                                  src={GAME_ASSETS[relic.imageKey]}
                                  alt={relic.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                />
                              </div>
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="font-display font-extrabold text-xs sm:text-sm text-[#FAF3E0] truncate">
                                  {relic.name}
                                </span>
                                <span className="font-mono-tabular text-[10px] font-black text-amber-200 shrink-0">
                                  Nv. {level}/{MAX_RELIC_LEVEL}
                                </span>
                              </div>
                              <div className="text-[11px] font-mono-tabular font-bold text-cyan-300 mt-1">
                                +{scaled.passiveManaPerSec.toFixed(1)}⚡/s · ×{scaled.manaSpeedMult.toFixed(2)} maná · +{Math.round((scaled.scoreBonusMult - 1) * 100)}% pts
                              </div>
                              <div className="text-[10px] text-stone-300/90 mt-0.5 flex items-center gap-1.5">
                                <span>{equipped ? 'Equipada' : 'Toca para equipar'}</span>
                                {scaled.startManaBonus > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>+{scaled.startManaBonus}⚡ inicial</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </button>

                          <div className="pt-2 border-t border-amber-400/15 flex items-center justify-between gap-2">
                            {upgradeCost !== null ? (
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => handleUpgradeRelic(relic.id)}
                                className={`w-full py-1.5 px-3 rounded-xl text-[11px] font-display font-black flex items-center justify-center gap-1.5 border-b-[3px] transition-all active:translate-y-[1px] ${
                                  canAfford
                                    ? 'bg-gradient-to-b from-amber-300 to-amber-600 hover:from-amber-200 hover:to-amber-500 border-amber-950 text-stone-950 shadow'
                                    : 'bg-[#0C090F] border-black text-stone-500 cursor-not-allowed'
                                }`}
                              >
                                <Hammer className="w-3.5 h-3.5" />
                                <span>Forjar Nv. {level + 1}</span>
                                <span className="font-mono-tabular inline-flex items-center gap-0.5 ml-1">
                                  · {upgradeCost} <Coins className="w-3 h-3" />
                                </span>
                              </button>
                            ) : (
                              <div className="w-full py-1.5 px-3 rounded-xl bg-amber-500/15 border border-amber-300/40 text-center text-[11px] font-display font-black text-amber-200">
                                ✦ Reliquia Maestra (Nivel Máximo)
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Right Column: Champion Profile, Private Citadel Room & Shortcuts */}
            <aside className="royal-side-column lg:col-span-5 flex flex-col gap-5">
              {/* Champion Plaque */}
              <div className="royal-panel rounded-[24px] p-[2px] bg-gradient-to-b from-amber-300/65 via-amber-700/40 to-stone-950 shadow-[0_18px_38px_rgba(0,0,0,0.75)]">
                <div className="rounded-[22px] bg-gradient-to-b from-[#231B26]/95 via-[#16121A]/95 to-[#0D0A10]/95 p-5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.12),inset_0_-6px_14px_rgba(0,0,0,0.7)] flex flex-col gap-4">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`royal-profile-emblem w-14 h-14 rounded-2xl bg-gradient-to-br ${selectedAvatar.bg} border-2 border-amber-200/50 shadow-[inset_0_2px_4px_rgba(255,255,255,0.45),0_6px_14px_rgba(0,0,0,0.65)] flex items-center justify-center text-2xl shrink-0`}
                    >
                      <RoyalEmblem id={selectedAvatar.id} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <label
                        htmlFor="player-name"
                        className="text-xs font-display font-bold text-amber-200/90 block mb-1"
                      >
                        Tu Título de Campeón
                      </label>
                      <input
                        id="player-name"
                        type="text"
                        maxLength={18}
                        value={profile.name}
                        onChange={(e) =>
                          updateProfile((prev) => ({ ...prev, name: e.target.value }))
                        }
                        className="w-full px-3.5 py-2 rounded-xl bg-[#09070B] border border-amber-400/20 shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)] text-sm font-display font-bold text-[#FAF3E0] focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    {AVATARS.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() =>
                          updateProfile((prev) => ({ ...prev, avatarId: av.id }))
                        }
                        aria-label={`Elegir emblema ${av.label}`}
                        aria-pressed={profile.avatarId === av.id}
                        data-royal-emblem
                        className={`flex-1 py-2 rounded-xl border-b-[3px] text-lg transition-all active:translate-y-[1px] ${
                          profile.avatarId === av.id
                            ? 'bg-gradient-to-b from-amber-400/30 to-amber-700/25 border border-amber-300 border-b-amber-700 shadow-[0_4px_12px_rgba(217,119,6,0.28)]'
                            : 'bg-[#100C13] border border-amber-400/15 border-b-[#070509] hover:border-amber-300/40'
                        }`}
                      >
                        <RoyalEmblem id={av.id} />
                      </button>
                    ))}
                  </div>

                  <div className="royal-stats grid grid-cols-3 gap-2.5 pt-2 border-t border-amber-400/15">
                    <div className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3 shadow-[inset_0_3px_8px_rgba(0,0,0,0.8)]">
                      <div className="text-[11px] text-stone-400">Nobleza · Coronas</div>
                      <div className={`font-display font-extrabold text-sm ${nobilityRank.color}`}>
                        {nobilityRank.title}
                      </div>
                      <div className="font-mono-tabular font-black text-base text-[#FAF3E0]">
                        {profile.trophies.toLocaleString('es-ES')} 🏆
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3 shadow-[inset_0_3px_8px_rgba(0,0,0,0.8)]">
                      <div className="text-[11px] text-stone-400">Oro Real</div>
                      <div className="font-mono-tabular font-black text-base text-amber-300 mt-1">
                        {profile.coins.toLocaleString('es-ES')}
                      </div>
                      <div className="text-[11px] text-stone-400 font-mono-tabular">
                        Récord {profile.bestScore.toLocaleString('es-ES')}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3 shadow-[inset_0_3px_8px_rgba(0,0,0,0.8)]">
                      <div className="text-[11px] text-stone-400">Victorias</div>
                      <div className="font-mono-tabular font-black text-base text-emerald-300 mt-1">
                        {profile.wins}/{profile.gamesPlayed}
                      </div>
                      <div className="text-[11px] text-stone-400 font-mono-tabular">
                        Racha {profile.winStreak} 🔥
                      </div>
                    </div>
                  </div>

                  {/* Quick Chronicle / Daub Stamp + Mobile Haptics Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setShowChronicleModal(true)}
                      className="rounded-xl bg-[#09070B] border border-amber-400/20 hover:border-amber-300/50 px-3 py-2 flex items-center justify-between gap-2 text-xs transition-colors"
                    >
                      <span className="flex items-center gap-1.5 font-display font-bold text-amber-200 truncate">
                        <span>{activeStampMeta.symbol}</span>
                        <span className="truncate">Sello: {activeStampMeta.name}</span>
                      </span>
                      <span className="text-amber-300 font-display font-black shrink-0">
                        Crónica
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setHapticsEnabled(haptics.toggle())}
                      className="rounded-xl bg-[#09070B] border border-amber-400/15 hover:border-amber-400/35 px-3 py-2 flex items-center justify-between gap-2 text-xs transition-colors"
                    >
                      <span className="flex items-center gap-1.5 font-display font-bold text-[#EDE4D3] truncate">
                        <Smartphone className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span className="truncate">Vibración móvil</span>
                      </span>
                      <span
                        className={`font-mono-tabular font-black shrink-0 ${
                          hapticsEnabled ? 'text-emerald-300' : 'text-stone-500'
                        }`}
                      >
                        {hapticsEnabled ? 'Activa' : 'Off'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Private PvP Citadel Room Box */}
              <div className="royal-panel rounded-[24px] p-[2px] bg-gradient-to-b from-emerald-400/55 via-stone-600/40 to-stone-950 shadow-[0_16px_34px_rgba(0,0,0,0.72)]">
                <div className="rounded-[22px] bg-gradient-to-b from-[#231B26]/95 via-[#16121A]/95 to-[#0D0A10]/95 p-5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.12),inset_0_-6px_14px_rgba(0,0,0,0.7)] flex flex-col gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-b from-emerald-300 to-teal-700 border-b-2 border-teal-950 flex items-center justify-center shadow">
                      <Users className="w-4 h-4 text-stone-950" />
                    </div>
                    <h2 className="font-display font-black text-sm text-[#FAF3E0]">
                      Ciudadela Privada con Aliados (En Vivo)
                    </h2>
                  </div>

                  {pvpError && (
                    <div className="text-xs font-semibold text-rose-200 bg-rose-950/60 border border-rose-400/60 rounded-xl px-3 py-2">
                      {pvpError}
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Código (ej. A7K2)"
                      maxLength={6}
                      value={joinCodeInput}
                      onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-[#09070B] border border-amber-400/20 shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)] text-sm font-mono-tabular font-black text-[#FAF3E0] uppercase focus:outline-none focus:border-emerald-400"
                    />
                    <button
                      type="button"
                      disabled={joinCodeInput.trim().length < 3}
                      onClick={() =>
                        connectPvpSocket({ type: 'join_room', roomCode: joinCodeInput })
                      }
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 disabled:from-stone-800 disabled:to-stone-900 disabled:border-stone-950 disabled:text-stone-500 border-b-4 border-amber-800 text-stone-950 font-display font-black text-xs whitespace-nowrap shrink-0 transition-all active:translate-y-[2px] active:border-b-2"
                    >
                      Unirse
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => connectPvpSocket({ type: 'create_room' })}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-b from-[#2B212F] to-[#17121B] hover:from-[#382A3E] hover:to-[#211926] border border-amber-400/25 border-b-4 border-b-[#070509] shadow-[inset_0_1px_1px_rgba(255,220,165,0.18)] text-xs font-display font-extrabold text-[#FAF3E0] transition-all active:translate-y-[2px] active:border-b-2"
                  >
                    Forjar Sala Privada ({activeArena.name})
                  </button>
                </div>
              </div>

              {/* Medieval Brotherhood & Weekly Clan War Card */}
              {(() => {
                const currentClanId = clanWarState.playerClanId || profile.clanId;
                const myClan = clanWarState.clans.find((c) => c.id === currentClanId);
                const myRank = myClan
                  ? clanWarState.clans.findIndex((c) => c.id === myClan.id) + 1
                  : null;
                const emblem = myClan
                  ? CLAN_EMBLEMS[myClan.emblemId] || CLAN_EMBLEMS.lion
                  : null;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      refreshClanWar();
                      setShowClansModal(true);
                    }}
                    className="w-full rounded-[22px] p-[2px] bg-gradient-to-b from-amber-300/65 via-amber-700/40 to-stone-950 shadow-[0_14px_30px_rgba(0,0,0,0.7)] text-left transition-all active:translate-y-[1px] group"
                  >
                    <div className="rounded-[20px] bg-gradient-to-b from-[#231B26]/95 via-[#16121A]/95 to-[#0D0A10]/95 p-4 flex items-center justify-between gap-3 shadow-[inset_0_2px_4px_rgba(255,220,165,0.12)]">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 border ${
                            emblem
                              ? `bg-gradient-to-br ${emblem.bg} ${emblem.border}`
                              : 'bg-[#09070B] border-amber-400/25'
                          }`}
                        >
                          {emblem ? <RoyalClanEmblem id={emblem.id} /> : <Shield className="w-5 h-5 text-amber-300" />}
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-black text-sm text-[#FAF3E0] truncate group-hover:text-amber-200 transition-colors">
                            {myClan
                              ? `[${myClan.tag}] ${myClan.name}`
                              : 'Clanes Medievales · Guerras Semanales'}
                          </div>
                          <div className="text-xs text-stone-300 mt-0.5 truncate">
                            {myClan
                              ? `Puesto #${myRank} · ${myClan.warPoints.toLocaleString('es-ES')} pts guerra · Nv. ${myClan.level}`
                              : 'Únete a una Hermandad, dona oro y conquista el botín'}
                          </div>
                        </div>
                      </div>
                      <span className="px-3 py-1.5 rounded-xl bg-[#09070B] border border-amber-400/30 text-xs font-display font-bold text-amber-300 whitespace-nowrap shrink-0">
                        {myClan ? 'Bastión' : 'Explorar'}
                      </span>
                    </div>
                  </button>
                );
              })()}

              {/* Daily Quests, Campaign, Daily Treasure & Chronicle Shortcuts */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowQuestsModal(true)}
                  className={`rounded-2xl p-3.5 text-left transition-all flex items-center justify-between gap-2.5 border-b-4 active:translate-y-[2px] active:border-b-2 ${
                    readyQuestsCount > 0
                      ? 'bg-gradient-to-b from-amber-500/25 via-amber-900/35 to-[#171109] border border-amber-300 border-b-amber-950 shadow-[0_8px_20px_rgba(245,158,11,0.25)]'
                      : 'bg-gradient-to-b from-[#231B26] to-[#120E15] border border-amber-400/15 border-b-[#070509] hover:border-amber-300/45 shadow-[inset_0_1px_1px_rgba(255,220,165,0.12)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-display font-extrabold text-xs sm:text-sm text-[#FAF3E0] truncate">
                      Misiones
                    </div>
                    <div className="text-[11px] text-stone-300 mt-0.5 truncate">
                      {readyQuestsCount > 0
                        ? `${readyQuestsCount} por reclamar`
                        : `${dailyQuestsState.quests.filter((q) => q.claimed).length}/3 hoy`}
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-[#09070B] border border-amber-400/20 flex items-center justify-center shrink-0">
                    <ScrollText
                      className={`w-4 h-4 ${
                        readyQuestsCount > 0 ? 'text-amber-300' : 'text-amber-300/75'
                      }`}
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCampaignModal(true)}
                  className="rounded-2xl p-3.5 bg-gradient-to-b from-rose-500/20 via-[#23151B] to-[#120E15] border border-rose-400/30 border-b-4 border-b-[#070509] hover:border-rose-300/60 shadow-[inset_0_1px_1px_rgba(255,220,165,0.12)] text-left transition-all active:translate-y-[2px] active:border-b-2 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="font-display font-extrabold text-xs sm:text-sm text-[#FAF3E0] truncate">
                      Campaña PvE
                    </div>
                    <div className="text-[11px] text-rose-200/90 mt-0.5 truncate">
                      {nextCampaignBoss.name}
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-[#09070B] border border-rose-400/30 flex items-center justify-center shrink-0">
                    <Crown className="w-4 h-4 text-amber-300" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setShowDailyRewards(true)}
                  className={`rounded-2xl p-3.5 text-left transition-all flex items-center justify-between gap-2.5 border-b-4 active:translate-y-[2px] active:border-b-2 ${
                    hasUnclaimedDaily
                      ? 'bg-gradient-to-b from-emerald-500/25 via-emerald-900/35 to-[#0D1615] border border-emerald-400 border-b-emerald-950 shadow-[0_8px_20px_rgba(16,185,129,0.25)]'
                      : 'bg-gradient-to-b from-[#231B26] to-[#120E15] border border-amber-400/15 border-b-[#070509] hover:border-amber-300/45 shadow-[inset_0_1px_1px_rgba(255,220,165,0.12)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-display font-extrabold text-xs sm:text-sm text-[#FAF3E0] truncate">
                      Tesoro Diario
                    </div>
                    <div className="text-[11px] text-stone-300 mt-0.5 truncate">
                      {hasUnclaimedDaily
                        ? '¡Listo hoy!'
                        : `Racha: ${profile.dailyStreak}d`}
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-[#09070B] border border-amber-400/20 flex items-center justify-center shrink-0">
                    <Gift
                      className={`w-4 h-4 ${
                        hasUnclaimedDaily ? 'text-emerald-300' : 'text-amber-300/70'
                      }`}
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setShowChronicleModal(true)}
                  className="rounded-2xl p-3.5 bg-gradient-to-b from-[#231B26] to-[#120E15] border border-amber-400/15 border-b-4 border-b-[#070509] hover:border-amber-300/45 shadow-[inset_0_1px_1px_rgba(255,220,165,0.12)] text-left transition-all active:translate-y-[2px] active:border-b-2 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="font-display font-extrabold text-xs sm:text-sm text-[#FAF3E0] truncate">
                      Crónica Real
                    </div>
                    <div className="text-[11px] text-stone-300 mt-0.5 truncate">
                      {nobilityRank.title} · Sellos
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-[#09070B] border border-amber-400/20 flex items-center justify-center shrink-0">
                    <History className="w-4 h-4 text-amber-300" />
                  </div>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* ================= PVP WAITING ROOM ================= */}
        {phase === 'PVP_WAITING' && (
          <div data-royal-view="waiting" className="flex-1 flex items-center justify-center py-10">
            <div className="royal-stage-panel w-full max-w-md rounded-[26px] p-[3px] bg-gradient-to-b from-emerald-300/65 via-amber-500/40 to-stone-950 shadow-[0_24px_50px_rgba(0,0,0,0.85)]">
              <div className="rounded-[23px] bg-gradient-to-b from-[#231B26] via-[#16121A] to-[#0D0A10] p-7 text-center shadow-[inset_0_2px_4px_rgba(255,220,165,0.16)]">
                <div className="royal-stage-crest" aria-hidden="true"><RoyalEmblem id="gem" /></div>
                <div className="text-xs font-display font-extrabold text-emerald-300 mb-1">
                  {activeArena.name} · Justa en Vivo
                </div>
                <h2 className="font-display text-2xl font-black text-[#FAF3E0] mb-2 drop-shadow">
                  {pvpRoomCode ? `Ciudadela ${pvpRoomCode}` : 'Buscando Retador...'}
                </h2>
                <p className="text-sm text-stone-300 mb-5">{pvpStatusMsg}</p>

                {pvpRoomCode && (
                  <div className="rounded-2xl bg-[#09070B] border border-amber-400/30 p-4 mb-5 shadow-[inset_0_4px_12px_rgba(0,0,0,0.88)] flex flex-col items-center gap-3">
                    <div className="font-mono-tabular font-black text-3xl tracking-widest text-amber-300 drop-shadow">
                      {pvpRoomCode}
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyInvite}
                      className="px-4 py-2 rounded-xl bg-gradient-to-b from-[#2B212F] to-[#161119] hover:from-[#382A3E] hover:to-[#211926] border border-amber-400/25 border-b-[3px] border-b-[#070509] text-xs font-display font-bold text-[#FAF3E0] flex items-center gap-1.5 transition-all active:translate-y-[1px]"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-400" />
                          <span>¡Sello copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 text-amber-400" />
                          <span>Copiar enlace de desafío</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={startBotBattle}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-500 to-orange-700 hover:from-amber-200 hover:to-orange-600 border-b-[5px] border-amber-950 text-stone-950 font-display font-black text-sm shadow-[inset_0_2px_2px_rgba(255,255,255,0.65)] transition-all active:translate-y-[2px] active:border-b-2"
                  >
                    Luchar ya contra Campeón IA
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeSocket();
                      setPhase('LOBBY');
                    }}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-b from-[#29202D] to-[#151018] border border-amber-400/20 border-b-[3px] border-b-[#070509] text-stone-200 hover:text-white font-display font-bold text-xs transition-all active:translate-y-[1px]"
                  >
                    Retirarse al bastión
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= MATCHMAKING (BOT) ================= */}
        {phase === 'MATCHMAKING' && rival && (
          <div data-royal-view="matchmaking" className="flex-1 flex items-center justify-center py-10">
            <div className="royal-champions-versus royal-stage-panel w-full max-w-md rounded-[26px] p-[3px] bg-gradient-to-b from-amber-300/75 via-amber-600/45 to-stone-950 shadow-[0_24px_50px_rgba(0,0,0,0.85)]">
              <div className="rounded-[23px] bg-gradient-to-b from-[#231B26] via-[#16121A] to-[#0D0A10] p-8 text-center shadow-[inset_0_2px_4px_rgba(255,220,165,0.16)]">
                <div className="text-xs font-display font-extrabold text-amber-300 tracking-wide mb-2">
                  {activeArena.name}
                </div>
                <h2 className="font-display text-2xl font-black text-[#FAF3E0] mb-6 drop-shadow">
                  ¡Retador en la Arena!
                </h2>

                <div className="royal-duel-lineup rounded-2xl bg-[#09070B] border border-amber-400/20 p-5 mb-6 shadow-[inset_0_4px_12px_rgba(0,0,0,0.88)] flex items-center justify-center gap-6">
                  <div className="flex flex-col items-center gap-2">
                    <div
                      className={`royal-versus-emblem w-16 h-16 rounded-2xl bg-gradient-to-br ${selectedAvatar.bg} border-2 border-amber-200/50 shadow-[inset_0_2px_4px_rgba(255,255,255,0.45),0_8px_16px_rgba(0,0,0,0.65)] flex items-center justify-center text-3xl`}
                    >
                      <RoyalEmblem id={selectedAvatar.id} />
                    </div>
                    <div className="font-display font-bold text-sm text-[#FAF3E0]">
                      {profile.name || 'Tú'}
                    </div>
                    <div className="text-xs text-amber-300 font-mono-tabular font-bold">
                      {profile.trophies} 🏆
                    </div>
                  </div>

                  <div className="w-11 h-11 rounded-xl bg-gradient-to-b from-rose-500 to-rose-800 border-b-[3px] border-rose-950 shadow-lg flex items-center justify-center font-display font-black text-base text-[#FAF3E0]">
                    VS
                  </div>

                  <div className="flex flex-col items-center gap-2">
                    <div
                      className={`royal-versus-portrait royal-versus-emblem w-16 h-16 rounded-2xl bg-gradient-to-br ${
                        (
                          AVATARS.find((a) => a.id === rival.profile.avatarId) ||
                          AVATARS[0]
                        ).bg
                      } border-2 border-amber-200/50 shadow-[inset_0_2px_4px_rgba(255,255,255,0.45),0_8px_16px_rgba(0,0,0,0.65)] flex items-center justify-center text-3xl`}
                    >
                      <RoyalChampionArt name={rival.profile.name} avatarId={rival.profile.avatarId} isHuman={Boolean(rival.isHumanPvp)} bossId={activeBoss?.id} eager />
                    </div>
                    <div className="font-display font-bold text-sm text-[#FAF3E0]">
                      {rival.profile.name}
                    </div>
                    <div className="text-xs text-amber-300 font-mono-tabular font-bold">
                      {rival.profile.trophies} 🏆
                    </div>
                  </div>
                </div>

                <div className="text-sm font-display font-bold text-stone-300">
                  Forjando relicario de 75 orbes...
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= PLAYING ARENA ================= */}
        {phase === 'PLAYING' && rival && (
          <div data-royal-view="battle" className="flex-1 flex flex-col gap-1.5 sm:gap-2">
            {/* Compact Forged Iron & Bronze Scoreboard Top Battle HUD */}
            <div className="royal-stage-panel royal-hud rounded-[16px] sm:rounded-[20px] p-[2px] bg-gradient-to-b from-amber-300/65 via-amber-700/45 to-stone-950 shadow-[0_10px_24px_rgba(0,0,0,0.72)]">
              <div className="rounded-[14px] sm:rounded-[18px] bg-gradient-to-b from-[#231B26]/95 via-[#16121A]/95 to-[#0D0A10]/95 px-2.5 sm:px-3.5 py-1 sm:py-1.5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.14),inset_0_-4px_10px_rgba(0,0,0,0.7)] flex items-center justify-between gap-2 sm:gap-3">
                <div className="royal-hud-stats flex items-center gap-1.5 sm:gap-2.5 flex-wrap min-w-0">
                  <div className="rounded-lg sm:rounded-xl bg-[#09070B] border border-amber-400/20 px-2 sm:px-3 py-0.5 sm:py-1 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]">
                    <div className="text-[9px] font-display font-bold text-stone-400 leading-none">
                      Gloria · <span className="hidden sm:inline">{activeArena.name}</span>
                    </div>
                    <div className="font-mono-tabular font-black text-sm sm:text-xl text-[#FAF3E0] leading-tight mt-0.5">
                      {score.toLocaleString('es-ES')}
                    </div>
                  </div>

                  <div className="rounded-lg sm:rounded-xl bg-[#09070B] border border-amber-400/20 px-2 sm:px-3 py-0.5 sm:py-1 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]">
                    <div className="text-[9px] font-display font-bold text-stone-400 leading-none">
                      Furia
                    </div>
                    <div
                      className={`font-display font-extrabold text-xs sm:text-base flex items-center gap-1 leading-tight mt-0.5 ${
                        combo >= 6
                          ? 'text-orange-300'
                          : combo >= 3
                          ? 'text-amber-300'
                          : 'text-stone-200'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5 text-orange-400" />
                      <span className="font-mono-tabular">
                        {combo >= 9
                          ? '×2.5'
                          : combo >= 6
                          ? '×2.0'
                          : combo >= 3
                          ? '×1.5'
                          : `×1 (${combo})`}
                      </span>
                    </div>
                  </div>

                  {/* Visible Equipped Mythic Relics Medallions */}
                  <div className="hidden sm:flex rounded-xl bg-[#09070B] border border-amber-400/25 px-2.5 py-1 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] items-center gap-2">
                    <div className="flex items-center -space-x-1.5 shrink-0">
                      {equippedRelicIds.map((rId) => {
                        const relic = MYTHIC_RELICS.find((r) => r.id === rId);
                        if (!relic) return null;
                        return (
                          <div
                            key={relic.id}
                            title={`${relic.name}: ${relic.effectDesc}`}
                            className="w-6 h-6 sm:w-7 sm:h-7 rounded-md p-[1.5px] bg-gradient-to-b from-amber-200 to-amber-700 shadow-[0_0_10px_rgba(245,158,11,0.35)]"
                          >
                            <img
                              src={GAME_ASSETS[relic.imageKey]}
                              alt={relic.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full rounded-[4px] object-cover"
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="leading-tight">
                      <div className="text-[9px] font-display font-bold text-amber-200/90">
                        {dailyBlessing.name}
                      </div>
                      <div className="text-[10px] font-mono-tabular font-black text-cyan-300 whitespace-nowrap">
                        +{effectivePassiveMana.toFixed(1)}⚡/s · +{Math.round((effectiveScoreMult - 1) * 100)}% pts
                      </div>
                    </div>
                  </div>

                  {isGoldenHour && (
                    <div className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-600 border-b-[2px] border-amber-950 text-stone-950 font-display font-black text-[10px] sm:text-xs shadow-[0_0_16px_rgba(251,191,36,0.55)]">
                      Hora Dorada · ×2
                    </div>
                  )}

                  {isDoubleActive && (
                    <div className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg bg-gradient-to-b from-amber-300 to-amber-600 border-b-[2px] border-amber-950 text-stone-950 font-display font-black text-[10px] sm:text-xs shadow">
                      2× · {Math.ceil((doubleUntil - nowMs) / 1000)}s
                    </div>
                  )}
                </div>

                {/* Stable alert rail: reserve both rows throughout the match. */}
                <div className="royal-alert-rail">
                {/* Cursed Orb Alert (compact inline strip directly between balls and card) */}
                {cursedAlert ? (
                  <div
                    data-royal-alert="curse"
                    className={`rounded-xl bg-gradient-to-r from-rose-950/95 via-rose-900/85 to-rose-950/95 border border-rose-400 px-3 py-1 flex items-center justify-between gap-2 shadow-md animate-pop-in w-full mx-auto ${
                      playerCards.length === 1
                        ? 'lg:max-w-[clamp(320px,calc(100dvh-325px),440px)]'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Skull className="w-4 h-4 text-rose-300 shrink-0" />
                      <span className="text-xs font-display font-bold text-[#FAF3E0] truncate">
                        Orbe Maldito {cursedAlert.letter}-{cursedAlert.number}
                        {playerCards.length > 1 ? ` (C${cursedAlert.cardIndex + 1})` : ''} (
                        {Math.max(1, Math.ceil((cursedAlert.expiresAt - nowMs) / 1000))}s)
                      </span>
                    </div>
                    <span className="text-[11px] font-mono-tabular font-black text-rose-200 bg-[#09070B]/85 px-2 py-0.5 rounded shrink-0">
                      +250 pts
                    </span>
                  </div>
                ) : <div data-royal-alert="curse" className="royal-alert-idle">Sin maldición activa</div>}

                {/* Active Skill Challenge Banner (compact inline strip) */}
                {activeSkill ? (
                  <div
                    data-royal-alert="skill"
                    className={`rounded-xl bg-gradient-to-r from-emerald-950/95 via-emerald-900/80 to-teal-950/95 border border-emerald-400 px-3 py-1 flex items-center justify-between gap-2 shadow-md animate-pop-in w-full mx-auto ${
                      playerCards.length === 1
                        ? 'lg:max-w-[clamp(320px,calc(100dvh-325px),440px)]'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Crosshair className="w-4 h-4 text-emerald-300 shrink-0" />
                      <span className="text-xs font-display font-bold text-emerald-100 truncate">
                        {activeSkill.instruction}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono-tabular font-black text-amber-300 bg-[#09070B]/85 px-2 py-0.5 rounded shrink-0">
                      {activeSkill.rewardText} · {Math.max(1, Math.ceil((activeSkill.expiresAt - nowMs) / 1000))}s
                    </span>
                  </div>
                ) : <div data-royal-alert="skill" className="royal-alert-idle">Desafío rúnico · En espera</div>}
                </div>

                <div className="royal-hud-timer flex items-center gap-2 shrink-0">
                  <div
                    data-royal-urgent={timeLeftSec <= 15}
                    role="timer"
                    aria-label="Tiempo restante"
                    className={`royal-timer flex items-center gap-1.5 font-mono-tabular font-black text-sm sm:text-lg px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg sm:rounded-xl border shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)] ${
                      timeLeftSec <= 15
                        ? 'bg-rose-950/90 border-rose-400 text-rose-200 shadow-[0_0_16px_rgba(244,63,94,0.35)]'
                        : 'bg-[#09070B] border-amber-400/20 text-[#FAF3E0]'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
                    <span>
                      {Math.floor(timeLeftSec / 60)}:
                      {String(timeLeftSec % 60).padStart(2, '0')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Non-shifting Floating Attack / Shield Toast */}
            {attackToast && (
              <div className="fixed top-12 sm:top-14 left-1/2 -translate-x-1/2 z-40 pointer-events-none w-[min(92vw,440px)]">
                <div className="rounded-xl bg-[#1A121D]/95 border border-amber-300/75 border-b-[3px] border-b-amber-900 px-3.5 py-1.5 text-xs sm:text-sm font-display font-extrabold text-amber-100 text-center shadow-[0_12px_28px_rgba(0,0,0,0.85)] animate-pop-in">
                  {attackToast}
                </div>
              </div>
            )}

            {/* Main 3-Column Responsive Arena:
                On Mobile (<lg): Center Play Stack (Balls ABOVE Card -> Card -> Bingo CTA) FIRST, then Mana/Spells, then Rival.
                On Desktop (lg+): Left (Mana/Spells), Center (Balls ALWAYS directly above Card -> Card(s) -> Bingo CTA), Right (Rival + Claimed). */}
            <div data-royal-dual={playerCards.length > 1} className="royal-battle-grid grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-3.5 items-start">
              {/* CENTER PLAY STACK (order-1 on mobile, center on desktop) */}
              <div
                className={`${
                  playerCards.length > 1 ? 'lg:col-span-6' : 'lg:col-span-5'
                } royal-play-stack order-1 lg:order-2 flex flex-col gap-1.5 sm:gap-2`}
              >
                {/* 3D Bronze & Crimson Velvet Orb Hopper — ALWAYS directly above the Bingo Card */}
                <div
                  className={`royal-stage-panel royal-hopper rounded-[18px] sm:rounded-[20px] p-[2px] bg-gradient-to-b from-amber-300/75 via-amber-700/45 to-stone-950 shadow-2xl w-full mx-auto ${
                    playerCards.length === 1
                      ? 'lg:max-w-[clamp(320px,calc(100dvh-325px),440px)]'
                      : ''
                  }`}
                >
                  <div className="rounded-[16px] sm:rounded-[18px] bg-gradient-to-b from-[#251A28] to-[#110C14] px-2.5 py-1.5 sm:px-3 sm:py-2 shadow-[inset_0_2px_4px_rgba(255,220,165,0.14),inset_0_-4px_10px_rgba(0,0,0,0.72)] flex items-center justify-between gap-2 sm:gap-3">
                    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                      {currentBall ? (
                        <div className="relative flex items-center justify-center shrink-0 p-1 sm:p-1.5">
                          <div className="sm:hidden">
                            <NextBallProgressRing
                              calledAt={currentBall.calledAt}
                              intervalMs={matchBallIntervalMs}
                              isCursed={currentBall.isCursed}
                              sizePx={58}
                            />
                            <BingoBall3D
                              key={`m-${currentBall.number}`}
                              letter={currentBall.letter}
                              number={currentBall.number}
                              size="md"
                              isCursed={currentBall.isCursed}
                              animateDrop
                            />
                          </div>
                          <div className="hidden sm:block">
                            <NextBallProgressRing
                              calledAt={currentBall.calledAt}
                              intervalMs={matchBallIntervalMs}
                              isCursed={currentBall.isCursed}
                              sizePx={82}
                            />
                            <BingoBall3D
                              key={`d-${currentBall.number}`}
                              letter={currentBall.letter}
                              number={currentBall.number}
                              size="lg"
                              isCursed={currentBall.isCursed}
                              animateDrop
                            />
                          </div>
                          {currentBall.isCursed && (
                            <img
                              src={GAME_ASSETS.fxCursedEmber} data-royal-fx="curse"
                              alt=""
                              referrerPolicy="no-referrer"
                              aria-hidden="true"
                              className="pointer-events-none absolute -inset-2 w-16 h-16 sm:w-24 sm:h-24 object-cover mix-blend-screen animate-spin-slow"
                            />
                          )}
                        </div>
                      ) : (
                        <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-[#09070B] border border-amber-400/20 shadow-inner flex items-center justify-center text-xs text-stone-400 shrink-0">
                          --
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] sm:text-xs font-semibold text-stone-400">
                          Orbe ({calledBalls.length}/75)
                        </div>
                        <div className="font-display font-extrabold text-sm sm:text-base text-[#FAF3E0] leading-tight truncate">
                          {currentBall
                            ? `${currentBall.letter}-${currentBall.number}${
                                currentBall.isCursed ? ' · Maldito' : ''
                              }`
                            : 'Invocando...'}
                        </div>
                        <div className="text-[10px] sm:text-[11px] text-amber-300 mt-0.5 truncate">
                          {cursedAlert
                            ? `¡Purifica en ${Math.max(1, Math.ceil((cursedAlert.expiresAt - nowMs) / 1000))}s!`
                            : nearBingoAnyCard
                            ? '¡A 1 runa de cantar Bingo!'
                            : 'Marca con calma · +¡PERFECTO!'}
                        </div>
                        {currentBall && (
                          <NextBallLinearBar
                            calledAt={currentBall.calledAt}
                            intervalMs={matchBallIntervalMs}
                            isCursed={currentBall.isCursed}
                          />
                        )}
                      </div>
                    </div>

                    {/* Recessed 3D Conveyor Slot + 1-75 Quick History Trigger */}
                    <div className="royal-history rounded-xl bg-[#09070B]/90 border border-amber-400/15 px-1.5 py-1.5 sm:px-2 sm:py-1.5 shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)] flex items-center gap-1 sm:gap-1.5 shrink-0">
                      {recentBalls.slice(0, 3).map((b) => (
                        <BingoBall3D
                          key={b.number}
                          letter={b.letter}
                          number={b.number}
                          size="sm"
                          isCursed={b.isCursed}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => setShowCalledBoardModal(true)}
                        title="Ver historial de orbes 1–75"
                        aria-label="Ver historial de orbes 1 al 75"
                        className="ml-0.5 px-2 py-1.5 rounded-lg bg-[#1A1320] hover:bg-[#291E32] border border-amber-400/30 text-[10px] font-display font-black text-amber-200 flex flex-col items-center justify-center leading-none gap-0.5 transition-colors active:scale-95"
                      >
                        <Grid3X3 className="w-3.5 h-3.5 text-amber-300" />
                        <span>1–75</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Dual-Card Quick Switcher Tabs on Mobile/Tablet (keeps balls directly over active card with zero scroll) */}
                {playerCards.length > 1 && (
                  <div className="royal-card-switch xl:hidden grid grid-cols-2 gap-2">
                    {playerCards.map((cGrid, idx) => {
                      const pendingCalled = cGrid
                        .flat()
                        .filter((c) => !c.marked && calledNumberSet.has(c.number)).length;
                      const cardHasBingo = unclaimedPatterns.some(
                        (p) => (p.cardIndex ?? 0) === idx
                      );
                      const cardNear = (nearBingoCellKeysPerCard[idx]?.size || 0) > 0;
                      const selected = activeCardIndex === idx;

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveCardIndex(idx)}
                          className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2 border-b-[3px] text-xs font-display font-black transition-all ${
                            selected
                              ? 'bg-gradient-to-b from-amber-300/25 to-[#1B1316] border border-amber-300 border-b-amber-800 text-[#FAF3E0] shadow'
                              : 'bg-[#120E16] border border-amber-400/20 border-b-black text-stone-300'
                          }`}
                        >
                          <span>Cartón {idx === 0 ? 'I' : 'II'}</span>
                          <span
                            className={`font-mono-tabular text-[11px] ${
                              cardHasBingo
                                ? 'text-emerald-300'
                                : cardNear
                                ? 'text-amber-300'
                                : pendingCalled > 0
                                ? 'text-sky-300'
                                : 'text-stone-400'
                            }`}
                          >
                            {cardHasBingo
                              ? '¡BINGO!'
                              : cardNear
                              ? '¡A 1!'
                              : pendingCalled > 0
                              ? `${pendingCalled} listas`
                              : 'Al día'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="royal-board-zone">
                {/* 5x5 Runic War Tablet(s) */}
                <div
                  data-bingo-board
                  className={
                    playerCards.length > 1
                      ? 'grid grid-cols-1 xl:grid-cols-2 gap-2.5 w-full mx-auto max-w-[min(100%,calc(100dvh-295px))] xl:max-w-none'
                      : 'w-full mx-auto max-w-[min(100%,calc(100dvh-258px))] sm:max-w-[min(100%,calc(100dvh-305px))] lg:max-w-[clamp(300px,calc(100dvh-325px),440px)]'
                  }
                >
                  {playerCards.map((cGrid, idx) => {
                    const isHiddenOnNarrow =
                      playerCards.length > 1 && idx !== activeCardIndex;
                    return (
                      <div
                        key={idx}
                        className={isHiddenOnNarrow ? 'hidden xl:block' : 'block'}
                      >
                        <BingoCard
                          card={cGrid}
                          cardIndex={idx}
                          cardLabel={
                            playerCards.length > 1
                              ? `Pergamino ${idx === 0 ? 'I' : 'II'}`
                              : undefined
                          }
                          compact={playerCards.length > 1}
                          daubStamp={profile.daubStamp || 'classic'}
                          isGoldenHour={isGoldenHour}
                          calledNumbers={calledNumberSet}
                          assistNumbers={assistNumberSet}
                          activeBallLetter={currentBall?.letter ?? null}
                          wildMode={wildMode}
                          scanActive={isScanActive}
                          shieldActive={isShieldActive}
                          cursedBallNumber={cursedAlert?.number ?? null}
                          lockedUntil={lockedUntil}
                          winningCellKeys={winningCellKeysPerCard[idx] || new Set()}
                          unclaimedWinningCellKeys={unclaimedWinningCellKeysPerCard[idx]}
                          nearBingoCellKeys={nearBingoCellKeysPerCard[idx]}
                          activeSkill={activeSkill}
                          floatingScores={floatingScores}
                          bingoBurstKey={bingoBurstKey}
                          onCellClick={handleCellClick}
                        />
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={unclaimedPatterns.length === 0}
                  onClick={handleClaimBingo}
                  data-royal-claim
                  className={`w-full mx-auto ${
                    playerCards.length === 1
                      ? 'max-w-[min(100%,calc(100dvh-258px))] sm:max-w-[min(100%,calc(100dvh-305px))] lg:max-w-[clamp(300px,calc(100dvh-325px),440px)]'
                      : ''
                  } py-2.5 sm:py-3 px-4 rounded-xl sm:rounded-2xl font-display font-black text-sm sm:text-base tracking-wide transition-all flex items-center justify-center gap-2 border-b-[4px] sm:border-b-[5px] ${
                    unclaimedPatterns.length > 0
                      ? 'bg-gradient-to-b from-emerald-300 via-emerald-500 to-teal-700 hover:from-emerald-200 hover:to-teal-600 border-teal-950 text-stone-950 shadow-[inset_0_2px_2px_rgba(255,255,255,0.65),0_0_28px_rgba(16,185,129,0.65)] animate-pulse active:translate-y-[3px] active:border-b-2'
                      : 'bg-gradient-to-b from-[#231B26] to-[#130E16] border border-amber-400/15 border-b-[#070509] text-stone-400 cursor-not-allowed shadow-[inset_0_1px_1px_rgba(255,220,165,0.1)]'
                  }`}
                >
                  <Award className="w-5 h-5" />
                  <span>
                    {unclaimedPatterns.length > 0
                      ? `¡CANTAR BINGO! (${unclaimedPatterns
                          .map((p) => p.name)
                          .join(' + ')})`
                      : nearBingoAnyCard
                      ? '¡A 1 runa de completar Bingo!'
                      : 'Completa una línea, 4 esquinas o X'}
                  </span>
                </button>
                </div>
              </div>

              {/* LEFT ON DESKTOP / DIRECTLY UNDER BINGO CTA ON MOBILE: Mana Bar, Relics & 3 Spells */}
              <div
                className={`${
                  playerCards.length > 1 ? 'lg:col-span-3' : 'lg:col-span-4'
                } royal-spell-stack order-2 lg:order-1 flex flex-col gap-3`}
              >
                <RoyalBattleStandard avatarId={selectedAvatar.id} name={profile.name} arena={activeArena.name} score={score} />
                {/* Arcane Mana Bar & Equipped 3-Spell Loadout */}
                <div className="royal-stage-panel royal-mana-panel rounded-[20px] sm:rounded-[22px] p-[2px] bg-gradient-to-b from-amber-300/55 via-stone-600/40 to-stone-950 shadow-[0_14px_30px_rgba(0,0,0,0.72)]">
                  <div className="rounded-[18px] sm:rounded-[20px] bg-gradient-to-b from-[#231B26]/95 via-[#16121A]/95 to-[#0D0A10]/95 p-2.5 sm:p-3.5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.12),inset_0_-4px_10px_rgba(0,0,0,0.7)] flex flex-col gap-2.5 sm:gap-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-display font-extrabold text-[#FAF3E0] flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-amber-400" />
                        Maná Rúnico
                      </span>
                      <span className="font-mono-tabular font-black text-amber-300 bg-[#09070B] border border-amber-400/20 px-2.5 py-0.5 rounded-lg">
                        {Math.floor(energy)}/100 ⚡
                      </span>
                    </div>

                    <div role="meter" aria-label="Mana runico" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0, Math.min(100, Math.floor(energy)))} className="royal-mana-track h-3 sm:h-3.5 rounded-full bg-[#09070B] p-0.5 border border-amber-400/20 shadow-[inset_0_2px_5px_rgba(0,0,0,0.9)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 shadow-[0_0_10px_rgba(245,158,11,0.5)] transition-all duration-200"
                        style={{ width: `${Math.min(100, energy)}%` }}
                      />
                    </div>

                    {/* Active Relic Synergy Bar */}
                    <div className="rounded-xl bg-[#09070B] border border-amber-400/20 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {equippedRelicIds.map((rId) => {
                          const relic = MYTHIC_RELICS.find((r) => r.id === rId);
                          if (!relic) return null;
                          return (
                            <img
                              key={relic.id}
                              src={GAME_ASSETS[relic.imageKey]}
                              alt={relic.name}
                              referrerPolicy="no-referrer"
                              className="w-5 h-5 rounded object-cover border border-amber-300/60 shrink-0"
                            />
                          );
                        })}
                        <span className="font-display font-bold text-amber-200 truncate">
                          Sintonía Mítica
                        </span>
                      </div>
                      <span className="font-mono-tabular font-bold text-cyan-300 shrink-0">
                        +{relicBonuses.passiveManaPerSec.toFixed(1)}⚡/s · ×{relicBonuses.manaSpeedMult.toFixed(2)}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {profile.loadout.map((skillId) => {
                        const meta = POWERUP_CATALOG.find((p) => p.id === skillId);
                        if (!meta) return null;
                        const isWildActive = skillId === 'wild' && wildMode;
                        const isCasting = castingSpellId === skillId;
                        const canAfford = energy >= meta.cost || isWildActive;

                        const categoryBorder =
                          meta.category === 'ataque'
                            ? 'border-rose-400/60'
                            : meta.category === 'defensa'
                            ? 'border-cyan-300/65'
                            : 'border-amber-300/55';

                        return (
                          <button
                            key={skillId}
                            type="button"
                            disabled={!canAfford}
                            onClick={(e) => activatePowerUp(skillId, e)}
                            data-royal-power={skillId}
                            data-royal-category={meta.category}
                            data-royal-casting={isCasting || isWildActive}
                            title={meta.shortDesc}
                            className={`relative p-2 sm:p-2.5 rounded-xl text-left transition-all border-b-4 active:translate-y-[2px] active:border-b-2 overflow-hidden ${
                              isCasting
                                ? 'bg-gradient-to-b from-amber-300/40 via-amber-500/30 to-[#221928] border border-amber-200 border-b-amber-700 text-[#FAF3E0] ring-2 ring-amber-300/80 shadow-[0_0_22px_rgba(251,191,36,0.55)]'
                                : isWildActive
                                ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-stone-950 border border-amber-200 border-b-amber-800 shadow-lg'
                                : canAfford
                                ? `bg-gradient-to-b from-[#2B212F] to-[#17121B] hover:from-[#382A3E] hover:to-[#211926] border ${categoryBorder} border-b-[#070509] text-[#FAF3E0] shadow-[inset_0_1px_1px_rgba(255,220,165,0.18)]`
                                : 'bg-[#0F0C12] border border-white/5 border-b-[#050407] text-stone-500 cursor-not-allowed opacity-70'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                                  isWildActive ? 'bg-stone-950/15' : 'bg-[#09070B]'
                                }`}
                              >
                                <RoyalSpellArt id={skillId} />
                              </span>
                              <span className="font-mono-tabular text-[11px] font-black">
                                {meta.cost}⚡
                              </span>
                            </div>
                            <div className="font-display font-extrabold text-[11px] sm:text-xs mt-1 truncate">
                              {isWildActive ? 'Elige...' : meta.name}
                            </div>
                            <div
                              className={`text-[10px] leading-tight truncate mt-0.5 ${
                                isWildActive ? 'text-stone-900 font-bold' : 'text-stone-400'
                              }`}
                            >
                              {isWildActive ? 'Toca 1 casilla' : meta.microHint}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <RoyalBingoPatterns />
              </div>

              {/* RIGHT: Rival War Banner & Claimed Bingos */}
              <div className="royal-enemy-stack lg:col-span-3 order-3 flex flex-col gap-3.5">
                <div data-rival-panel className="relative">
                  <RivalPanel
                    rival={rival}
                    playerScore={score}
                    nowMs={nowMs}
                    playerReaction={playerReaction}
                    rivalReaction={rivalReaction}
                    onSendEmote={handleSendEmote}
                  />
                </div>

                <div className="royal-stage-panel rounded-[22px] p-[2px] bg-gradient-to-b from-emerald-400/45 via-stone-600/40 to-stone-950 shadow-[0_12px_26px_rgba(0,0,0,0.68)]">
                  <div className="rounded-[20px] bg-gradient-to-b from-[#231B26]/95 via-[#16121A]/95 to-[#0D0A10]/95 p-3.5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.12)]">
                    <div className="font-display font-extrabold text-xs text-[#EDE4D3] mb-2">
                      Hazañas Cantadas ({claimedPatterns.length})
                    </div>
                    {claimedPatterns.length === 0 ? (
                      <div className="text-xs text-stone-400 rounded-xl bg-[#09070B] border border-amber-400/10 p-2.5 shadow-[inset_0_2px_5px_rgba(0,0,0,0.85)]">
                        Ninguna aún · Encadena formaciones para multiplicar tu gloria.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                        {claimedPatterns.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between text-xs bg-[#09070B] border border-emerald-400/25 px-3 py-2 rounded-xl shadow-[inset_0_2px_5px_rgba(0,0,0,0.85)]"
                          >
                            <span className="font-display font-bold text-emerald-300">
                              {p.name}
                            </span>
                            <span className="font-mono-tabular font-black text-[#FAF3E0]">
                              +{p.points}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= ROUND OVER ================= */}
        {phase === 'ROUND_OVER' && roundSummary && (
          <div data-royal-view="results" data-royal-result={roundSummary.won ? 'win' : 'loss'} className="flex-1 flex items-center justify-center py-6">
            <div className="royal-stage-panel w-full max-w-lg rounded-[28px] p-[3px] bg-gradient-to-b from-amber-300/80 via-amber-600/45 to-stone-950 shadow-[0_28px_64px_rgba(0,0,0,0.88)] animate-pop-in">
              <div className="rounded-[25px] bg-gradient-to-b from-[#261B29]/95 via-[#17121B]/95 to-[#0D0A10]/95 backdrop-blur-md p-6 sm:p-8 shadow-[inset_0_2px_4px_rgba(255,220,165,0.18)] text-center relative overflow-hidden">
                {roundSummary.won && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-amber-500/20 blur-3xl"
                    />
                    <img
                      src={GAME_ASSETS.fxBingoExplosion} data-royal-fx="burst"
                      alt=""
                      referrerPolicy="no-referrer"
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-80 object-cover mix-blend-screen opacity-60 animate-spin-slow"
                    />
                  </>
                )}
                <div className="royal-results-crest w-20 h-20 mx-auto mb-3 p-[2px] rounded-2xl bg-gradient-to-b from-amber-200 via-amber-500 to-amber-900 shadow-[0_10px_28px_rgba(217,119,6,0.45)] relative z-10">
                  <div className="w-full h-full rounded-[14px] overflow-hidden bg-[#09070B]">
                    <img
                      src={royalCrest}
                      alt="Blasón de Victoria"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="text-xs font-display font-extrabold tracking-wide text-amber-300 mb-1 relative z-10">
                  {roundSummary.endedByBlackout
                    ? '¡Tabla Sagrada Completa!'
                    : `${activeArena.name} · Fin del Combate`}
                </div>
                <h2
                  className={`font-display text-3xl sm:text-4xl font-black mb-2 relative z-10 drop-shadow ${
                    roundSummary.won
                      ? 'text-emerald-300'
                      : roundSummary.draw
                      ? 'text-amber-300'
                      : 'text-rose-400'
                  }`}
                >
                  {roundSummary.won
                    ? '¡VICTORIA GLORIOSA!'
                    : roundSummary.draw
                    ? '¡EMPATE DE HONOR!'
                    : 'DERROTA EN BATALLA'}
                </h2>
                <p className="text-sm text-stone-300 mb-6 relative z-10">
                  Contra {roundSummary.rivalName}
                  {roundSummary.wasPvp ? ' · Justa PvP En Vivo' : ''}
                </p>

                <div className="grid grid-cols-2 gap-3 mb-5 relative z-10">
                  <div className="rounded-2xl bg-[#09070B] border border-emerald-400/25 p-4 shadow-[inset_0_4px_10px_rgba(0,0,0,0.85)]">
                    <div className="text-xs text-stone-400">Tu Gloria</div>
                    <div className="font-mono-tabular font-black text-2xl text-[#FAF3E0] mt-1">
                      {roundSummary.playerScore.toLocaleString('es-ES')}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#09070B] border border-rose-400/25 p-4 shadow-[inset_0_4px_10px_rgba(0,0,0,0.85)]">
                    <div className="text-xs text-stone-400">
                      {roundSummary.rivalName}
                    </div>
                    <div className="font-mono-tabular font-black text-2xl text-rose-300 mt-1">
                      {roundSummary.rivalScore.toLocaleString('es-ES')}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#09070B] border border-amber-400/15 p-4 mb-6 shadow-[inset_0_4px_10px_rgba(0,0,0,0.85)] text-xs sm:text-sm space-y-2 relative z-10">
                  <div className="flex justify-between">
                    <span className="text-stone-300">Bingos Cantados</span>
                    <span className="font-mono-tabular font-bold text-[#FAF3E0]">
                      {roundSummary.patternsClaimed.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-300">Marcados ¡PERFECTO! / Furia Máx</span>
                    <span className="font-mono-tabular font-bold text-amber-300">
                      {roundSummary.perfectDaubs} · x{roundSummary.maxCombo}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-amber-400/15 flex justify-between font-bold">
                    <span className="text-[#EDE4D3]">Botín de Guerra</span>
                    <span className="font-mono-tabular text-emerald-300">
                      {roundSummary.trophyDelta >= 0
                        ? `+${roundSummary.trophyDelta}`
                        : roundSummary.trophyDelta}{' '}
                      🏆 · +{roundSummary.coinsEarned} oro
                    </span>
                  </div>
                  {roundSummary.bossClearedName && (
                    <div className="flex justify-between font-bold text-amber-300">
                      <span>Señor Derrotado</span>
                      <span>{roundSummary.bossClearedName}</span>
                    </div>
                  )}
                  {roundSummary.treasureGoldEarned && (
                    <div className="flex justify-between font-bold text-amber-200">
                      <span>Tesoros del Cartón</span>
                      <span className="font-mono-tabular">
                        +{roundSummary.treasureGoldEarned} oro 💎
                      </span>
                    </div>
                  )}
                  {roundSummary.clanWarPointsEarned && roundSummary.clanTag && (
                    <div className="flex justify-between font-bold text-amber-200">
                      <span>Gloria para [{roundSummary.clanTag}]</span>
                      <span className="font-mono-tabular">
                        +{roundSummary.clanWarPointsEarned} pts guerra
                      </span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-amber-400/15 flex items-center justify-between gap-2">
                    <span className="text-stone-300">Reliquias Activas</span>
                    <div className="flex items-center gap-1.5">
                      {equippedRelicIds.map((rId) => {
                        const relic = MYTHIC_RELICS.find((r) => r.id === rId);
                        if (!relic) return null;
                        return (
                          <span
                            key={relic.id}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#16121A] border border-amber-400/25 px-2 py-0.5 text-[11px] font-display font-bold text-amber-200"
                          >
                            <img
                              src={GAME_ASSETS[relic.imageKey]}
                              alt={relic.name}
                              referrerPolicy="no-referrer"
                              className="w-4 h-4 rounded object-cover"
                            />
                            <span className="truncate max-w-[110px]">{relic.name}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 relative z-10">
                  <button
                    type="button"
                    onClick={
                      roundSummary.wasPvp
                        ? () => connectPvpSocket({ type: 'quick_pvp' })
                        : () => launchAiDuel(activeBoss)
                    }
                    className="flex-1 py-3.5 px-5 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-500 to-orange-700 hover:from-amber-200 hover:to-orange-600 border-b-[5px] border-amber-950 text-stone-950 font-display font-black text-sm sm:text-base shadow-[inset_0_2px_2px_rgba(255,255,255,0.65)] flex items-center justify-center gap-2 transition-all active:translate-y-[3px] active:border-b-2 whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>
                      {roundSummary.wasPvp ? 'Nueva Justa PvP' : 'Revancha Inmediata'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveBoss(null);
                      setPhase('LOBBY');
                    }}
                    className="py-3.5 px-5 rounded-2xl bg-gradient-to-b from-[#29202D] to-[#151018] hover:from-[#36293B] hover:to-[#1E1622] border border-amber-400/20 border-b-[5px] border-b-[#070509] text-[#FAF3E0] font-display font-bold text-sm sm:text-base transition-all active:translate-y-[3px] active:border-b-2 whitespace-nowrap"
                  >
                    Volver al Bastión
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {showLeaderboard && (
        <LeaderboardModal
          profile={profile}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {showClansModal && (
        <ClanModal
          profile={profile}
          warState={clanWarState}
          loading={clansLoading}
          onJoinClan={handleJoinClan}
          onLeaveClan={handleLeaveClan}
          onCreateClan={handleCreateClan}
          onDonateGold={handleDonateGold}
          onClose={() => setShowClansModal(false)}
        />
      )}

      {showDailyRewards && (
        <DailyRewardsModal
          profile={profile}
          onClaim={handleClaimDaily}
          onClose={() => setShowDailyRewards(false)}
        />
      )}

      {showQuestsModal && (
        <DailyQuestsModal
          profile={profile}
          quests={dailyQuestsState.quests}
          onClaimQuest={handleClaimQuest}
          onClose={() => setShowQuestsModal(false)}
        />
      )}

      {showCampaignModal && (
        <CampaignModal
          profile={profile}
          onChallengeBoss={startCampaignBoss}
          onClose={() => setShowCampaignModal(false)}
        />
      )}

      {showChronicleModal && (
        <RoyalChronicleModal
          profile={profile}
          onSelectStamp={handleSelectDaubStamp}
          onClose={() => setShowChronicleModal(false)}
        />
      )}

      {showRulesModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-[26px] p-[3px] bg-gradient-to-b from-amber-300/75 via-amber-700/45 to-stone-950 shadow-[0_24px_50px_rgba(0,0,0,0.88)]">
            <div className="rounded-[23px] bg-gradient-to-b from-[#231B26] via-[#16121A] to-[#0D0A10] p-6 shadow-[inset_0_2px_4px_rgba(255,220,165,0.16)]">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-amber-400/15">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-b from-amber-300 to-amber-600 border-b-2 border-amber-950 flex items-center justify-center shadow">
                    <HelpCircle className="w-4 h-4 text-stone-950" />
                  </div>
                  <h2 className="font-display text-lg font-black text-[#FAF3E0]">
                    Códice de Batalla · BINGO KINGS
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRulesModal(false)}
                  aria-label="Cerrar códice"
                  className="p-2 rounded-xl bg-[#09070B] border border-amber-400/20 text-stone-300 hover:text-amber-100 hover:border-amber-400/50 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ul className="space-y-3 text-sm text-[#EDE4D3]">
                <li className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3 shadow-[inset_0_2px_5px_rgba(0,0,0,0.85)]">
                  <strong className="text-amber-300">1. Grimorio Táctico (3 de 8):</strong>{' '}
                  Forja tu estrategia antes del combate combinando hechizos de tablero,
                  maldiciones ofensivas o defensa.
                </li>
                <li className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3 shadow-[inset_0_2px_5px_rgba(0,0,0,0.85)]">
                  <strong className="text-rose-300">2. Orbes Malditos 💀:</strong>{' '}
                  Surgen cada 5 invocaciones. Si caen en tu tabla, purifícalos antes de
                  3s para ganar +250 pts y +40⚡, o perderás 120 pts.
                </li>
                <li className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3 shadow-[inset_0_2px_5px_rgba(0,0,0,0.85)]">
                  <strong className="text-sky-300">3. Brea Maldita y Ventisca:</strong>{' '}
                  Si el rival te maldice, rompe el hielo o limpia la brea tocando rápido,
                  o alza tu{' '}
                  <span className="text-teal-300 font-semibold">Égida de Hierro</span>.
                </li>
                <li className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3 shadow-[inset_0_2px_5px_rgba(0,0,0,0.85)]">
                  <strong className="text-emerald-300">4. Reinos y Justas PvP:</strong>{' '}
                  Bátete en Torneo del Rey, Espejo Arcano o Asedio Relámpago contra la IA
                  o aliados con código de ciudadela.
                </li>
              </ul>
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowRulesModal(false);
                    setShowTutorialModal(true);
                  }}
                  className="w-full py-3 rounded-2xl bg-[#141018] hover:bg-[#241B29] border border-amber-400/35 border-b-[4px] border-b-[#070509] text-amber-200 font-display font-bold text-sm flex items-center justify-center gap-2 transition-all active:translate-y-[2px]"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Ver Tutorial</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowRulesModal(false)}
                  className="w-full py-3 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-500 to-orange-700 hover:from-amber-200 hover:to-orange-600 border-b-[5px] border-amber-950 text-stone-950 font-display font-black text-sm shadow-[inset_0_2px_2px_rgba(255,255,255,0.65)] transition-all active:translate-y-[2px] active:border-b-2"
                >
                  ¡Al combate!
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showTutorialModal && <TutorialModal onClose={handleCloseTutorial} />}

      {showCalledBoardModal && phase === 'PLAYING' && (
        <CalledBallsBoardModal
          calledBalls={calledBalls}
          currentBall={currentBall}
          onClose={() => setShowCalledBoardModal(false)}
        />
      )}
    </div>
  );
}
