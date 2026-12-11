import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  ARENA_MODES,
  generateBallDeck,
  generateBingoCard,
} from './src/utils/bingoEngine.ts';
import type {
  ArenaMode,
  BingoCell,
  CalledBall,
  ClanEmblemId,
  LeaderboardEntry,
  MedievalClan,
} from './src/types/game.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

interface ServerPlayer {
  ws: WebSocket;
  clientId: string;
  name: string;
  avatarId: string;
  trophies: number;
  score: number;
  bingosClaimed: number;
}

interface GameRoom {
  code: string;
  arenaMode: ArenaMode;
  players: ServerPlayer[];
  deck: CalledBall[];
  mirrorCard: BingoCell[][] | null;
  ballIndex: number;
  timeLeftSec: number;
  status: 'waiting' | 'playing' | 'ended';
  ballTimer: NodeJS.Timeout | null;
  clockTimer: NodeJS.Timeout | null;
}

const leaderboardStore = new Map<string, LeaderboardEntry>([
  ['r1', { id: 'r1', name: 'CamilaRoyale', avatarId: 'crown', trophies: 2450, bestScore: 6840, wins: 84, country: 'ES' }],
  ['r2', { id: 'r2', name: 'YukiBingo', avatarId: 'star', trophies: 2190, bestScore: 6210, wins: 71, country: 'JP' }],
  ['r3', { id: 'r3', name: 'LucasBlitz', avatarId: 'bolt', trophies: 1940, bestScore: 5790, wins: 62, country: 'AR' }],
  ['r4', { id: 'r4', name: 'ValeriaPro', avatarId: 'gem', trophies: 1720, bestScore: 5340, wins: 53, country: 'MX' }],
  ['r5', { id: 'r5', name: 'Sofía "La Rayo"', avatarId: 'bolt', trophies: 1480, bestScore: 4920, wins: 41, country: 'CO' }],
  ['r6', { id: 'r6', name: 'Mateo75', avatarId: 'flame', trophies: 1260, bestScore: 4410, wins: 34, country: 'CL' }],
  ['r7', { id: 'r7', name: 'ElenaLucky', avatarId: 'crown', trophies: 1090, bestScore: 3980, wins: 27, country: 'PE' }],
  ['r8', { id: 'r8', name: 'DiegoBlitz', avatarId: 'rocket', trophies: 890, bestScore: 3450, wins: 19, country: 'US' }],
  ['r9', { id: 'r9', name: 'Noah75', avatarId: 'star', trophies: 680, bestScore: 2890, wins: 12, country: 'BR' }],
]);

