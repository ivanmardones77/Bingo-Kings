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
} from 'lucide-react';
import {
  ArenaMode,
  BingoCell,
  BingoPattern,
  CalledBall,
  ClanEmblemId,
  ClanWarState,
  DailyRewardDay,
  FloatingScore,
  GamePhase,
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
  CLAN_EMBLEMS,
  MYTHIC_RELICS,
  POWERUP_CATALOG,
  RIVAL_POOL,
  cloneCard,
  detectCompletedPatterns,
  generateBallDeck,
  generateBingoCard,
  getActiveRelicBonuses,
  getLeagueInfo,
  getTodayDateString,
  isNearBingo,
  loadPlayerProfile,
  savePlayerProfile,
} from './utils/bingoEngine';
import { soundEngine } from './utils/sound';
import { GAME_ASSETS } from './utils/visualAssets';
import { ParticleCanvas } from './components/ParticleCanvas';
import { VictoryCelebrationCanvas } from './components/VictoryCelebrationCanvas';
import { BingoCard } from './components/BingoCard';
import { BingoBall3D } from './components/BingoBall3D';
import { RivalPanel } from './components/RivalPanel';
import { LeaderboardModal } from './components/LeaderboardModal';
import { DailyRewardsModal } from './components/DailyRewardsModal';
import { ClanModal } from './components/ClanModal';
import { SplashScreen } from './components/SplashScreen';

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
}

interface CursedAlert {
  number: number;
  letter: string;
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
  const [showSplash, setShowSplash] = useState<boolean>(true);

