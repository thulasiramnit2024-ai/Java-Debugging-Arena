import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import http from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import Presence from './models/Presence.js';

import authRoutes from './routes/auth.js';
import roomRoutes from './routes/rooms.js';
import questionRoutes from './routes/questions.js';
import submissionRoutes from './routes/submissions.js';
import scoreRoutes from './routes/scores.js';
import userRoutes from './routes/users.js';
import executionRoutes from './routes/execution.js';

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true } });
globalThis.arenaIo = io;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', mongo: mongoose.connection.readyState === 1 }));
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/scores', scoreRoutes);
app.use('/api/users', userRoutes);
app.use('/api/execute', executionRoutes);

app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status || 500).json({ message: error.message || 'Internal server error' });
});

io.on('connection', socket => {
  let identity = null;
  try {
    identity = jwt.verify(socket.handshake.auth?.token || '', process.env.JWT_SECRET);
  } catch {
    socket.disconnect(true);
    return;
  }
  socket.data.identity = identity;
  if (identity.role === 'admin') socket.join('admins');
  socket.on('presence:update', payload => {
    const activity = {
      participant: identity.id,
      name: identity.name,
      participantId: payload.participantId || '',
      online: true,
      page: payload.page || '/dashboard',
      room: payload.room || '',
      roomName: payload.roomName || '',
      question: payload.question || '',
      action: payload.action || 'Browsing',
      lastSeen: new Date()
    };
    Presence.findOneAndUpdate({ participant: identity.id }, activity, { upsert: true, new: true }).then(record => {
      io.to('admins').emit('presence:update', record);
    }).catch(error => console.error('Presence update failed:', error.message));
  });
  socket.on('room:join', roomId => socket.join(`room:${roomId}`));
  socket.on('room:leave', roomId => socket.leave(`room:${roomId}`));
  socket.on('disconnect', () => {
    if (identity.role === 'admin') return;
    Presence.findOneAndUpdate({ participant: identity.id }, { online: false, lastSeen: new Date() }).then(record => {
      if (record) io.to('admins').emit('presence:update', record);
    }).catch(() => {});
  });
});

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/java-debugging-arena';
try {
  await mongoose.connect(mongoUri);
  console.log('MongoDB connected');
} catch (error) {
  console.error('MongoDB unavailable:', error.message);
}

const port = Number(process.env.PORT || 5000);
server.listen(port, () => console.log(`Java Debugging Arena API listening on ${port}`));

export { app, io };
