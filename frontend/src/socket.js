import { io } from 'socket.io-client';
import { SOCKET_URL } from './config';

let socket;

export function getArenaSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, { auth: { token: localStorage.getItem('jda_token') } });
  }
  return socket;
}

export function closeArenaSocket() {
  socket?.disconnect();
  socket = undefined;
}
