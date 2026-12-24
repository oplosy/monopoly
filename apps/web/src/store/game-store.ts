import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Intent } from '@deal-city/engine';
import type { Ack, ChatMessage, ClientToServerEvents, GameStatePayload, JoinedRoom, RoomState } from '@deal-city/protocol';
import { CHAT_HISTORY } from '@deal-city/protocol/constants';
import type { LogEntry } from '@deal-city/table-ui/play';
import type { SocketLike } from '../net/socket';
import type { SavedSession, SessionStore } from './storage';

export const LOG_LIMIT = 60;

export type { LogEntry };

export interface AppState {
  connected: boolean;
  /** The seat this tab holds, confirmed by the server. */
  session: SavedSession | null;
  /** Room code of the seat saved in this tab, known before it is resumed. */
  savedCode: string | null;
  resuming: boolean;
  /** Another tab resumed this seat; this tab no longer plays. */
  replaced: boolean;
  nickname: string;
  /** The character this browser asks for after joining a room; null until one is picked. */
  preferredAvatar: number | null;
  room: RoomState | null;
  /** Every nickname seen in this room, kept after players leave so the log can still name them. */
  names: Record<string, string>;
  game: GameStatePayload | null;
  log: LogEntry[];
  /** The room's recent chat, oldest first (at most CHAT_HISTORY). */
  chat: ChatMessage[];
  /** Other players' lines since the chat was last read. */
  chatUnread: number;
  /** Last error code from a lobby or game action, shown as a toast. */
  error: string | null;
  /** An intent is waiting for its ack. */
  sending: boolean;
  createRoom(nickname: string): Promise<Ack<JoinedRoom>>;
  joinRoom(code: string, nickname: string): Promise<Ack<JoinedRoom>>;
  resume(): Promise<Ack<JoinedRoom>>;
  forgetSession(): void;
  start(seed?: number): Promise<Ack>;
  leave(): Promise<Ack>;
  rematch(): Promise<Ack>;
  setAvatar(avatar: number): Promise<Ack>;
  sendIntent(intent: Intent): Promise<Ack>;
  sendChat(text: string): Promise<Ack>;
  markChatRead(): void;
  clearError(): void;
}

export type GameStore = StoreApi<AppState>;

type ClientEvent = keyof ClientToServerEvents;
type PayloadOf<E extends ClientEvent> = Parameters<ClientToServerEvents[E]>[0];
type AckOf<E extends ClientEvent> = Parameters<Parameters<ClientToServerEvents[E]>[1]>[0];

