const { createRealtimeServer } = require('./server');

const port = Number(process.env.REALTIME_PORT ?? 3001);
const { httpServer } = createRealtimeServer({
  jwtKey: process.env.JWT_KEY,
  secret: process.env.REALTIME_SECRET,
});

httpServer.listen(port, () => console.log(`Bildirim servisi http://localhost:${port}`));
