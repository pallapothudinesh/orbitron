import http from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import type { C2SMessage } from '../src/types/multiplayer.ts';
import { ProfileStore } from './ProfileStore.ts';
import { RoomManager } from './RoomManager.ts';

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '0.0.0.0';

interface AliveWebSocket extends WebSocket {
  isAlive?: boolean;
}

const profileStore = new ProfileStore();
const roomManager = new RoomManager(profileStore);
const startedAt = Date.now();

function sendJson(
  res: http.ServerResponse,
  statusCode: number,
  body: unknown
): void {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(payload);
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  if (req.method === 'GET' && (pathname === '/api/health' || pathname === '/health')) {
    const stats = roomManager.getStats();
    sendJson(res, 200, {
      status: 'ok',
      service: 'rocketverse-multiplayer',
      port: PORT,
      uptimeSec: Math.round((Date.now() - startedAt) / 1000),
      roomsCount: stats.roomsCount,
      onlinePlayersCount: stats.onlinePlayersCount,
      timestamp: Date.now(),
    });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/rooms') {
    sendJson(res, 200, { rooms: roomManager.getPublicRooms() });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/players') {
    sendJson(res, 200, { players: roomManager.getOnlinePlayers() });
    return;
  }

  sendJson(res, 404, { error: 'Not Found' });
});

const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  if (pathname !== '/ws' && pathname !== '/') {
    socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
    socket.destroy();
    return;
  }

  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit('connection', ws, req);
  });
});

wss.on('connection', (ws: AliveWebSocket) => {
  ws.isAlive = true;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    ws.isAlive = true;
    let parsed: C2SMessage;
    try {
      const text = typeof raw === 'string' ? raw : raw.toString('utf8');
      parsed = JSON.parse(text) as C2SMessage;
    } catch {
      try {
        ws.send(
          JSON.stringify({
            type: 'error',
            code: 'BAD_REQUEST',
            message: 'Invalid JSON payload',
          })
        );
      } catch {
        // ignore
      }
      return;
    }

    if (!parsed || typeof parsed !== 'object' || typeof parsed.type !== 'string') {
      try {
        ws.send(
          JSON.stringify({
            type: 'error',
            code: 'BAD_REQUEST',
            message: 'Missing message type',
          })
        );
      } catch {
        // ignore
      }
      return;
    }

    roomManager.handleMessage(ws, parsed);
  });

  ws.on('close', () => {
    roomManager.handleDisconnect(ws);
  });

  ws.on('error', () => {
    roomManager.handleDisconnect(ws);
  });
});

const heartbeatInterval = setInterval(() => {
  for (const client of wss.clients) {
    const aliveClient = client as AliveWebSocket;
    if (aliveClient.isAlive === false) {
      roomManager.handleDisconnect(aliveClient);
      aliveClient.terminate();
      continue;
    }
    aliveClient.isAlive = false;
    try {
      aliveClient.ping();
    } catch {
      // ignore
    }
  }
}, 25_000);

function shutdown(signal: string): void {
  console.log(`[server] Received ${signal}, shutting down...`);
  clearInterval(heartbeatInterval);
  roomManager.shutdown();
  profileStore.flushSync();
  wss.close(() => {
    server.close(() => {
      process.exit(0);
    });
  });
  setTimeout(() => process.exit(0), 2000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

server.listen(PORT, HOST, () => {
  console.log(`[server] Rocketverse multiplayer server listening on http://${HOST}:${PORT} (WS: /ws, /)`);
});
