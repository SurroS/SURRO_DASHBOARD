import { io, type Socket } from "socket.io-client";
import { getAuthToken } from "@/lib/api/client";

// Websockets can't go through the Next /api rewrite, so connect to the
// backend origin directly (it must list this dashboard in CORS_ALLOWED_ORIGINS).
const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  "https://surroserver-production.up.railway.app";

/**
 * Subscribe to live server events. Returns an unsubscribe function.
 * Polling remains as a fallback, so failures here are silent.
 */
export function subscribeRealtime(
  events: string[],
  handler: (event: string, payload: unknown) => void
): () => void {
  const token = getAuthToken();
  if (!token) return () => {};

  const socket: Socket = io(SOCKET_URL, {
    auth: { token },
    transports: ["websocket", "polling"],
    reconnectionDelayMax: 15000,
  });
  for (const event of events) {
    socket.on(event, (payload: unknown) => handler(event, payload));
  }
  return () => {
    socket.removeAllListeners();
    socket.disconnect();
  };
}
