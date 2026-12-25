// Socket.io bildirim servisi.
// ASP.NET Core API olayları POST /events ile bildirir; bu servis ilgili kullanıcılara anlık iletir.
const http = require('node:http');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const EVENTS = ['paper:submitted', 'paper:status_changed', 'paper:reviewed'];
const ADMIN_ROOM = 'role:yonetici';
const MAX_BODY = 8 * 1024;

function sameSecret(given, expected) {
  const a = Buffer.from(String(given ?? ''));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function isValidEvent(e) {
  return (
    e !== null &&
    typeof e === 'object' &&
    EVENTS.includes(e.type) &&
    Number.isInteger(e.paperId) &&
    typeof e.title === 'string' &&
    typeof e.status === 'string' &&
    Array.isArray(e.userIds) &&
    e.userIds.every(Number.isInteger)
  );
}

function createRealtimeServer({ jwtKey, secret, issuer = 'konferans-api', audience = 'konferans-web' }) {
  if (!jwtKey || jwtKey.length < 32) throw new Error('JWT_KEY en az 32 karakter olmalı.');
  if (!secret || secret.length < 16) throw new Error('REALTIME_SECRET en az 16 karakter olmalı.');

  const httpServer = http.createServer(handleRequest);
  const io = new Server(httpServer);

  // Bağlantı yalnızca API'nin imzaladığı geçerli JWT ile kabul edilir
  io.use((socket, next) => {
    try {
      const claims = jwt.verify(socket.handshake.auth?.token, jwtKey, {
        algorithms: ['HS256'],
        issuer,
        audience,
      });
      socket.data.userId = Number(claims.sub);
      socket.data.role = claims.role;
      next();
    } catch {
      next(new Error('yetkisiz'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.data.userId}`);
    socket.join(`role:${socket.data.role}`);
  });

  function handleRequest(req, res) {
    const reply = (code) => res.writeHead(code).end();

    if (req.method !== 'POST' || req.url !== '/events') return reply(404);
    if (!sameSecret(req.headers['x-realtime-secret'], secret)) return reply(401);

    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > MAX_BODY) req.destroy();
    });
    req.on('end', () => {
      let event;
      try {
        event = JSON.parse(body);
      } catch {
        return reply(400);
      }
      if (!isValidEvent(event)) return reply(400);

      const { type, paperId, title, status, userIds } = event;
      const rooms = [ADMIN_ROOM, ...userIds.map((id) => `user:${id}`)];
      io.to(rooms).emit(type, { paperId, title, status });
      return reply(204);
    });
  }

  return { httpServer, io };
}

module.exports = { createRealtimeServer };
