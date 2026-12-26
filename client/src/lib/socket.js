import { io } from 'socket.io-client';

const URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

export const socket = io(URL, { autoConnect: false });

// The game server sleeps when idle, so start waking it as soon as the page opens.
export function wakeServer() {
  fetch(`${URL}/health`, { mode: 'no-cors' }).catch(() => {});
}
