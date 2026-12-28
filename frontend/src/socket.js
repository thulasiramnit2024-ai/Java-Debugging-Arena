import { io } from 'socket.io-client';

let socket;

export function getArenaSocket() {
  if (!socket) {
    socket = io({ auth: { token: localStorage.getItem('jda_token') } });
  }
  return socket;
}

export function closeArenaSocket() {
  socket?.disconnect();
  socket = undefined;
}
