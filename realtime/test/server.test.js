const jwt = require('jsonwebtoken');
const { io: connect } = require('socket.io-client');
const { createRealtimeServer } = require('../server');

const jwtKey = 'test-icin-en-az-32-karakterlik-anahtar!!';
const secret = 'test-servis-sirri-123';

let server;
let url;
let sockets = [];

beforeEach((done) => {
  server = createRealtimeServer({ jwtKey, secret });
  server.httpServer.listen(0, () => {
    url = `http://localhost:${server.httpServer.address().port}`;
    done();
  });
});

afterEach((done) => {
  sockets.forEach((s) => s.close());
  sockets = [];
  server.io.close(done);
});

const tokenFor = (id, role, key = jwtKey) =>
  jwt.sign({ sub: String(id), role }, key, { issuer: 'konferans-api', audience: 'konferans-web' });

function client(token) {
  const socket = connect(url, { auth: { token }, reconnection: false, transports: ['websocket'] });
  sockets.push(socket);
  return socket;
}

const connected = (socket) =>
  new Promise((resolve, reject) => {
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', reject);
  });

const post = (body, key = secret) =>
  fetch(`${url}/events`, {
    method: 'POST',
    headers: { 'X-Realtime-Secret': key },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const event = { type: 'paper:submitted', paperId: 7, title: 'Deneme', status: 'Gönderildi', userIds: [1] };

test('tokensız bağlantı reddedilir', async () => {
  await expect(connected(client(undefined))).rejects.toThrow('yetkisiz');
});

test('başka anahtarla imzalanmış token reddedilir', async () => {
  const forged = tokenFor(1, 'yonetici', 'baska-bir-anahtar-en-az-32-karakter!!!');
  await expect(connected(client(forged))).rejects.toThrow('yetkisiz');
});

test('yanlış servis sırrıyla olay gönderilemez (401)', async () => {
  expect((await post(event, 'yanlis')).status).toBe(401);
});

test('bozuk veya eksik olay 400 döner', async () => {
  expect((await post('{bozuk')).status).toBe(400);
  expect((await post({ ...event, type: 'bilinmeyen' })).status).toBe(400);
  expect((await post({ ...event, userIds: ['1'] })).status).toBe(400);
});

test('yeni bildiri olayı sahibine ve yöneticiye ulaşır, başka yazara ulaşmaz', async () => {
  const owner = await connected(client(tokenFor(1, 'yazar')));
  const admin = await connected(client(tokenFor(9, 'yonetici')));
  const other = await connected(client(tokenFor(2, 'yazar')));
  const leaked = jest.fn();
  other.on('paper:submitted', leaked);

  const received = [owner, admin].map((s) => new Promise((r) => s.once('paper:submitted', r)));
  expect((await post(event)).status).toBe(204);

  const expected = { paperId: 7, title: 'Deneme', status: 'Gönderildi' };
  expect(await Promise.all(received)).toEqual([expected, expected]);
  await new Promise((r) => setTimeout(r, 100));
  expect(leaked).not.toHaveBeenCalled();
});

test('durum değişikliği atanmış hakeme anlık iletilir', async () => {
  const reviewer = await connected(client(tokenFor(5, 'hakem')));
  const received = new Promise((r) => reviewer.once('paper:status_changed', r));

  await post({ ...event, type: 'paper:status_changed', status: 'İncelemede', userIds: [1, 5] });

  expect((await received).status).toBe('İncelemede');
});

test('zayıf yapılandırma ile servis başlamaz', () => {
  expect(() => createRealtimeServer({ jwtKey: 'kisa', secret })).toThrow();
  expect(() => createRealtimeServer({ jwtKey, secret: '' })).toThrow();
});
