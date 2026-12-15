import { io, type Socket } from "socket.io-client";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");
const SOCKET_ORIGIN = (process.env.NEXT_PUBLIC_SOCKET_URL || API_BASE.replace(/\/api\/v1$/, "")).replace(/\/$/, "");
const SOCKET_ENABLED = (process.env.NEXT_PUBLIC_SOCKET_ENABLED ?? "true").toLowerCase() !== "false";

let socket: Socket | null = null;
let warnedSocketDisabled = false;

function canUseSocket() {
  if (!SOCKET_ENABLED) return false;
  // Vercel serverless deployments do not support persistent Socket.IO connections.
  try {
    const host = new URL(SOCKET_ORIGIN).hostname;
    if (/\.vercel\.app$/i.test(host)) return false;
  } catch {
    // If URL parsing fails, fall back to allowing the configured origin.
  }
  return true;
}

export function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_ORIGIN, {
      withCredentials: true,
      transports: ["polling", "websocket"],
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 10000,
    });
  }
  return socket;
}

export function connectSocket(): Socket | null {
  if (!canUseSocket()) {
    if (!warnedSocketDisabled && process.env.NODE_ENV !== "production") {
      warnedSocketDisabled = true;
      console.info("[socket] realtime disabled for this API origin:", SOCKET_ORIGIN);
    }
    return null;
  }
  const s = getSocket();
  if (!s.connected) s.connect();
  return s;
}

export function disconnectSocket() {
  if (socket?.connected) socket.disconnect();
}