/** The client's single owner of the socket. Listeners are registered here, before anything is emitted. */
export function createGameStore(socket: SocketLike, storage: SessionStore): GameStore {
  let nextLogId = 1;

  const store = createStore<AppState>()((set, get) => {
    async function call<E extends ClientEvent>(event: E, payload: PayloadOf<E>): Promise<AckOf<E>> {
      try {
        return (await socket.emitWithAck(event, payload)) as AckOf<E>;
      } catch {
        return { ok: false, error: 'timeout' } as AckOf<E>;
      }
    }

    function toast<T extends Ack<object>>(res: T): T {
      if (!res.ok) set({ error: res.error });
      return res;
    }

    function enter(res: Ack<JoinedRoom>): Ack<JoinedRoom> {
      // The server may still have seated this socket after we gave up waiting. Reconnecting drops that
      // stale seat; the connect handler then resumes the saved one, if any.
      if (!res.ok && res.error === 'timeout') socket.reconnect();
      if (res.ok) {
        const session = { code: res.code, playerId: res.playerId, token: res.token };
        storage.save(session);
        set({ session, savedCode: session.code, replaced: false });
      }
      return res;
    }

    /** Socket.io buffers emits while offline and flushes them before the seat is resumed, so refuse them here. */
    function offline(): Ack | null {
      const { connected, resuming } = get();
      return connected && !resuming ? null : toast({ ok: false, error: 'offline' });
    }

    function reset(): void {
      storage.clear();
      set({ session: null, savedCode: null, room: null, names: {}, game: null, log: [], chat: [], chatUnread: 0 });
    }

    /** After joining, asks once for the remembered character if nobody at the table has it. Failures stay silent. */
    async function claimPreferredAvatar(playerId: string): Promise<void> {
      const want = get().preferredAvatar;
      const room = get().room;
      if (want === null || !room || room.status !== 'lobby') return;
      if (room.seats.some((s) => s.avatar === want) || !room.seats.some((s) => s.playerId === playerId)) return;
      await call('room:avatar', { avatar: want });
    }

    return {
      connected: socket.connected,
      session: null,
      savedCode: storage.load()?.code ?? null,
      resuming: false,
      replaced: false,
      nickname: storage.loadNickname(),
      preferredAvatar: storage.loadAvatar(),
      room: null,
      names: {},
      game: null,
      log: [],
      chat: [],
      chatUnread: 0,
      error: null,
      sending: false,

      async createRoom(nickname) {
        storage.saveNickname(nickname);
        set({ nickname });
        const res = enter(await call('room:create', { nickname }));
        if (res.ok) await claimPreferredAvatar(res.playerId);
        return res;
      },
      async joinRoom(code, nickname) {
        storage.saveNickname(nickname);
        set({ nickname });
        const res = enter(await call('room:join', { code: code.toUpperCase(), nickname }));
        if (res.ok) await claimPreferredAvatar(res.playerId);
        return res;
      },
      async resume() {
        const saved = storage.load();
        if (!saved) return { ok: false, error: 'noSession' };
        set({ resuming: true });
        const res = await call('room:resume', { token: saved.token });
        set({ resuming: false });
        if (!res.ok && res.error === 'sessionNotFound') {
          reset();
          set({ error: res.error });
        }
        return enter(res);
      },
      forgetSession() {
        reset();
        set({ replaced: false });
      },
      async start(seed) {
        return offline() ?? toast(await call('room:start', seed === undefined ? {} : { seed }));
      },
      async leave() {
        const res = await call('room:leave', {});
        reset();
        return res;
      },
      async rematch() {
        return offline() ?? toast(await call('room:rematch', {}));
      },
      async setAvatar(avatar) {
        const refused = offline();
        if (refused) return refused;
        const res = toast(await call('room:avatar', { avatar }));
        if (res.ok) {
          storage.saveAvatar(avatar);
          set({ preferredAvatar: avatar });
        }
        return res;
      },
      async sendIntent(intent) {
        const { game, sending } = get();
        if (!game) return { ok: false, error: 'notPlaying' };
        if (sending) return toast({ ok: false, error: 'busy' });
        const refused = offline();
        if (refused) return refused;
        set({ sending: true });
        const res = await call('game:intent', { intent, expectedVersion: game.view.version });
        set({ sending: false });
        return toast(res);
      },
      async sendChat(text) {
        return offline() ?? toast(await call('chat:send', { text }));
      },
      markChatRead() {
        if (get().chatUnread !== 0) set({ chatUnread: 0 });
      },
      clearError() {
        set({ error: null });
      },
    };
  });

  socket.on('room:state', (room: RoomState) =>
    store.setState((s) => ({
      room,
      names: { ...s.names, ...Object.fromEntries(room.seats.map((seat) => [seat.playerId, seat.nickname])) },
      ...(room.status === 'lobby' ? { game: null, log: [] } : {}),
    })),
  );
  socket.on('game:state', (game: GameStatePayload) =>
    store.setState((s) => ({
      game,
      log: [...s.log, ...game.events.map((event) => ({ id: nextLogId++, event }))].slice(-LOG_LIMIT),
    })),
  );
  socket.on('chat:history', (chat: ChatMessage[]) => store.setState({ chat: chat.slice(-CHAT_HISTORY), chatUnread: 0 }));
  socket.on('chat:message', (message: ChatMessage) =>
    store.setState((s) => ({
      chat: [...s.chat, message].slice(-CHAT_HISTORY),
      chatUnread: message.from === s.session?.playerId ? s.chatUnread : s.chatUnread + 1,
    })),
  );
  socket.on('room:replaced', () => store.setState({ replaced: true, session: null }));
  socket.on('connect', () => {
    store.setState({ connected: true });
    // A new socket has no seat on the server: take the saved one back.
    if (storage.load() && !store.getState().replaced) void store.getState().resume();
  });
  socket.on('disconnect', () => store.setState({ connected: false }));
  return store;
}
