import type { CoopMessage } from '../../core/coop';

/** A line to whoever is in the same room. */
export interface CoopLink {
  send: (message: CoopMessage) => void;
  close: () => void;
}

const HEARTBEAT_MS = 20_000;
const RETRY_MS = 1500;
const OPEN = 1;

/** Between two windows of one browser, to try things without a server. */
export function openLocalLink(room: string, hear: (raw: unknown) => void): CoopLink {
  const channel = new BroadcastChannel(`coop-${room}`);
  channel.onmessage = ({ data }) => hear(data);
  return { send: (message) => channel.postMessage(message), close: () => channel.close() };
}

/** Through the broadcast channels of Supabase, which keep nothing and need no table. */
export function openOnlineLink(url: string, key: string, room: string, hear: (raw: unknown) => void): CoopLink {
  const topic = `realtime:coop-${room}`;
  let socket: WebSocket | null = null;
  let isJoined = false;
  let isClosed = false;
  let ref = 0;
  let retry: ReturnType<typeof setTimeout> | undefined;

  const push = (to: string, event: string, payload: object) => {
    if (socket?.readyState !== OPEN) return;
    ref += 1;
    socket.send(JSON.stringify({ topic: to, event, payload, ref: `${ref}`, join_ref: '1' }));
  };

  const dial = () => {
    const line = new WebSocket(`${url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${key}&vsn=1.0.0`);
    socket = line;
    ref = 0;
    line.onopen = () => push(topic, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } });
    line.onmessage = ({ data }) => {
      try {
        const message = JSON.parse(String(data)) as { topic: string; event: string; ref?: string; payload?: { status?: string; payload?: unknown } };
        if (message.topic !== topic) return;
        if (message.event === 'phx_reply' && message.ref === '1') isJoined = message.payload?.status === 'ok';
        if (message.event === 'broadcast') hear(message.payload?.payload);
      } catch {
        // Not from this game.
      }
    };
    line.onclose = () => {
      isJoined = false;
      if (!isClosed) retry = setTimeout(dial, RETRY_MS);
    };
  };

  dial();
  const heart = setInterval(() => push('phoenix', 'heartbeat', {}), HEARTBEAT_MS);
  return {
    send: (message) => {
      if (isJoined) push(topic, 'broadcast', { type: 'broadcast', event: 'coop', payload: message });
    },
    close: () => {
      isClosed = true;
      clearInterval(heart);
      clearTimeout(retry);
      socket?.close();
    },
  };
}