const nowSeed = Date.now();
const clanStore = new Map<string, MedievalClan>([
  [
    'clan_dragon',
    {
      id: 'clan_dragon',
      name: 'Orden del Dragón Carmesí',
      tag: 'DRG',
      motto: 'Fuego en los orbes, victoria en la tabla.',
      emblemId: 'dragon',
      level: 4,
      treasuryGold: 7450,
      warPoints: 1640,
      warWins: 18,
      maxMembers: 25,
      members: [
        { id: 'r1', name: 'Reina Camila', avatarId: 'crown', role: 'Maestre', donatedGold: 2600, weeklyWarPoints: 620 },
        { id: 'r6', name: 'Sir Mateo', avatarId: 'flame', role: 'Capitán', donatedGold: 1450, weeklyWarPoints: 510 },
        { id: 'r9', name: 'Kaelen Filo', avatarId: 'rocket', role: 'Caballero', donatedGold: 980, weeklyWarPoints: 510 },
      ],
      activities: [
        { id: 'a1', text: 'Reina Camila triunfó en Torneo del Rey (+215 guerra)', timestamp: nowSeed - 18 * 60000 },
        { id: 'a2', text: 'Sir Mateo donó 300 oro al tesoro del bastión', timestamp: nowSeed - 45 * 60000 },
      ],
    },
  ],
  [
    'clan_lion',
    {
      id: 'clan_lion',
      name: 'Leones de Valoria',
      tag: 'VAL',
      motto: 'Ningún hechizo doblega nuestro estandarte.',
      emblemId: 'lion',
      level: 3,
      treasuryGold: 5200,
      warPoints: 1380,
      warWins: 14,
      maxMembers: 25,
      members: [
        { id: 'r4', name: 'Lady Valeria', avatarId: 'gem', role: 'Maestre', donatedGold: 1950, weeklyWarPoints: 540 },
        { id: 'r3', name: 'Lucas Acero', avatarId: 'bolt', role: 'Capitán', donatedGold: 1200, weeklyWarPoints: 460 },
        { id: 'r7', name: 'Elena Alba', avatarId: 'crown', role: 'Caballero', donatedGold: 850, weeklyWarPoints: 380 },
      ],
      activities: [
        { id: 'a3', text: 'Lady Valeria forjó racha de 3 victorias (+240 guerra)', timestamp: nowSeed - 24 * 60000 },
      ],
    },
  ],
  [
    'clan_iron',
    {
      id: 'clan_iron',
      name: 'Guardia de Hierro',
      tag: 'HIE',
      motto: 'Égida firme, mente fría en cada asedio.',
      emblemId: 'iron',
      level: 3,
      treasuryGold: 4600,
      warPoints: 1120,
      warWins: 11,
      maxMembers: 25,
      members: [
        { id: 'm_freya', name: 'Freya Escudo', avatarId: 'gem', role: 'Maestre', donatedGold: 1800, weeklyWarPoints: 490 },
        { id: 'm_tor', name: 'Torek Martillo', avatarId: 'bolt', role: 'Capitán', donatedGold: 1100, weeklyWarPoints: 630 },
      ],
      activities: [
        { id: 'a4', text: 'Freya Escudo donó 250 oro para la forja', timestamp: nowSeed - 65 * 60000 },
      ],
    },
  ],
  [
    'clan_raven',
    {
      id: 'clan_raven',
      name: 'Cuervos de Obsidiana',
      tag: 'OBS',
      motto: 'Golpeamos antes de que caiga el tercer orbe.',
      emblemId: 'raven',
      level: 2,
      treasuryGold: 3150,
      warPoints: 890,
      warWins: 9,
      maxMembers: 25,
      members: [
        { id: 'm_morg', name: 'Morgath Arcano', avatarId: 'star', role: 'Maestre', donatedGold: 1400, weeklyWarPoints: 520 },
        { id: 'r2', name: 'Yuki Rúnica', avatarId: 'star', role: 'Capitán', donatedGold: 950, weeklyWarPoints: 370 },
      ],
      activities: [
        { id: 'a5', text: 'Morgath Arcano purificó 3 orbes malditos (+195 guerra)', timestamp: nowSeed - 90 * 60000 },
      ],
    },
  ],
  [
    'clan_griffin',
    {
      id: 'clan_griffin',
      name: 'Forja del Grifo',
      tag: 'GRF',
      motto: 'Acero templado y gloria compartida.',
      emblemId: 'griffin',
      level: 2,
      treasuryGold: 2400,
      warPoints: 640,
      warWins: 6,
      maxMembers: 25,
      members: [
        { id: 'r5', name: 'Sofía Centella', avatarId: 'bolt', role: 'Maestre', donatedGold: 1100, weeklyWarPoints: 390 },
        { id: 'r8', name: 'Diego Lanza', avatarId: 'rocket', role: 'Caballero', donatedGold: 620, weeklyWarPoints: 250 },
      ],
      activities: [
        { id: 'a6', text: 'Sofía Centella venció en Asedio Relámpago (+180 guerra)', timestamp: nowSeed - 120 * 60000 },
      ],
    },
  ],
  [
    'clan_crown',
    {
      id: 'clan_crown',
      name: 'Centinelas del Alba',
      tag: 'ALB',
      motto: 'Honor en el campo, lealtad al reino.',
      emblemId: 'crown',
      level: 1,
      treasuryGold: 1350,
      warPoints: 410,
      warWins: 4,
      maxMembers: 25,
      members: [
        { id: 'm_sol', name: 'Aurelio Sol', avatarId: 'crown', role: 'Maestre', donatedGold: 850, weeklyWarPoints: 410 },
      ],
      activities: [
        { id: 'a7', text: 'Aurelio Sol fundó la guardia semanal', timestamp: nowSeed - 180 * 60000 },
      ],
    },
  ],
]);
const playerClanMap = new Map<string, string>();

