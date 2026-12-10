import { DurableObject } from "cloudflare:workers";
import { CricketEngine } from "../shared/CricketEngine.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // WebSocket route: /ws/cricket/ABCD
    if (url.pathname.startsWith("/ws/cricket/")) {
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("Expected WebSocket upgrade", { status: 426 });
      }
      const roomCode = url.pathname.split("/ws/cricket/")[1]?.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
      if (!roomCode || roomCode.length !== 4) {
        return new Response("Room code must be 4 characters", { status: 400 });
      }
      const id = env.CRICKET_ROOM.idFromName(roomCode);
      return env.CRICKET_ROOM.get(id).fetch(request);
    }

    // Serve static frontend files from ./client
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not Found", { status: 404 });
  }
};

export class CricketRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.engine = new CricketEngine("hand", 1);
  }

  async fetch() {
    const sockets = this.ctx.getWebSockets();
    if (sockets.length >= 2) {
      return new Response("Room is full (2/2 players)", { status: 403 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    // Assign first open slot (0 or 1)
    const takenSlots = new Set(sockets.map((s) => s.deserializeAttachment()?.playerIndex));
    const playerIndex = takenSlots.has(0) ? 1 : 0;

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ playerIndex, msgCount: 0, windowStart: Date.now() });

    server.send(
      JSON.stringify({
        type: "INIT",
        playerIndex,
        connected: sockets.length + 1,
        state: this.engine.getPublicState()
      })
    );

    this.broadcastState();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > 512) {
      ws.close(1009, "Payload too large");
      return;
    }

    const att = ws.deserializeAttachment() || { playerIndex: 0, msgCount: 0, windowStart: Date.now() };
    const now = Date.now();
    if (now - att.windowStart > 2000) {
      att.msgCount = 1;
      att.windowStart = now;
    } else {
      att.msgCount += 1;
      if (att.msgCount > 12) {
        ws.close(1008, "Rate limit exceeded");
        return;
      }
    }
    ws.serializeAttachment(att);

    const { playerIndex } = att;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg.type === "TOSS") {
      this.engine.chooseToss(playerIndex, msg.choice);
    } else if (msg.type === "MOVE") {
      this.engine.submitMove(playerIndex, msg.value);
    } else if (msg.type === "RESET") {
      const variant = msg.variant === "book" ? "book" : "hand";
      const wickets = msg.wickets === 3 ? 3 : 1;
      this.engine.reset(variant, wickets);
    }

    this.broadcastState();
  }

  async webSocketClose() {
    this.broadcastState();
  }

  broadcastState() {
    const connected = this.ctx.getWebSockets().length;
    const payload = JSON.stringify({
      type: "STATE",
      connected,
      state: this.engine.getPublicState()
    });
    for (const ws of this.ctx.getWebSockets()) {
      ws.send(payload);
    }
  }
}