  // Modals
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showDailyRewards, setShowDailyRewards] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showClansModal, setShowClansModal] = useState(false);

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
  const [useTurboStart, setUseTurboStart] = useState(false);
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

  // Active Match State
  const [playerCard, setPlayerCard] = useState<BingoCell[][]>(() => generateBingoCard());
  const [ballDeck, setBallDeck] = useState<CalledBall[]>([]);
  const [calledBalls, setCalledBalls] = useState<CalledBall[]>([]);
  const [timeLeftSec, setTimeLeftSec] = useState<number>(90);
  const [score, setScore] = useState<number>(0);
  const [energy, setEnergy] = useState<number>(30);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [perfectDaubs, setPerfectDaubs] = useState<number>(0);
  const [claimedPatterns, setClaimedPatterns] = useState<BingoPattern[]>([]);
  const [wildMode, setWildMode] = useState<boolean>(false);
  const [scanUntil, setScanUntil] = useState<number>(0);
  const [doubleUntil, setDoubleUntil] = useState<number>(0);
  const [shieldUntil, setShieldUntil] = useState<number>(0);
  const [lockedUntil, setLockedUntil] = useState<number>(0);
  const [activeSkill, setActiveSkill] = useState<SkillChallenge | null>(null);
  const [cursedAlert, setCursedAlert] = useState<CursedAlert | null>(null);
  const [attackToast, setAttackToast] = useState<string | null>(null);
  const [rival, setRival] = useState<RivalState | null>(null);
  const [roundSummary, setRoundSummary] = useState<RoundSummary | null>(null);

  // Visual FX
  const [particles, setParticles] = useState<ParticleBurstEvent[]>([]);
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);
  const [bingoBurstKey, setBingoBurstKey] = useState<number>(0);
  const [castingSpellId, setCastingSpellId] = useState<PowerUpId | null>(null);

  // Refs
  const wsRef = useRef<WebSocket | null>(null);
  const nextIdRef = useRef<number>(1);
  const deckIndexRef = useRef<number>(0);
  const rivalClaimedIdsRef = useRef<Set<string>>(new Set());
  const matchEndedRef = useRef<boolean>(false);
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
  const equippedRelicIds = useMemo<RelicId[]>(
    () =>
      profile.equippedRelics && profile.equippedRelics.length > 0
        ? profile.equippedRelics
        : ['chalice', 'crown'],
    [profile.equippedRelics]
  );
  const relicBonuses = useMemo(
    () => getActiveRelicBonuses(equippedRelicIds),
    [equippedRelicIds]
  );

  const updateProfile = useCallback((updater: (prev: PlayerProfile) => PlayerProfile) => {
    setProfile((prev) => {
      const next = updater(prev);
      savePlayerProfile(next);
      return next;
    });
  }, []);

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
    (row: number, col: number, type: ParticleBurstEvent['type']) => {
      if (typeof document === 'undefined') return;
      const el = document.querySelector(`[data-cell-key="${row}-${col}"]`);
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
    (row: number, col: number, text: string, color: string) => {
      const id = nextIdRef.current++;
      setFloatingScores((prev) => [...prev.slice(-10), { id, row, col, text, color }]);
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

  const allCompletedPatterns = useMemo(
    () => detectCompletedPatterns(playerCard),
    [playerCard]
  );

  const unclaimedPatterns = useMemo(() => {
    const claimedSet = new Set(claimedPatterns.map((p) => p.id));
    return allCompletedPatterns.filter((p) => !claimedSet.has(p.id));
  }, [allCompletedPatterns, claimedPatterns]);

  const winningCellKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const p of claimedPatterns) {
      for (const [r, c] of p.cells) {
        keys.add(`${r}-${c}`);
      }
    }
    return keys;
  }, [claimedPatterns]);

  // Apply an incoming counter-attack (ink or freeze) to player's board
  const applyIncomingAttackToPlayer = useCallback(
    (attackType: 'ink' | 'freeze', fromName: string) => {
      const now = Date.now();
      if (now < latestMatchRef.current.shieldUntil) {
        soundEngine.playShieldBlock();
        showToast(`¡Égida de Hierro bloqueó el hechizo de ${fromName}!`);
        if (latestMatchRef.current.isPvpMatch && wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'shield_block', attackType }));
        }
        return;
      }

      soundEngine.playIncomingAttack();
      if (attackType === 'ink') {
        showToast(`¡${fromName} arrojó Brea Maldita! Toca para limpiar`);
        setPlayerCard((prev) => {
          const candidates = prev.flat().filter((c) => !c.isFree && !c.marked && !(c.inkHitsLeft || 0));
          const targets = new Set<string>();
          for (let i = 0; i < Math.min(3, candidates.length); i++) {
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            targets.add(`${pick.row}-${pick.col}`);
          }
          return prev.map((r) =>
            r.map((c) =>
              targets.has(`${c.row}-${c.col}`) ? { ...c, inkHitsLeft: 2 } : c
            )
          );
        });
      } else {
        showToast(`¡${fromName} lanzó Ventisca Rúnica! Toca para romper el hielo`);
        setPlayerCard((prev) => {
          const candidates = prev.flat().filter((c) => !c.isFree && !c.marked && !(c.iceHitsLeft || 0));
          const targets = new Set<string>();
          for (let i = 0; i < Math.min(4, candidates.length); i++) {
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            targets.add(`${pick.row}-${pick.col}`);
          }
          return prev.map((r) =>
            r.map((c) =>
              targets.has(`${c.row}-${c.col}`) ? { ...c, iceHitsLeft: 2 } : c
            )
          );
        });
      }
    },
    [showToast]
  );

  // Trigger a skill shot or cursed ball alert when a ball arrives
  const handleNewBallEvents = useCallback(
    (ball: CalledBall, ballCount: number, currentCard: BingoCell[][]) => {
      const now = Date.now();
      soundEngine.playBallDrop(Boolean(ball.isCursed));

      // Check Cursed Ball on player's card
      if (ball.isCursed) {
        const matchCell = currentCard.flat().find((c) => c.number === ball.number && !c.marked);
        if (matchCell) {
          setCursedAlert({
            number: ball.number,
            letter: ball.letter,
            expiresAt: now + 3000,
          });
        }
      }

      // Every 6 balls, trigger a Skill Challenge
      if (ballCount % 6 === 0) {
        const unmarked = currentCard.flat().filter((c) => !c.marked && !c.isFree);
        if (unmarked.length > 0) {
          const isTapHighest = Math.random() < 0.5;
          if (isTapHighest) {
            const highest = unmarked.reduce((best, cur) =>
              cur.number > best.number ? cur : best
            );
            setActiveSkill({
              id: nextIdRef.current++,
              type: 'TAP_HIGHEST',
              title: 'Desafío Relámpago',
              instruction: 'Toca el número MÁS ALTO sin marcar',
              targetRow: highest.row,
              targetCol: highest.col,
              clicksRequired: 1,
              clicksDone: 0,
              expiresAt: now + 5500,
              rewardText: '+250 pts · +30⚡',
            });
          } else {
            const target = unmarked[Math.floor(Math.random() * unmarked.length)];
            setActiveSkill({
              id: nextIdRef.current++,
              type: 'RAPID_CHARGE',
              title: 'Reflejo Dorado',
              instruction: `Pulsa ${target.letter}-${target.number} 3 veces`,
              targetRow: target.row,
              targetCol: target.col,
              clicksRequired: 3,
              clicksDone: 0,
              expiresAt: now + 4500,
              rewardText: '+250 pts · +35⚡',
            });
          }
        }
      }
    },
    []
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

      const trophyDelta = draw
        ? 5
        : won
        ? (wasPvp ? 40 : 28) + Math.min(profile.winStreak * 4, 20)
        : -12;
      const coinsEarned = won
        ? (wasPvp ? 260 : 180) + finalPatterns.length * 40
        : draw
        ? 95
        : 55;
      const xpEarned = won ? 140 : 60;

      if (won) soundEngine.playVictory();
      else soundEngine.playDefeat();

      if (won && typeof window !== 'undefined') {
        spawnParticles(window.innerWidth * 0.5, window.innerHeight * 0.35, 'bingo');
      }

      setProfile((prev) => {
        const next: PlayerProfile = {
          ...prev,
          trophies: Math.max(0, prev.trophies + trophyDelta),
          coins: prev.coins + coinsEarned,
          xp: prev.xp + xpEarned,
          bestScore: Math.max(prev.bestScore, finalPlayerScore),
          wins: won ? prev.wins + 1 : prev.wins,
          gamesPlayed: prev.gamesPlayed + 1,
          winStreak: won ? prev.winStreak + 1 : 0,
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
          ? (wasPvp ? 220 : 180) + finalPatterns.length * 35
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
      });
      setPhase('ROUND_OVER');
    },
    [
      clanWarState.clans,
      clanWarState.playerClanId,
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
    if (wsRef.current) {
      try {
        wsRef.current.send(JSON.stringify({ type: 'leave_queue' }));
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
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

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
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
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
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
          setPvpError(String(msg.message || 'No se pudo entrar a la sala'));
          setPhase('LOBBY');
          closeSocket();
        } else if (msg.type === 'match_start') {
          const mode = (msg.arenaMode as ArenaMode) || arenaMode;
          setArenaMode(mode);
          const startWithBoost = useTurboStart && profile.freePowerTokens > 0;
          if (startWithBoost) {
            updateProfile((prev) => ({
              ...prev,
              freePowerTokens: Math.max(0, prev.freePowerTokens - 1),
            }));
          }

          const myCard = msg.mirrorCard
            ? cloneCard(msg.mirrorCard as BingoCell[][])
            : generateBingoCard();
          const oppData = msg.opponent as {
            name: string;
            avatarId: string;
            trophies: number;
          };
          const firstBall = msg.firstBall as CalledBall;

          matchEndedRef.current = false;
          setIsPvpMatch(true);
          setPlayerCard(myCard);
          setCalledBalls([firstBall]);
          setTimeLeftSec(Number(msg.durationSec) || ARENA_MODES[mode].durationSec);
          setScore(0);
          setEnergy(
            Math.min(100, (startWithBoost ? 75 : 30) + relicBonuses.startManaBonus)
          );
          setCombo(0);
          setMaxCombo(0);
          setPerfectDaubs(0);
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
          handleNewBallEvents(firstBall, 1, myCard);
        } else if (msg.type === 'ball_drop') {
          const ball = msg.ball as CalledBall;
          setCalledBalls((prev) => {
            const next = [ball, ...prev];
            setPlayerCard((curCard) => {
              handleNewBallEvents(ball, next.length, curCard);
              return curCard;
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
          showToast('¡El rival bloqueó tu ataque con su Égida de Hierro!');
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

      ws.onerror = () => {
        setPvpError('Error de conexión en vivo. Puedes jugar contra Bot IA.');
      };
    },
    [
      applyIncomingAttackToPlayer,
      arenaMode,
      closeSocket,
      finishMatch,
      handleNewBallEvents,
      profile.avatarId,
      profile.clientId,
      profile.freePowerTokens,
      profile.name,
      profile.trophies,
      relicBonuses.startManaBonus,
      showToast,
      updateProfile,
      useTurboStart,
    ]
  );

  // Start Solo / AI Battle
  const startBotBattle = useCallback(() => {
    closeSocket();
    const pickedRival = RIVAL_POOL[Math.floor(Math.random() * RIVAL_POOL.length)];
    const startWithBoost = useTurboStart && profile.freePowerTokens > 0;
    if (startWithBoost) {
      updateProfile((prev) => ({
        ...prev,
        freePowerTokens: Math.max(0, prev.freePowerTokens - 1),
      }));
    }

    const freshCard = generateBingoCard();
    const rivalCard =
      arenaMode === 'mirror' ? cloneCard(freshCard) : generateBingoCard();
    const freshDeck = generateBallDeck();

    deckIndexRef.current = 0;
    rivalClaimedIdsRef.current = new Set();
    matchEndedRef.current = false;

    setIsPvpMatch(false);
    setPlayerCard(freshCard);
    setBallDeck(freshDeck);
    setCalledBalls([]);
    setTimeLeftSec(activeArena.durationSec);
    setScore(0);
    setEnergy(
      Math.min(100, (startWithBoost ? 75 : 30) + relicBonuses.startManaBonus)
    );
    setCombo(0);
    setMaxCombo(0);
    setPerfectDaubs(0);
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
      lastActionText: 'Preparando cartón...',
      nearBingo: false,
      isHumanPvp: false,
    });

    setPhase('MATCHMAKING');
  }, [
    activeArena.durationSec,
    arenaMode,
    closeSocket,
    profile.freePowerTokens,
    relicBonuses.startManaBonus,
    updateProfile,
    useTurboStart,
  ]);

  // Auto-transition from MATCHMAKING -> PLAYING for Bot match
  useEffect(() => {
    if (phase !== 'MATCHMAKING') return;
    const t = setTimeout(() => {
      if (ballDeck.length > 0) {
        const first = { ...ballDeck[0], calledAt: Date.now() };
        deckIndexRef.current = 1;
        setCalledBalls([first]);
        handleNewBallEvents(first, 1, playerCard);
      }
      setPhase('PLAYING');
    }, 1050);
    return () => clearTimeout(t);
  }, [ballDeck, handleNewBallEvents, phase, playerCard]);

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

  // Passive Mythic Relic Mana Regeneration (Bot and PvP matches)
  useEffect(() => {
    if (phase !== 'PLAYING' || relicBonuses.passiveManaPerSec <= 0) return;
    const manaTimer = setInterval(() => {
      setEnergy((en) =>
        Math.min(100, Number((en + relicBonuses.passiveManaPerSec).toFixed(2)))
      );
    }, 1000);
    return () => clearInterval(manaTimer);
  }, [phase, relicBonuses.passiveManaPerSec]);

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
      setPlayerCard((curCard) => {
        handleNewBallEvents(nextBall, idx + 1, curCard);
        return curCard;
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

        // Occasional rival counter-attack (~7% per tick)
        if (Math.random() < 0.07) {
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
        if (available.length === 0) return prev;
        if (Math.random() > prev.profile.skillFactor) return prev;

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
          lastActionText: actionText,
          nearBingo: isNearBingo(nextCard),
        };
      });
    }, 1150);

    return () => clearInterval(rivalTimer);
  }, [applyIncomingAttackToPlayer, calledNumberSet, isPvpMatch, phase]);

  // Sync player progress to PvP server whenever score/card changes
  useEffect(() => {
    if (phase !== 'PLAYING' || !isPvpMatch || wsRef.current?.readyState !== WebSocket.OPEN) {
      return;
    }
    const markedGrid = playerCard.map((r) => r.map((c) => c.marked));
    wsRef.current.send(
      JSON.stringify({
        type: 'player_progress',
        score,
        bingosClaimed: claimedPatterns.length,
        markedGrid,
        nearBingo: isNearBingo(playerCard),
        lastActionText: `${claimedPatterns.length} Bingos`,
      })
    );
  }, [claimedPatterns.length, isPvpMatch, phase, playerCard, score]);

  // Cell Click Handler (Hazards Scrub -> Skill Challenge -> Wild -> Normal Daub)
  const handleCellClick = (
    row: number,
    col: number,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (phase !== 'PLAYING') return;
    const now = Date.now();
    const cell = playerCard[row][col];
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    // 0. Scrub Ink or Crack Ice Counter-Attack Hazard!
    if ((cell.inkHitsLeft || 0) > 0) {
      soundEngine.playScrub();
      const left = (cell.inkHitsLeft || 1) - 1;
      setPlayerCard((prev) =>
        prev.map((r, rI) =>
          r.map((c, cI) =>
            rI === row && cI === col ? { ...c, inkHitsLeft: left } : c
          )
        )
      );
      if (left === 0) {
        spawnParticles(cx, cy, 'ink');
        spawnFloatingText(row, col, '¡LIMPIO!', 'text-indigo-300');
      }
      return;
    }

    if ((cell.iceHitsLeft || 0) > 0) {
      soundEngine.playScrub();
      const left = (cell.iceHitsLeft || 1) - 1;
      setPlayerCard((prev) =>
        prev.map((r, rI) =>
          r.map((c, cI) =>
            rI === row && cI === col ? { ...c, iceHitsLeft: left } : c
          )
        )
      );
      if (left === 0) {
        spawnParticles(cx, cy, 'freeze');
        spawnFloatingText(row, col, '¡ROTO!', 'text-cyan-300');
      }
      return;
    }

    // 1. Skill Challenge
    if (
      activeSkill &&
      activeSkill.targetRow === row &&
      activeSkill.targetCol === col &&
      !cell.marked &&
      now < activeSkill.expiresAt
    ) {
      const nextClicks = activeSkill.clicksDone + 1;
      if (nextClicks >= activeSkill.clicksRequired) {
        soundEngine.playSkillSuccess();
        const mult = now < doubleUntil ? 2 : 1;
        const bonus = Math.round(250 * mult * relicBonuses.scoreBonusMult);
        setScore((s) => s + bonus);
        setEnergy((en) =>
          Math.min(
            100,
            en +
              Math.round(
                (activeSkill.type === 'RAPID_CHARGE' ? 35 : 30) *
                  activeArena.energyMult *
                  relicBonuses.manaSpeedMult
              )
          )
        );
        spawnParticles(cx, cy, 'skill');
        spawnFloatingText(row, col, `+${bonus} ¡HABILIDAD!`, 'text-emerald-300');
        setActiveSkill(null);

        if (activeSkill.type === 'TAP_HIGHEST') {
          setPlayerCard((prev) =>
            prev.map((r, rI) =>
              r.map((c, cI) =>
                rI === row && cI === col
                  ? { ...c, marked: true, markedByWild: true, justMarked: true }
                  : c
              )
            )
          );
        }
        return;
      } else {
        soundEngine.playDaub(nextClicks, false);
        setActiveSkill((prev) => (prev ? { ...prev, clicksDone: nextClicks } : null));
        spawnFloatingText(
          row,
          col,
          `${nextClicks}/${activeSkill.clicksRequired}`,
          'text-amber-300'
        );
        return;
      }
    }

    if (cell.marked) return;

    // 2. Wild Mode
    if (wildMode) {
      soundEngine.playPowerUp();
      const mult = now < doubleUntil ? 2 : 1;
      const pts = Math.round(180 * mult * relicBonuses.scoreBonusMult);
      setWildMode(false);
      setScore((s) => s + pts);
      setPlayerCard((prev) =>
        prev.map((r, rI) =>
          r.map((c, cI) =>
            rI === row && cI === col
              ? { ...c, marked: true, markedByWild: true, justMarked: true, markedAt: now }
              : c
          )
        )
      );
      spawnParticles(cx, cy, 'perfect');
      spawnFloatingText(row, col, `+${pts} COMODÍN`, 'text-amber-300');
      return;
    }

    if (now < lockedUntil) return;

    // 3. Normal Daub
    const calledMatch = calledBalls.find((b) => b.number === cell.number);
    if (calledMatch) {
      const elapsed = now - calledMatch.calledAt;
      const isPerfect = elapsed <= 1250 + relicBonuses.perfectWindowBonusMs;
      const isFast = elapsed <= activeArena.ballIntervalMs;

      const isCursedHit = cursedAlert && cursedAlert.number === cell.number;
      if (isCursedHit) {
        setCursedAlert(null);
      }

      const nextCombo = combo + 1;
      const comboMult = nextCombo >= 6 ? 2 : nextCombo >= 3 ? 1.5 : 1;
      const doubleMult = now < doubleUntil ? 2 : 1;
      const cursedFactor = isCursedHit ? relicBonuses.cursedBonusMult : 1;

      const basePts = isCursedHit ? 250 : isPerfect ? 150 : isFast ? 100 : 65;
      const gainedPts = Math.round(
        basePts * comboMult * doubleMult * relicBonuses.scoreBonusMult * cursedFactor
      );
      const rawEnergy = isCursedHit ? 40 : isPerfect ? 24 : isFast ? 16 : 10;
      const gainedEnergy = Math.round(
        rawEnergy * activeArena.energyMult * relicBonuses.manaSpeedMult
      );

      soundEngine.playDaub(nextCombo, isPerfect || Boolean(isCursedHit));
      setScore((s) => s + gainedPts);
      setEnergy((en) => Math.min(100, en + gainedEnergy));
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      if (isPerfect) setPerfectDaubs((p) => p + 1);

      setPlayerCard((prev) =>
        prev.map((r, rI) =>
          r.map((c, cI) =>
            rI === row && cI === col
              ? { ...c, marked: true, justMarked: true, markedAt: now }
              : c
          )
        )
      );

      spawnParticles(
        cx,
        cy,
        isCursedHit ? 'cursed' : isPerfect ? 'perfect' : 'daub'
      );
      spawnFloatingText(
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
    } else {
      soundEngine.playError();
      setCombo(0);
      setScore((s) => Math.max(0, s - 40));
      setLockedUntil(now + 600);
      spawnFloatingText(row, col, '-40 ERROR', 'text-rose-400');

      setPlayerCard((prev) =>
        prev.map((r, rI) =>
          r.map((c, cI) =>
            rI === row && cI === col ? { ...c, wrongShake: true } : c
          )
        )
      );
      setTimeout(() => {
        setPlayerCard((prev) =>
          prev.map((r, rI) =>
            r.map((c, cI) =>
              rI === row && cI === col ? { ...c, wrongShake: false } : c
            )
          )
        );
      }, 360);
    }
  };

  // Claim Bingo
  const handleClaimBingo = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (phase !== 'PLAYING' || unclaimedPatterns.length === 0) return;

    const now = Date.now();
    const mult = now < doubleUntil ? 2 : 1;
    const totalBonus = unclaimedPatterns.reduce(
      (acc, p) => acc + Math.round(p.points * mult * relicBonuses.bingoBonusMult),
      0
    );

    soundEngine.playBingo();
    const rect = e.currentTarget.getBoundingClientRect();
    spawnParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 'bingo');
    setBingoBurstKey((k) => k + 1);

    const newClaimed = [...claimedPatterns, ...unclaimedPatterns];
    const newScore = score + totalBonus;

    setClaimedPatterns(newClaimed);
    setScore(newScore);
    setEnergy((en) =>
      Math.min(100, en + Math.round(25 * relicBonuses.manaSpeedMult))
    );

    const hasBlackout = unclaimedPatterns.some((p) => p.id === 'blackout');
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

  // Activate one of the 8 Power-Ups
  const activatePowerUp = (
    id: PowerUpId,
    e?: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (phase !== 'PLAYING') return;
    const meta = POWERUP_CATALOG.find((p) => p.id === id);
    if (!meta) return;
    const now = Date.now();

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
      triggerCastVisuals('wild');
      spawnElementParticles('[data-bingo-board]', 0.5, 0.55, 'wild');
      return;
    }

    if (energy < meta.cost) return;
    setEnergy((en) => en - meta.cost);
    soundEngine.playSpellCast(id);
    triggerCastVisuals(id);

    if (id === 'scan') {
      setScanUntil(now + 6000);
      spawnElementParticles('[data-bingo-board]', 0.5, 0.55, 'scan');
      const missed = playerCard
        .flat()
        .find((c) => !c.marked && calledNumberSet.has(c.number));
      if (missed) {
        const mult = now < doubleUntil ? 2 : 1;
        const pts = Math.round(110 * mult * relicBonuses.scoreBonusMult);
        setScore((s) => s + pts);
        setPlayerCard((prev) =>
          prev.map((r, rI) =>
            r.map((c, cI) =>
              rI === missed.row && cI === missed.col
                ? { ...c, marked: true, justMarked: true, markedAt: now }
                : c
            )
          )
        );
        spawnCellParticles(missed.row, missed.col, 'daub');
        spawnFloatingText(missed.row, missed.col, `+${pts} RAYO`, 'text-sky-300');
      }
    } else if (id === 'magnet') {
      spawnElementParticles('[data-bingo-board]', 0.5, 0.55, 'magnet');
      // Find column with most marked cells that still has called unmarked cells
      let bestCol = -1;
      let bestScore = -1;
      for (let c = 0; c < 5; c++) {
        const colCells = [0, 1, 2, 3, 4].map((r) => playerCard[r][c]);
        const markedCount = colCells.filter((x) => x.marked).length;
        const availableCalled = colCells.filter(
          (x) => !x.marked && calledNumberSet.has(x.number)
        );
        if (availableCalled.length > 0 && markedCount > bestScore) {
          bestScore = markedCount;
          bestCol = c;
        }
      }
      if (bestCol >= 0) {
        const toMark = [0, 1, 2, 3, 4]
          .map((r) => playerCard[r][bestCol])
          .filter((x) => !x.marked && calledNumberSet.has(x.number))
          .slice(0, 2);
        const mult = now < doubleUntil ? 2 : 1;
        const perCellPts = Math.round(125 * mult * relicBonuses.scoreBonusMult);
        setScore((s) => s + toMark.length * perCellPts);
        setPlayerCard((prev) =>
          prev.map((r) =>
            r.map((c) =>
              toMark.some((t) => t.row === c.row && t.col === c.col)
                ? { ...c, marked: true, justMarked: true, markedAt: now }
                : c
            )
          )
        );
        toMark.forEach((t) => {
          spawnCellParticles(t.row, t.col, 'perfect');
          spawnFloatingText(t.row, t.col, '+IMÁN', 'text-violet-300');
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
      setRival((prev) =>
        prev
          ? {
              ...prev,
              frozenUntil: now + 6000,
              lastActionText: 'Congelado por 6s',
            }
          : prev
      );
      spawnElementParticles('[data-rival-panel]', 0.78, 0.35, 'freeze');
    } else if (id === 'ink') {
      if (isPvpMatch && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'send_attack', attackType: 'ink' }));
      }
      setRival((prev) =>
        prev
          ? {
              ...prev,
              inkedUntil: now + 7000,
              lastActionText: 'Entintado por 7s',
            }
          : prev
      );
      spawnElementParticles('[data-rival-panel]', 0.78, 0.35, 'ink');
    } else if (id === 'shield') {
      setShieldUntil(now + 10000);
      // Immediately clear any ink or ice hazards on player's board!
      setPlayerCard((prev) =>
        prev.map((r) => r.map((c) => ({ ...c, inkHitsLeft: 0, iceHitsLeft: 0 })))
      );
      spawnElementParticles('[data-bingo-board]', 0.5, 0.55, 'shield');
      showToast('¡Égida de Hierro activa 10s! Tabla purificada');
    } else if (id === 'overdrive') {
      const mult = now < doubleUntil ? 2 : 1;
      const pts = Math.round(250 * mult * relicBonuses.scoreBonusMult);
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
  const selectedAvatar =
    AVATARS.find((a) => a.id === profile.avatarId) || AVATARS[0];
  const isDoubleActive = nowMs < doubleUntil;
  const isScanActive = nowMs < scanUntil;
  const isShieldActive = nowMs < shieldUntil;

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0A0F] text-[#FAF5E8] relative overflow-x-hidden">
      {showSplash && (
        <SplashScreen
          onEnter={() => setShowSplash(false)}
          muted={muted}
          onToggleMute={() => setMuted(soundEngine.toggleMute())}
        />
      )}

      {/* Medieval Torchlit Colosseum Backdrop + Warm Obsidian Scrim */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <img
          src={GAME_ASSETS.arenaBackdrop}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#09070B]/78 via-[#0C0A0F]/68 to-[#08060A]/90" />
      </div>

      <VictoryCelebrationCanvas
        active={phase === 'ROUND_OVER' && Boolean(roundSummary?.won)}
      />
      <ParticleCanvas events={particles} />

      {/* 3-Zone Forged Iron & Burnished Bronze Marquee Bar */}
      <header className="w-full border-b-2 border-amber-400/35 bg-gradient-to-b from-[#231926]/95 via-[#161119]/95 to-[#0D0A10]/95 backdrop-blur-md shadow-[0_12px_32px_rgba(0,0,0,0.75)] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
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
            <span className="w-9 h-9 rounded-xl bg-gradient-to-b from-amber-200 via-amber-400 to-amber-700 border-b-[3px] border-amber-950 shadow-[inset_0_1px_2px_rgba(255,255,255,0.75),0_4px_12px_rgba(217,119,6,0.45)] flex items-center justify-center font-display font-black text-stone-950 text-sm transition-transform group-hover:scale-105">
              75
            </span>
            <span className="font-display text-lg sm:text-xl font-black tracking-wide text-[#FAF3E0] drop-shadow">
              BINGO <span className="text-amber-300">KINGS</span>
            </span>
          </button>

          <nav className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-display font-bold text-[#EDE4D3]">
            <button
              type="button"
              onClick={() => setShowLeaderboard(true)}
              className="px-3 py-1.5 rounded-xl bg-[#141018] hover:bg-[#241B29] border border-amber-400/20 border-b-[3px] border-b-[#070509] shadow-[inset_0_1px_1px_rgba(255,220,165,0.12)] hover:text-amber-100 transition-all active:translate-y-[1px] whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Leyendas</span>
            </button>

            <button
              type="button"
              onClick={() => {
                refreshClanWar();
                setShowClansModal(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#141018] hover:bg-[#241B29] border border-amber-400/25 border-b-[3px] border-b-[#070509] shadow-[inset_0_1px_1px_rgba(255,220,165,0.14)] hover:text-amber-100 transition-all active:translate-y-[1px] whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Shield className="w-4 h-4 text-amber-300" />
              <span>Clanes</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDailyRewards(true)}
              className={`px-3 py-1.5 rounded-xl border border-b-[3px] shadow-[inset_0_1px_1px_rgba(255,220,165,0.14)] transition-all active:translate-y-[1px] whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                hasUnclaimedDaily
                  ? 'bg-gradient-to-b from-emerald-500/25 to-emerald-950/60 border-emerald-400/60 border-b-emerald-950 text-emerald-200 hover:text-white'
                  : 'bg-[#141018] hover:bg-[#241B29] border-amber-400/20 border-b-[#070509] hover:text-amber-100'
              }`}
            >
              <Gift
                className={`w-4 h-4 ${
                  hasUnclaimedDaily ? 'text-emerald-300' : 'text-amber-300/75'
                }`}
              />
              <span>Tesoro{hasUnclaimedDaily ? ' · ¡Hoy!' : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowRulesModal(true)}
              className="hidden sm:flex px-3 py-1.5 rounded-xl bg-[#141018] hover:bg-[#241B29] border border-amber-400/20 border-b-[3px] border-b-[#070509] shadow-[inset_0_1px_1px_rgba(255,220,165,0.12)] hover:text-amber-100 transition-all active:translate-y-[1px] whitespace-nowrap shrink-0 items-center gap-1.5"
            >
              <HelpCircle className="w-4 h-4 text-amber-300" />
              <span>Códice</span>
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMuted(soundEngine.toggleMute())}
              aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-b from-[#2B212F] to-[#161119] hover:from-[#382A3E] hover:to-[#1F1723] border border-amber-400/25 border-b-[3px] border-b-[#070509] shadow-[inset_0_1px_1px_rgba(255,220,165,0.18)] text-xs font-display font-bold text-[#FAF3E0] flex items-center gap-1.5 transition-all active:translate-y-[1px] whitespace-nowrap shrink-0"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-400" />
              )}
              <span className="hidden sm:inline">{muted ? 'Silencio' : 'Sonido'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col">
        {/* ================= LOBBY ================= */}
        {phase === 'LOBBY' && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left / Main Arena + Modes + Grimoire Draft */}
            <section className="lg:col-span-7 flex flex-col gap-5">
              {/* Arena Mode Selector & Launch */}
              <div className="rounded-[26px] p-[2px] bg-gradient-to-b from-amber-300/75 via-amber-600/45 to-stone-950 shadow-[0_22px_50px_rgba(0,0,0,0.82)]">
                <div className="rounded-[24px] bg-gradient-to-b from-[#261B29]/95 via-[#18121B]/95 to-[#0E0A11]/95 backdrop-blur-md p-5 sm:p-6 shadow-[inset_0_2px_4px_rgba(255,220,165,0.16),inset_0_-8px_18px_rgba(0,0,0,0.75)]">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-xs font-display font-extrabold text-amber-300 tracking-wide mb-1.5">
                        Elige Campo de Batalla · 75 Orbes en Tiempo Real
                      </div>
                      <h1 className="font-display text-2xl sm:text-4xl font-black text-[#FAF3E0] leading-tight [text-wrap:balance] drop-shadow">
                        Duelo de acero, hechizos y Bingo rúnico.
                      </h1>
                    </div>
                    <div className="hidden sm:block p-[2px] rounded-2xl bg-gradient-to-b from-amber-200 via-amber-500 to-amber-900 shadow-[0_10px_28px_rgba(217,119,6,0.38)] shrink-0">
                      <div className="w-20 h-20 rounded-[14px] overflow-hidden bg-[#0A080C]">
                        <img
                          src={GAME_ASSETS.championTrophy}
                          alt="Blasón del Campeón"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 3D Enchanted Runic Orb Tray */}
                  <div className="mt-4 rounded-2xl bg-[#09070B] border border-amber-400/25 px-4 py-3 shadow-[inset_0_4px_12px_rgba(0,0,0,0.88)] flex items-center justify-between gap-2 overflow-x-auto">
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
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(Object.keys(ARENA_MODES) as ArenaMode[]).map((modeKey) => {
                      const m = ARENA_MODES[modeKey];
                      const selected = arenaMode === modeKey;
                      return (
                        <button
                          key={modeKey}
                          type="button"
                          onClick={() => setArenaMode(modeKey)}
                          className={`rounded-2xl p-3.5 text-left transition-all border-b-4 active:translate-y-[2px] active:border-b-2 ${
                            selected
                              ? 'bg-gradient-to-b from-amber-400/25 via-amber-700/20 to-[#1B1316] border border-amber-300 border-b-amber-700 text-[#FAF3E0] shadow-[0_8px_22px_rgba(217,119,6,0.28),inset_0_1px_2px_rgba(255,235,190,0.28)]'
                              : 'bg-gradient-to-b from-[#251D29] to-[#140F17] border border-amber-400/15 border-b-[#070509] text-stone-300 hover:border-amber-300/45 shadow-[inset_0_1px_1px_rgba(255,220,165,0.1)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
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

                  {/* Launch Buttons: Bot vs Live PvP */}
                  <div className="mt-5 pt-4 border-t border-amber-400/15 flex flex-col gap-3.5">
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <button
                        type="button"
                        onClick={startBotBattle}
                        className="py-3.5 px-5 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-500 to-orange-700 hover:from-amber-200 hover:to-orange-600 border-b-[5px] border-amber-950 text-stone-950 font-display font-black text-sm sm:text-base shadow-[inset_0_2px_2px_rgba(255,255,255,0.65),0_10px_24px_rgba(217,119,6,0.35)] flex items-center justify-center gap-2 transition-all active:translate-y-[3px] active:border-b-2 whitespace-nowrap"
                      >
                        <Play className="w-4 h-4 fill-stone-950" />
                        <span>Duelo Rápido (vs IA)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => connectPvpSocket({ type: 'quick_pvp' })}
                        className="py-3.5 px-5 rounded-2xl bg-gradient-to-b from-emerald-300 via-emerald-500 to-teal-700 hover:from-emerald-200 hover:to-teal-600 border-b-[5px] border-teal-950 text-stone-950 font-display font-black text-sm sm:text-base shadow-[inset_0_2px_2px_rgba(255,255,255,0.65),0_10px_24px_rgba(16,185,129,0.28)] flex items-center justify-center gap-2 transition-all active:translate-y-[3px] active:border-b-2 whitespace-nowrap"
                      >
                        <Swords className="w-4 h-4" />
                        <span>Justa PvP En Vivo</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 8-Skill Grimoire Draft */}
              <div className="rounded-[24px] p-[2px] bg-gradient-to-b from-amber-300/55 via-stone-600/40 to-stone-950 shadow-[0_18px_38px_rgba(0,0,0,0.75)]">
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
                          className={`rounded-2xl p-3 text-left transition-all flex flex-col justify-between gap-2 border-b-4 active:translate-y-[2px] active:border-b-2 ${
                            equipped
                              ? 'bg-gradient-to-b from-amber-400/25 via-amber-700/20 to-[#1B1316] border border-amber-300 border-b-amber-700 text-[#FAF3E0] shadow-[0_6px_16px_rgba(217,119,6,0.25),inset_0_1px_2px_rgba(255,235,190,0.25)]'
                              : 'bg-gradient-to-b from-[#261E2B] to-[#130E16] border border-amber-400/15 border-b-[#070509] text-stone-300 hover:border-amber-300/45 shadow-[inset_0_1px_1px_rgba(255,220,165,0.1)]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="w-8 h-8 rounded-xl bg-[#09070B] border border-amber-400/20 shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)] flex items-center justify-center">
                              {POWERUP_ICONS[skill.id]}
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

              {/* Passive Mythic Relics Showcase & Selector */}
              <div className="rounded-[24px] p-[2px] bg-gradient-to-b from-amber-300/65 via-amber-700/40 to-stone-950 shadow-[0_18px_38px_rgba(0,0,0,0.75)]">
                <div className="rounded-[22px] bg-gradient-to-b from-[#231B26]/95 via-[#16121A]/95 to-[#0D0A10]/95 p-5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.12),inset_0_-6px_14px_rgba(0,0,0,0.7)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h2 className="font-display font-black text-base text-[#FAF3E0] drop-shadow flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>Reliquias Míticas Pasivas</span>
                      </h2>
                      <p className="text-xs text-stone-300">
                        Equipa hasta 2 reliquias sagradas · Activas todo el combate
                      </p>
                    </div>
                    <span className="rounded-xl bg-[#09070B] border border-amber-400/35 px-3 py-1 font-mono-tabular font-black text-xs text-amber-300 shadow-[inset_0_2px_5px_rgba(0,0,0,0.8)] shrink-0">
                      {equippedRelicIds.length}/2 equipadas
                    </span>
                  </div>

                  {/* Active Combined Bonuses Strip */}
                  <div className="mb-3.5 rounded-xl bg-[#09070B] border border-amber-400/25 px-3.5 py-2 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-display font-bold text-amber-200">
                      Aura Pasiva Activa:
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
                      return (
                        <button
                          key={relic.id}
                          type="button"
                          onClick={() => toggleRelic(relic.id)}
                          className={`rounded-2xl p-3 text-left transition-all flex items-center gap-3 border-b-4 active:translate-y-[2px] active:border-b-2 ${
                            equipped
                              ? 'bg-gradient-to-b from-amber-400/25 via-amber-700/20 to-[#1B1316] border border-amber-300 border-b-amber-700 text-[#FAF3E0] shadow-[0_8px_18px_rgba(217,119,6,0.28),inset_0_1px_2px_rgba(255,235,190,0.28)]'
                              : 'bg-gradient-to-b from-[#261E2B] to-[#130E16] border border-amber-400/15 border-b-[#070509] text-stone-300 hover:border-amber-300/45 shadow-[inset_0_1px_1px_rgba(255,220,165,0.1)]'
                          }`}
                        >
                          <div
                            className={`w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-xl p-[2px] shrink-0 ${
                              equipped
                                ? 'bg-gradient-to-b from-amber-200 via-amber-400 to-amber-800 shadow-[0_0_16px_rgba(251,191,36,0.4)]'
                                : 'bg-stone-700/50'
                            }`}
                          >
                            <div className="w-full h-full rounded-[10px] overflow-hidden bg-[#09070B]">
                              <img
                                src={GAME_ASSETS[relic.imageKey]}
                                alt={relic.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-display font-extrabold text-xs sm:text-sm text-[#FAF3E0] truncate">
                                {relic.name}
                              </span>
                              {equipped && (
                                <span className="text-[10px] font-display font-black text-stone-950 bg-amber-300 px-1.5 py-0.5 rounded-md shrink-0">
                                  EQUIPADA
                                </span>
                              )}
                            </div>
                            <div className={`text-[11px] font-medium leading-snug mt-1 ${relic.accentClass}`}>
                              {relic.effectDesc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Right Column: Champion Profile, Private Citadel Room & Shortcuts */}
            <aside className="lg:col-span-5 flex flex-col gap-5">
              {/* Champion Plaque */}
              <div className="rounded-[24px] p-[2px] bg-gradient-to-b from-amber-300/65 via-amber-700/40 to-stone-950 shadow-[0_18px_38px_rgba(0,0,0,0.75)]">
                <div className="rounded-[22px] bg-gradient-to-b from-[#231B26]/95 via-[#16121A]/95 to-[#0D0A10]/95 p-5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.12),inset_0_-6px_14px_rgba(0,0,0,0.7)] flex flex-col gap-4">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${selectedAvatar.bg} border-2 border-amber-200/50 shadow-[inset_0_2px_4px_rgba(255,255,255,0.45),0_6px_14px_rgba(0,0,0,0.65)] flex items-center justify-center text-2xl shrink-0`}
                    >
                      {selectedAvatar.symbol}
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
                        className={`flex-1 py-2 rounded-xl border-b-[3px] text-lg transition-all active:translate-y-[1px] ${
                          profile.avatarId === av.id
                            ? 'bg-gradient-to-b from-amber-400/30 to-amber-700/25 border border-amber-300 border-b-amber-700 shadow-[0_4px_12px_rgba(217,119,6,0.28)]'
                            : 'bg-[#100C13] border border-amber-400/15 border-b-[#070509] hover:border-amber-300/40'
                        }`}
                      >
                        {av.symbol}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-amber-400/15">
                    <div className="rounded-xl bg-[#09070B] border border-amber-400/15 p-3 shadow-[inset_0_3px_8px_rgba(0,0,0,0.8)]">
                      <div className="text-[11px] text-stone-400">Rango · Coronas</div>
                      <div className={`font-display font-extrabold text-sm ${league.color}`}>
                        {league.name}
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
                </div>
              </div>

              {/* Private PvP Citadel Room Box */}
              <div className="rounded-[24px] p-[2px] bg-gradient-to-b from-emerald-400/55 via-stone-600/40 to-stone-950 shadow-[0_16px_34px_rgba(0,0,0,0.72)]">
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
                          {emblem ? emblem.symbol : <Shield className="w-5 h-5 text-amber-300" />}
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

              {/* Daily Treasure & Hall of Legends Shortcuts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setShowDailyRewards(true)}
                  className={`rounded-2xl p-4 text-left transition-all flex items-center justify-between gap-3 border-b-4 active:translate-y-[2px] active:border-b-2 ${
                    hasUnclaimedDaily
                      ? 'bg-gradient-to-b from-emerald-500/25 via-emerald-900/35 to-[#0D1615] border border-emerald-400 border-b-emerald-950 shadow-[0_8px_20px_rgba(16,185,129,0.25)]'
                      : 'bg-gradient-to-b from-[#231B26] to-[#120E15] border border-amber-400/15 border-b-[#070509] hover:border-amber-300/45 shadow-[inset_0_1px_1px_rgba(255,220,165,0.12)]'
                  }`}
                >
                  <div>
                    <div className="font-display font-extrabold text-sm text-[#FAF3E0]">
                      Tesoro Diario
                    </div>
                    <div className="text-xs text-stone-300 mt-0.5">
                      {hasUnclaimedDaily
                        ? '¡Cofre listo para abrir!'
                        : `Racha: ${profile.dailyStreak} días`}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#09070B] border border-amber-400/20 shadow-[inset_0_2px_5px_rgba(0,0,0,0.85)] flex items-center justify-center shrink-0">
                    <Gift
                      className={`w-5 h-5 ${
                        hasUnclaimedDaily ? 'text-emerald-300' : 'text-amber-300/70'
                      }`}
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setShowLeaderboard(true)}
                  className="rounded-2xl p-4 bg-gradient-to-b from-[#231B26] to-[#120E15] border border-amber-400/15 border-b-4 border-b-[#070509] hover:border-amber-300/45 shadow-[inset_0_1px_1px_rgba(255,220,165,0.12)] text-left transition-all active:translate-y-[2px] active:border-b-2 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-display font-extrabold text-sm text-[#FAF3E0]">
                      Salón de Leyendas
                    </div>
                    <div className="text-xs text-stone-300 mt-0.5">
                      Clasificación del reino
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#09070B] border border-amber-400/20 shadow-[inset_0_2px_5px_rgba(0,0,0,0.85)] flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5 text-amber-400" />
                  </div>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* ================= PVP WAITING ROOM ================= */}
        {phase === 'PVP_WAITING' && (
          <div className="flex-1 flex items-center justify-center py-10">
            <div className="w-full max-w-md rounded-[26px] p-[3px] bg-gradient-to-b from-emerald-300/65 via-amber-500/40 to-stone-950 shadow-[0_24px_50px_rgba(0,0,0,0.85)]">
              <div className="rounded-[23px] bg-gradient-to-b from-[#231B26] via-[#16121A] to-[#0D0A10] p-7 text-center shadow-[inset_0_2px_4px_rgba(255,220,165,0.16)]">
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
          <div className="flex-1 flex items-center justify-center py-10">
            <div className="w-full max-w-md rounded-[26px] p-[3px] bg-gradient-to-b from-amber-300/75 via-amber-600/45 to-stone-950 shadow-[0_24px_50px_rgba(0,0,0,0.85)]">
              <div className="rounded-[23px] bg-gradient-to-b from-[#231B26] via-[#16121A] to-[#0D0A10] p-8 text-center shadow-[inset_0_2px_4px_rgba(255,220,165,0.16)]">
                <div className="text-xs font-display font-extrabold text-amber-300 tracking-wide mb-2">
                  {activeArena.name}
                </div>
                <h2 className="font-display text-2xl font-black text-[#FAF3E0] mb-6 drop-shadow">
                  ¡Retador en la Arena!
                </h2>

                <div className="rounded-2xl bg-[#09070B] border border-amber-400/20 p-5 mb-6 shadow-[inset_0_4px_12px_rgba(0,0,0,0.88)] flex items-center justify-center gap-6">
                  <div className="flex flex-col items-center gap-2">
                    <div
                      className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${selectedAvatar.bg} border-2 border-amber-200/50 shadow-[inset_0_2px_4px_rgba(255,255,255,0.45),0_8px_16px_rgba(0,0,0,0.65)] flex items-center justify-center text-3xl`}
                    >
                      {selectedAvatar.symbol}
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
                      className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${
                        (
                          AVATARS.find((a) => a.id === rival.profile.avatarId) ||
                          AVATARS[0]
                        ).bg
                      } border-2 border-amber-200/50 shadow-[inset_0_2px_4px_rgba(255,255,255,0.45),0_8px_16px_rgba(0,0,0,0.65)] flex items-center justify-center text-3xl`}
                    >
                      {
                        (
                          AVATARS.find((a) => a.id === rival.profile.avatarId) ||
                          AVATARS[0]
                        ).symbol
                      }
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
          <div className="flex-1 flex flex-col gap-3">
            {/* Forged Iron & Bronze Scoreboard Top Battle HUD */}
            <div className="rounded-[22px] p-[2px] bg-gradient-to-b from-amber-300/65 via-amber-700/45 to-stone-950 shadow-[0_14px_32px_rgba(0,0,0,0.72)]">
              <div className="rounded-[20px] bg-gradient-to-b from-[#231B26]/95 via-[#16121A]/95 to-[#0D0A10]/95 px-4 py-2.5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.14),inset_0_-4px_10px_rgba(0,0,0,0.7)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                  <div className="rounded-xl bg-[#09070B] border border-amber-400/20 px-3.5 py-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]">
                    <div className="text-[10px] font-display font-bold text-stone-400">
                      Tu Gloria · {activeArena.name}
                    </div>
                    <div className="font-mono-tabular font-black text-xl sm:text-2xl text-[#FAF3E0] leading-tight">
                      {score.toLocaleString('es-ES')}
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#09070B] border border-amber-400/20 px-3.5 py-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]">
                    <div className="text-[10px] font-display font-bold text-stone-400">
                      Furia
                    </div>
                    <div className="font-display font-extrabold text-base sm:text-lg text-amber-300 flex items-center gap-1 leading-tight">
                      <Flame className="w-4 h-4 text-orange-400" />
                      <span className="font-mono-tabular">
                        {combo >= 6 ? 'x2.0 FIEBRE' : combo >= 3 ? 'x1.5' : `x1 (${combo})`}
                      </span>
                    </div>
                  </div>

                  {/* Visible Equipped Mythic Relics Medallions */}
                  <div className="rounded-xl bg-[#09070B] border border-amber-400/25 px-3 py-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] flex items-center gap-2.5">
                    <div className="flex items-center -space-x-1.5 shrink-0">
                      {equippedRelicIds.map((rId) => {
                        const relic = MYTHIC_RELICS.find((r) => r.id === rId);
                        if (!relic) return null;
                        return (
                          <div
                            key={relic.id}
                            title={`${relic.name}: ${relic.effectDesc}`}
                            className="w-8 h-8 rounded-lg p-[1.5px] bg-gradient-to-b from-amber-200 to-amber-700 shadow-[0_0_10px_rgba(245,158,11,0.35)]"
                          >
                            <img
                              src={GAME_ASSETS[relic.imageKey]}
                              alt={relic.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full rounded-[6px] object-cover"
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="leading-tight">
                      <div className="text-[10px] font-display font-bold text-amber-200/90">
                        Reliquias
                      </div>
                      <div className="text-[11px] font-mono-tabular font-black text-cyan-300 whitespace-nowrap">
                        +{relicBonuses.passiveManaPerSec.toFixed(1)}⚡/s · +{Math.round((relicBonuses.scoreBonusMult - 1) * 100)}% pts
                      </div>
                    </div>
                  </div>

                  {isDoubleActive && (
                    <div className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-600 border-b-[3px] border-amber-950 text-stone-950 font-display font-black text-xs shadow">
                      2× GLORIA · {Math.ceil((doubleUntil - nowMs) / 1000)}s
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex items-center gap-2 font-mono-tabular font-black text-lg sm:text-xl px-4 py-2 rounded-xl border shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)] ${
                      timeLeftSec <= 15
                        ? 'bg-rose-950/90 border-rose-400 text-rose-200 shadow-[0_0_16px_rgba(244,63,94,0.35)]'
                        : 'bg-[#09070B] border-amber-400/20 text-[#FAF3E0]'
                    }`}
                  >
                    <Clock className="w-4 h-4 text-amber-300" />
                    <span>
                      {Math.floor(timeLeftSec / 60)}:
                      {String(timeLeftSec % 60).padStart(2, '0')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Attack / Shield Toast */}
            {attackToast && (
              <div className="rounded-2xl bg-gradient-to-r from-amber-700/35 via-amber-500/25 to-amber-700/35 border border-amber-300/70 border-b-[3px] border-b-amber-900 px-4 py-2 text-xs sm:text-sm font-display font-extrabold text-amber-100 text-center shadow-lg animate-pop-in">
                {attackToast}
              </div>
            )}

            {/* Cursed Orb Alert */}
            {cursedAlert && (
              <div className="rounded-2xl bg-gradient-to-r from-rose-950/95 via-rose-900/85 to-rose-950/95 border border-rose-400 border-b-[3px] border-b-rose-950 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-lg animate-pop-in">
                <div className="flex items-center gap-2">
                  <Skull className="w-5 h-5 text-rose-300 shrink-0" />
                  <span className="text-xs sm:text-sm font-display font-bold text-[#FAF3E0]">
                    ¡Orbe Maldito {cursedAlert.letter}-{cursedAlert.number} en tu tabla! Purifícalo antes de{' '}
                    {Math.max(1, Math.ceil((cursedAlert.expiresAt - nowMs) / 1000))}s (+250 pts / +40⚡)
                  </span>
                </div>
                <span className="text-xs font-mono-tabular font-black text-rose-200 bg-[#09070B]/85 px-2.5 py-1 rounded-lg">
                  Maldición: -120 pts
                </span>
              </div>
            )}

            {/* Active Skill Challenge Banner */}
            {activeSkill && (
              <div className="rounded-2xl bg-gradient-to-r from-emerald-950/95 via-emerald-900/80 to-teal-950/95 border border-emerald-400 border-b-[3px] border-b-emerald-950 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-lg animate-pop-in">
                <div className="flex items-center gap-2.5">
                  <Crosshair className="w-5 h-5 text-emerald-300 shrink-0" />
                  <div>
                    <span className="font-display font-extrabold text-sm text-[#FAF3E0]">
                      {activeSkill.title}:
                    </span>{' '}
                    <span className="text-xs sm:text-sm text-emerald-100">
                      {activeSkill.instruction}
                    </span>
                  </div>
                </div>
                <div className="text-xs font-mono-tabular font-black text-amber-300 bg-[#09070B]/85 px-2.5 py-1 rounded-lg">
                  {activeSkill.rewardText} ·{' '}
                  {Math.max(1, Math.ceil((activeSkill.expiresAt - nowMs) / 1000))}s
                </div>
              </div>
            )}

            {/* Main 3-Column Responsive Arena */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* LEFT: Runic Orb Reliquary & 3 Equipped Spells */}
              <div className="lg:col-span-4 flex flex-col gap-3.5">
                {/* 3D Bronze & Crimson Velvet Orb Hopper */}
                <div className="rounded-[22px] p-[2px] bg-gradient-to-b from-amber-300/70 via-amber-700/45 to-stone-950 shadow-2xl">
                  <div className="rounded-[20px] bg-gradient-to-b from-[#251A28] to-[#110C14] p-3.5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.14),inset_0_-4px_10px_rgba(0,0,0,0.72)] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {currentBall ? (
                        <div className="relative flex items-center justify-center shrink-0">
                          {currentBall.isCursed && (
                            <img
                              src={GAME_ASSETS.fxCursedEmber}
                              alt=""
                              referrerPolicy="no-referrer"
                              aria-hidden="true"
                              className="pointer-events-none absolute -inset-4 w-28 h-28 object-cover mix-blend-screen animate-spin-slow"
                            />
                          )}
                          <BingoBall3D
                            key={currentBall.number}
                            letter={currentBall.letter}
                            number={currentBall.number}
                            size="lg"
                            isCursed={currentBall.isCursed}
                            animateDrop
                          />
                        </div>
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-[#09070B] border border-amber-400/20 shadow-inner flex items-center justify-center text-xs text-stone-400 shrink-0">
                          --
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-stone-400">
                          Orbe ({calledBalls.length}/75)
                        </div>
                        <div className="font-display font-extrabold text-sm text-[#FAF3E0] mt-0.5 truncate">
                          {currentBall
                            ? `${currentBall.letter}-${currentBall.number}${
                                currentBall.isCursed ? ' · Maldito' : ''
                              }`
                            : 'Invocando...'}
                        </div>
                        <div className="text-[11px] text-amber-300 mt-0.5">
                          Toca veloz para ¡PERFECTO!
                        </div>
                      </div>
                    </div>

                    {/* Recessed 3D Conveyor Slot */}
                    <div className="rounded-xl bg-[#09070B]/90 border border-amber-400/15 px-2 py-2 shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)] flex items-center gap-1.5 shrink-0">
                      {recentBalls.map((b) => (
                        <BingoBall3D
                          key={b.number}
                          letter={b.letter}
                          number={b.number}
                          size="sm"
                          isCursed={b.isCursed}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Arcane Mana Bar & Equipped 3-Spell Loadout */}
                <div className="rounded-[22px] p-[2px] bg-gradient-to-b from-amber-300/55 via-stone-600/40 to-stone-950 shadow-[0_14px_30px_rgba(0,0,0,0.72)]">
                  <div className="rounded-[20px] bg-gradient-to-b from-[#231B26]/95 via-[#16121A]/95 to-[#0D0A10]/95 p-3.5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.12),inset_0_-4px_10px_rgba(0,0,0,0.7)] flex flex-col gap-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-display font-extrabold text-[#FAF3E0] flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-amber-400" />
                        Maná Rúnico
                      </span>
                      <span className="font-mono-tabular font-black text-amber-300 bg-[#09070B] border border-amber-400/20 px-2.5 py-0.5 rounded-lg">
                        {Math.floor(energy)}/100 ⚡
                      </span>
                    </div>

                    <div className="h-3.5 rounded-full bg-[#09070B] p-0.5 border border-amber-400/20 shadow-[inset_0_2px_5px_rgba(0,0,0,0.9)] overflow-hidden">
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

                        return (
                          <button
                            key={skillId}
                            type="button"
                            disabled={!canAfford}
                            onClick={(e) => activatePowerUp(skillId, e)}
                            className={`relative p-2.5 rounded-xl text-left transition-all border-b-4 active:translate-y-[2px] active:border-b-2 overflow-hidden ${
                              isCasting
                                ? 'bg-gradient-to-b from-amber-300/40 via-amber-500/30 to-[#221928] border border-amber-200 border-b-amber-700 text-[#FAF3E0] ring-2 ring-amber-300/80 shadow-[0_0_22px_rgba(251,191,36,0.55)]'
                                : isWildActive
                                ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-stone-950 border border-amber-200 border-b-amber-800 shadow-lg'
                                : canAfford
                                ? 'bg-gradient-to-b from-[#2B212F] to-[#17121B] hover:from-[#382A3E] hover:to-[#211926] border border-amber-300/45 border-b-[#070509] text-[#FAF3E0] shadow-[inset_0_1px_1px_rgba(255,220,165,0.18)]'
                                : 'bg-[#0F0C12] border border-white/5 border-b-[#050407] text-stone-500 cursor-not-allowed opacity-70'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                                  isWildActive ? 'bg-stone-950/15' : 'bg-[#09070B]'
                                }`}
                              >
                                {POWERUP_ICONS[skillId]}
                              </span>
                              <span className="font-mono-tabular text-[11px] font-black">
                                {meta.cost}⚡
                              </span>
                            </div>
                            <div className="font-display font-extrabold text-xs mt-1.5 truncate">
                              {isWildActive ? 'Elige...' : meta.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* CENTER: 5x5 Runic War Tablet */}
              <div className="lg:col-span-5 flex flex-col gap-3" data-bingo-board>
                <BingoCard
                  card={playerCard}
                  calledNumbers={calledNumberSet}
                  wildMode={wildMode}
                  scanActive={isScanActive}
                  shieldActive={isShieldActive}
                  cursedBallNumber={cursedAlert?.number ?? null}
                  lockedUntil={lockedUntil}
                  winningCellKeys={winningCellKeys}
                  activeSkill={activeSkill}
                  floatingScores={floatingScores}
                  bingoBurstKey={bingoBurstKey}
                  onCellClick={handleCellClick}
                />

                <button
                  type="button"
                  disabled={unclaimedPatterns.length === 0}
                  onClick={handleClaimBingo}
                  className={`w-full py-4 px-5 rounded-2xl font-display font-black text-base sm:text-lg tracking-wide transition-all flex items-center justify-center gap-2 border-b-[5px] ${
                    unclaimedPatterns.length > 0
                      ? 'bg-gradient-to-b from-emerald-300 via-emerald-500 to-teal-700 hover:from-emerald-200 hover:to-teal-600 border-teal-950 text-stone-950 shadow-[inset_0_2px_2px_rgba(255,255,255,0.65),0_0_28px_rgba(16,185,129,0.5)] active:translate-y-[3px] active:border-b-2'
                      : 'bg-gradient-to-b from-[#231B26] to-[#130E16] border border-amber-400/15 border-b-[#070509] text-stone-400 cursor-not-allowed shadow-[inset_0_1px_1px_rgba(255,220,165,0.1)]'
                  }`}
                >
                  <Award className="w-5 h-5" />
                  <span>
                    {unclaimedPatterns.length > 0
                      ? `¡CANTAR BINGO! (${unclaimedPatterns
                          .map((p) => p.name)
                          .join(' + ')})`
                      : 'Completa una línea, 4 esquinas o X'}
                  </span>
                </button>
              </div>

              {/* RIGHT: Rival War Banner & Claimed Bingos */}
              <div className="lg:col-span-3 flex flex-col gap-3.5">
                <div data-rival-panel>
                  <RivalPanel rival={rival} playerScore={score} nowMs={nowMs} />
                </div>

                <div className="rounded-[22px] p-[2px] bg-gradient-to-b from-emerald-400/45 via-stone-600/40 to-stone-950 shadow-[0_12px_26px_rgba(0,0,0,0.68)]">
                  <div className="rounded-[20px] bg-gradient-to-b from-[#231B26]/95 via-[#16121A]/95 to-[#0D0A10]/95 p-3.5 shadow-[inset_0_2px_4px_rgba(255,220,165,0.12)]">
                    <div className="font-display font-extrabold text-xs text-[#EDE4D3] mb-2">
                      Hazañas Cantadas ({claimedPatterns.length})
                    </div>
                    {claimedPatterns.length === 0 ? (
                      <div className="text-xs text-stone-400 rounded-xl bg-[#09070B] border border-amber-400/10 p-2.5 shadow-[inset_0_2px_5px_rgba(0,0,0,0.85)]">
                        Ninguna aún · Encadena formaciones para multiplicar tu gloria.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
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
          <div className="flex-1 flex items-center justify-center py-6">
            <div className="w-full max-w-lg rounded-[28px] p-[3px] bg-gradient-to-b from-amber-300/80 via-amber-600/45 to-stone-950 shadow-[0_28px_64px_rgba(0,0,0,0.88)] animate-pop-in">
              <div className="rounded-[25px] bg-gradient-to-b from-[#261B29]/95 via-[#17121B]/95 to-[#0D0A10]/95 backdrop-blur-md p-6 sm:p-8 shadow-[inset_0_2px_4px_rgba(255,220,165,0.18)] text-center relative overflow-hidden">
                {roundSummary.won && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-amber-500/20 blur-3xl"
                    />
                    <img
                      src={GAME_ASSETS.fxBingoExplosion}
                      alt=""
                      referrerPolicy="no-referrer"
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-80 object-cover mix-blend-screen opacity-60 animate-spin-slow"
                    />
                  </>
                )}
                <div className="w-20 h-20 mx-auto mb-3 p-[2px] rounded-2xl bg-gradient-to-b from-amber-200 via-amber-500 to-amber-900 shadow-[0_10px_28px_rgba(217,119,6,0.45)] relative z-10">
                  <div className="w-full h-full rounded-[14px] overflow-hidden bg-[#09070B]">
                    <img
                      src={GAME_ASSETS.championTrophy}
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
                        : startBotBattle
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
                    onClick={() => setPhase('LOBBY')}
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
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="mt-5 w-full py-3 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-500 to-orange-700 hover:from-amber-200 hover:to-orange-600 border-b-[5px] border-amber-950 text-stone-950 font-display font-black text-sm shadow-[inset_0_2px_2px_rgba(255,255,255,0.65)] transition-all active:translate-y-[2px] active:border-b-2"
              >
                ¡Al combate!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