function getWeeklyWarSchedule() {
  const now = new Date();
  const day = now.getUTCDay(); // 0 = Sun
  const daysUntilSunday = day === 0 ? 7 : 7 - day;
  const end = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + daysUntilSunday,
      23,
      59,
      59
    )
  );
  const startOfYear = Date.UTC(now.getUTCFullYear(), 0, 1);
  const weekNum = Math.max(1, Math.ceil(((now.getTime() - startOfYear) / 86400000 + 1) / 7));
  return {
    weekLabel: `Semana ${weekNum} · Guerra de la Corona`,
    endsAtMs: end.getTime(),
  };
}

function listSortedClans(): MedievalClan[] {
  return Array.from(clanStore.values()).sort(
    (a, b) => b.warPoints - a.warPoints || b.treasuryGold - a.treasuryGold
  );
}

function removePlayerFromCurrentClan(clientId: string) {
  const prevClanId = playerClanMap.get(clientId);
  if (!prevClanId) return;
  const prevClan = clanStore.get(prevClanId);
  if (prevClan) {
    prevClan.members = prevClan.members.filter((m) => m.id !== clientId);
  }
  playerClanMap.delete(clientId);
}

const rooms = new Map<string, GameRoom>();
const socketToRoom = new Map<WebSocket, string>();
const quickQueues = new Map<ArenaMode, ServerPlayer>();

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? makeRoomCode() : code;
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function cleanupRoom(room: GameRoom) {
  if (room.ballTimer) clearInterval(room.ballTimer);
  if (room.clockTimer) clearInterval(room.clockTimer);
  room.ballTimer = null;
  room.clockTimer = null;
  rooms.delete(room.code);
}

function startRoomMatch(room: GameRoom) {
  const arena = ARENA_MODES[room.arenaMode];
  room.status = 'playing';
  room.deck = generateBallDeck();
  room.mirrorCard = room.arenaMode === 'mirror' ? generateBingoCard() : null;
  room.ballIndex = 0;
  room.timeLeftSec = arena.durationSec;

  const firstBall: CalledBall = { ...room.deck[0], calledAt: Date.now() };
  room.ballIndex = 1;

  room.players.forEach((p, idx) => {
    const opp = room.players[idx === 0 ? 1 : 0];
    sendJson(p.ws, {
      type: 'match_start',
      roomCode: room.code,
      arenaMode: room.arenaMode,
      durationSec: arena.durationSec,
      ballIntervalMs: arena.ballIntervalMs,
      mirrorCard: room.mirrorCard,
      firstBall,
      opponent: {
        clientId: opp.clientId,
        name: opp.name,
        avatarId: opp.avatarId,
        trophies: opp.trophies,
      },
    });
  });

  room.ballTimer = setInterval(() => {
    if (room.status !== 'playing') return;
    if (room.ballIndex >= room.deck.length) return;
    const ball: CalledBall = {
      ...room.deck[room.ballIndex],
      calledAt: Date.now(),
    };
    room.ballIndex += 1;
    room.players.forEach((p) => sendJson(p.ws, { type: 'ball_drop', ball }));
  }, arena.ballIntervalMs);

  room.clockTimer = setInterval(() => {
    if (room.status !== 'playing') return;
    room.timeLeftSec -= 1;
    room.players.forEach((p) =>
      sendJson(p.ws, { type: 'time_sync', timeLeftSec: Math.max(0, room.timeLeftSec) })
    );
    if (room.timeLeftSec <= 0) {
      room.status = 'ended';
      room.players.forEach((p) =>
        sendJson(p.ws, { type: 'match_ended', reason: 'timeout' })
      );
      cleanupRoom(room);
    }
  }, 1000);
}

