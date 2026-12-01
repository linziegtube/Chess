const express = require('express');
const http = require('http');
const path = require('path');
const { WebSocketServer } = require('ws');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

app.use(express.static(path.join(__dirname, 'public')));

// Health check endpoint for Render
app.get('/healthz', (_req, res) => res.status(200).send('ok'));

// Room registry: roomCode -> Set<WebSocket>
const rooms = new Map();

function joinRoom(ws, code) {
  leaveRoom(ws);
  const clean = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  if (!clean) return;
  if (!rooms.has(clean)) rooms.set(clean, new Set());
  rooms.get(clean).add(ws);
  ws.roomCode = clean;

  // Notify room of current peer count
  const count = rooms.get(clean).size;
  const notice = JSON.stringify({ kind: 'room_peers', count });
  for (const client of rooms.get(clean)) {
    if (client.readyState === 1) client.send(notice);
  }
}

function leaveRoom(ws) {
  const code = ws.roomCode;
  if (!code || !rooms.has(code)) return;
  const set = rooms.get(code);
  set.delete(ws);
  if (set.size === 0) {
    rooms.delete(code);
  } else {
    const notice = JSON.stringify({ kind: 'room_peers', count: set.size });
    for (const client of set) {
      if (client.readyState === 1) client.send(notice);
    }
  }
  ws.roomCode = null;
}

wss.on('connection', (ws, req) => {
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const room = url.searchParams.get('room');
    if (room) joinRoom(ws, room);
  } catch (_e) {}

  ws.on('message', (raw) => {
    const str = raw.toString();
    try {
      const msg = JSON.parse(str);
      if (msg.kind === 'ws_join' && msg.room) {
        joinRoom(ws, msg.room);
        return;
      }
    } catch (_e) {}

    const code = ws.roomCode;
    if (!code || !rooms.has(code)) return;
    for (const client of rooms.get(code)) {
      if (client !== ws && client.readyState === 1) {
        client.send(str);
      }
    }
  });

  ws.on('close', () => leaveRoom(ws));
  ws.on('error', () => leaveRoom(ws));
});

// Keep WebSocket connections alive on Render
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 25000);

wss.on('close', () => clearInterval(heartbeat));

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`ChessManual server running on port ${PORT}`);
});
