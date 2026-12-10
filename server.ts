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
import type { ArenaMode, BingoCell, CalledBall, LeaderboardEntry } from './src/types/game.ts';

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