async function bootstrap() {
  const app = express();
  app.use(express.json());

  app.get('/api/leaderboard', (_req, res) => {
    const entries = Array.from(leaderboardStore.values());
    res.json({ entries });
  });

  app.post('/api/leaderboard', (req, res) => {
    const { id, name, avatarId, trophies, bestScore, wins } = req.body || {};
    if (typeof id !== 'string' || id.length < 2 || id.length > 64) {
      res.status(400).json({ error: 'Invalid player id' });
      return;
    }
    const cleanName = String(name || 'Jugador').slice(0, 20);
    const existing = leaderboardStore.get(id);
    const entry: LeaderboardEntry = {
      id,
      name: cleanName,
      avatarId: typeof avatarId === 'string' ? avatarId : 'bolt',
      trophies: Math.max(0, Number(trophies) || 0),
      bestScore: Math.max(existing?.bestScore || 0, Number(bestScore) || 0),
      wins: Math.max(existing?.wins || 0, Number(wins) || 0),
      country: 'LIVE',
    };
    leaderboardStore.set(id, entry);
    res.json({ ok: true, entry });
  });

  // ---- Medieval Clans & Weekly Clan Wars API ----
  app.get('/api/clans', (req, res) => {
    const clientId = typeof req.query.clientId === 'string' ? req.query.clientId : '';
    const schedule = getWeeklyWarSchedule();
    const playerClanId = clientId ? playerClanMap.get(clientId) || null : null;
    res.json({
      ...schedule,
      playerClanId,
      clans: listSortedClans(),
    });
  });

  app.post('/api/clans/join', (req, res) => {
    const { clientId, playerName, avatarId, clanId } = req.body || {};
    if (typeof clientId !== 'string' || !clientId || typeof clanId !== 'string') {
      res.status(400).json({ error: 'Datos inválidos' });
      return;
    }
    const targetClan = clanStore.get(clanId);
    if (!targetClan) {
      res.status(404).json({ error: 'Hermandad no encontrada' });
      return;
    }
    if (targetClan.members.length >= targetClan.maxMembers) {
      res.status(400).json({ error: 'Esta Hermandad está completa' });
      return;
    }

    removePlayerFromCurrentClan(clientId);
    const cleanName = String(playerName || 'Caballero').slice(0, 20);
    targetClan.members.push({
      id: clientId,
      name: cleanName,
      avatarId: typeof avatarId === 'string' ? avatarId : 'bolt',
      role: 'Caballero',
      donatedGold: 0,
      weeklyWarPoints: 0,
    });
    targetClan.activities.unshift({
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: `${cleanName} juró lealtad a la Hermandad`,
      timestamp: Date.now(),
    });
    targetClan.activities = targetClan.activities.slice(0, 10);
    playerClanMap.set(clientId, clanId);

    const schedule = getWeeklyWarSchedule();
    res.json({
      ok: true,
      ...schedule,
      playerClanId: clanId,
      clans: listSortedClans(),
    });
  });

  app.post('/api/clans/leave', (req, res) => {
    const { clientId, playerName } = req.body || {};
    if (typeof clientId !== 'string' || !clientId) {
      res.status(400).json({ error: 'ID inválido' });
      return;
    }
    const clanId = playerClanMap.get(clientId);
    if (clanId) {
      const clan = clanStore.get(clanId);
      if (clan) {
        const cleanName = String(playerName || 'Un caballero').slice(0, 20);
        clan.activities.unshift({
          id: `act_${Date.now()}`,
          text: `${cleanName} partió hacia otros reinos`,
          timestamp: Date.now(),
        });
        clan.activities = clan.activities.slice(0, 10);
      }
    }
    removePlayerFromCurrentClan(clientId);
    const schedule = getWeeklyWarSchedule();
    res.json({
      ok: true,
      ...schedule,
      playerClanId: null,
      clans: listSortedClans(),
    });
  });

  app.post('/api/clans/create', (req, res) => {
    const { clientId, playerName, avatarId, name, tag, motto, emblemId } = req.body || {};
    if (typeof clientId !== 'string' || !clientId) {
      res.status(400).json({ error: 'Jugador inválido' });
      return;
    }
    const cleanName = String(name || '').trim().slice(0, 28);
    const cleanTag = String(tag || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    const cleanMotto = String(motto || 'Por el honor del estandarte.').trim().slice(0, 64);
    if (cleanName.length < 3 || cleanTag.length < 2) {
      res.status(400).json({ error: 'Nombre (mín. 3 letras) y Tag (2-4) requeridos' });
      return;
    }

    const validEmblems: ClanEmblemId[] = ['dragon', 'lion', 'iron', 'raven', 'griffin', 'crown'];
    const cleanEmblem: ClanEmblemId = validEmblems.includes(emblemId) ? emblemId : 'lion';
    const founderName = String(playerName || 'Maestre').slice(0, 20);
    const newId = `clan_${Date.now().toString(36)}`;

    removePlayerFromCurrentClan(clientId);

    const created: MedievalClan = {
      id: newId,
      name: cleanName,
      tag: cleanTag,
      motto: cleanMotto || 'Por el honor del estandarte.',
      emblemId: cleanEmblem,
      level: 1,
      treasuryGold: 250,
      warPoints: 100,
      warWins: 0,
      maxMembers: 25,
      members: [
        {
          id: clientId,
          name: founderName,
          avatarId: typeof avatarId === 'string' ? avatarId : 'crown',
          role: 'Maestre',
          donatedGold: 250,
          weeklyWarPoints: 100,
        },
      ],
      activities: [
        {
          id: `act_${Date.now()}`,
          text: `${founderName} fundó [${cleanTag}] ${cleanName} (+100 guerra)`,
          timestamp: Date.now(),
        },
      ],
    };

    clanStore.set(newId, created);
    playerClanMap.set(clientId, newId);

    const schedule = getWeeklyWarSchedule();
    res.json({
      ok: true,
      ...schedule,
      playerClanId: newId,
      clans: listSortedClans(),
    });
  });

  app.post('/api/clans/donate', (req, res) => {
    const { clientId, playerName, avatarId, clanId, amount } = req.body || {};
    const gold = Math.floor(Number(amount) || 0);
    if (typeof clientId !== 'string' || typeof clanId !== 'string' || gold < 10 || gold > 5000) {
      res.status(400).json({ error: 'Cantidad de oro inválida' });
      return;
    }
    const clan = clanStore.get(clanId);
    if (!clan) {
      res.status(404).json({ error: 'Hermandad no encontrada' });
      return;
    }

    const cleanName = String(playerName || 'Caballero').slice(0, 20);
    let member = clan.members.find((m) => m.id === clientId);
    if (!member) {
      member = {
        id: clientId,
        name: cleanName,
        avatarId: typeof avatarId === 'string' ? avatarId : 'bolt',
        role: 'Caballero',
        donatedGold: 0,
        weeklyWarPoints: 0,
      };
      clan.members.push(member);
      playerClanMap.set(clientId, clanId);
    }

    const warPointsEarned = Math.round(gold * 1.5);
    clan.treasuryGold += gold;
    clan.warPoints += warPointsEarned;
    clan.level = 1 + Math.floor(clan.treasuryGold / 2000);
    member.name = cleanName;
    member.donatedGold += gold;
    member.weeklyWarPoints += warPointsEarned;

    clan.activities.unshift({
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: `${cleanName} donó ${gold} oro (+${warPointsEarned} guerra)`,
      timestamp: Date.now(),
    });
    clan.activities = clan.activities.slice(0, 10);

    const schedule = getWeeklyWarSchedule();
    res.json({
      ok: true,
      warPointsEarned,
      ...schedule,
      playerClanId: clanId,
      clans: listSortedClans(),
    });
  });

  app.post('/api/clans/war-score', (req, res) => {
    const { clientId, playerName, avatarId, clanId, points, won } = req.body || {};
    const warPts = Math.max(0, Math.min(2000, Math.floor(Number(points) || 0)));
    if (typeof clientId !== 'string' || typeof clanId !== 'string' || warPts <= 0) {
      res.status(400).json({ error: 'Datos de guerra inválidos' });
      return;
    }
    const clan = clanStore.get(clanId);
    if (!clan) {
      res.status(404).json({ error: 'Hermandad no encontrada' });
      return;
    }

    const cleanName = String(playerName || 'Caballero').slice(0, 20);
    let member = clan.members.find((m) => m.id === clientId);
    if (!member) {
      member = {
        id: clientId,
        name: cleanName,
        avatarId: typeof avatarId === 'string' ? avatarId : 'bolt',
        role: 'Caballero',
        donatedGold: 0,
        weeklyWarPoints: 0,
      };
      clan.members.push(member);
      playerClanMap.set(clientId, clanId);
    }

    clan.warPoints += warPts;
    if (won) clan.warWins += 1;
    member.name = cleanName;
    member.weeklyWarPoints += warPts;

    clan.activities.unshift({
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: `${cleanName} ${won ? 'ganó una batalla' : 'combatió en la arena'} (+${warPts} guerra)`,
      timestamp: Date.now(),
    });
    clan.activities = clan.activities.slice(0, 10);

    const schedule = getWeeklyWarSchedule();
    res.json({
      ok: true,
      ...schedule,
      playerClanId: clanId,
      clans: listSortedClans(),
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      const type = msg.type;

      if (type === 'create_room') {
        const arenaMode = (['classic', 'mirror', 'turbo'].includes(String(msg.arenaMode))
          ? msg.arenaMode
          : 'classic') as ArenaMode;
        const code = makeRoomCode();
        const player: ServerPlayer = {
          ws,
          clientId: String(msg.clientId || ''),
          name: String(msg.name || 'Jugador 1').slice(0, 18),
          avatarId: String(msg.avatarId || 'bolt'),
          trophies: Number(msg.trophies) || 1000,
          score: 0,
          bingosClaimed: 0,
        };
        const room: GameRoom = {
          code,
          arenaMode,
          players: [player],
          deck: [],
          mirrorCard: null,
          ballIndex: 0,
          timeLeftSec: ARENA_MODES[arenaMode].durationSec,
          status: 'waiting',
          ballTimer: null,
          clockTimer: null,
        };
        rooms.set(code, room);
        socketToRoom.set(ws, code);
        sendJson(ws, { type: 'room_created', roomCode: code, arenaMode });
        return;
      }

      if (type === 'join_room') {
        const code = String(msg.roomCode || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room || room.status !== 'waiting' || room.players.length >= 2) {
          sendJson(ws, {
            type: 'room_error',
            message: 'Sala no encontrada o ya está completa.',
          });
          return;
        }
        const player2: ServerPlayer = {
          ws,
          clientId: String(msg.clientId || ''),
          name: String(msg.name || 'Jugador 2').slice(0, 18),
          avatarId: String(msg.avatarId || 'star'),
          trophies: Number(msg.trophies) || 1000,
          score: 0,
          bingosClaimed: 0,
        };
        room.players.push(player2);
        socketToRoom.set(ws, code);
        startRoomMatch(room);
        return;
      }

      if (type === 'quick_pvp') {
        const arenaMode = (['classic', 'mirror', 'turbo'].includes(String(msg.arenaMode))
          ? msg.arenaMode
          : 'classic') as ArenaMode;
        const player: ServerPlayer = {
          ws,
          clientId: String(msg.clientId || ''),
          name: String(msg.name || 'Jugador').slice(0, 18),
          avatarId: String(msg.avatarId || 'bolt'),
          trophies: Number(msg.trophies) || 1000,
          score: 0,
          bingosClaimed: 0,
        };

        const waiting = quickQueues.get(arenaMode);
        if (
          waiting &&
          waiting.ws.readyState === WebSocket.OPEN &&
          waiting.clientId !== player.clientId
        ) {
          quickQueues.delete(arenaMode);
          const code = makeRoomCode();
          const room: GameRoom = {
            code,
            arenaMode,
            players: [waiting, player],
            deck: [],
            mirrorCard: null,
            ballIndex: 0,
            timeLeftSec: ARENA_MODES[arenaMode].durationSec,
            status: 'waiting',
            ballTimer: null,
            clockTimer: null,
          };
          rooms.set(code, room);
          socketToRoom.set(waiting.ws, code);
          socketToRoom.set(player.ws, code);
          startRoomMatch(room);
        } else {
          quickQueues.set(arenaMode, player);
          sendJson(ws, { type: 'queue_waiting', arenaMode });
        }
        return;
      }

      if (type === 'leave_queue') {
        for (const [mode, queued] of quickQueues.entries()) {
          if (queued.ws === ws) quickQueues.delete(mode);
        }
        const roomCode = socketToRoom.get(ws);
        if (roomCode) {
          const room = rooms.get(roomCode);
          if (room) {
            room.players.forEach((p) => {
              if (p.ws !== ws) sendJson(p.ws, { type: 'opponent_left' });
            });
            cleanupRoom(room);
          }
          socketToRoom.delete(ws);
        }
        return;
      }

      // Active Match Relays
      const roomCode = socketToRoom.get(ws);
      if (!roomCode) return;
      const room = rooms.get(roomCode);
      if (!room || room.status !== 'playing') return;

      const opp = room.players.find((p) => p.ws !== ws);
      if (!opp) return;

      if (type === 'player_progress') {
        sendJson(opp.ws, {
          type: 'opponent_progress',
          score: Number(msg.score) || 0,
          bingosClaimed: Number(msg.bingosClaimed) || 0,
          markedGrid: msg.markedGrid,
          nearBingo: Boolean(msg.nearBingo),
          lastActionText: String(msg.lastActionText || ''),
        });
      } else if (type === 'send_attack') {
        sendJson(opp.ws, {
          type: 'incoming_attack',
          attackType: msg.attackType === 'ink' ? 'ink' : 'freeze',
        });
      } else if (type === 'shield_block') {
        sendJson(opp.ws, {
          type: 'opponent_shielded',
          attackType: msg.attackType,
        });
      } else if (type === 'emote') {
        sendJson(opp.ws, {
          type: 'opponent_emote',
          text: String(msg.text || '').slice(0, 48),
        });
      } else if (type === 'claim_blackout') {
        room.status = 'ended';
        room.players.forEach((p) =>
          sendJson(p.ws, {
            type: 'match_ended',
            reason: 'blackout',
            winnerClientId: String(msg.clientId || ''),
          })
        );
        cleanupRoom(room);
      }
    });

    ws.on('close', () => {
      for (const [mode, queued] of quickQueues.entries()) {
        if (queued.ws === ws) quickQueues.delete(mode);
      }
      const roomCode = socketToRoom.get(ws);
      if (roomCode) {
        const room = rooms.get(roomCode);
        if (room) {
          room.players.forEach((p) => {
            if (p.ws !== ws) sendJson(p.ws, { type: 'opponent_left' });
          });
          cleanupRoom(room);
        }
        socketToRoom.delete(ws);
      }
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Bingo Blitz 75 server running on http://0.0.0.0:${PORT}`);
  });
}

bootstrap();
