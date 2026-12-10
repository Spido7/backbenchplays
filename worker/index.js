import { DurableObject } from "cloudflare:workers";
import { CricketEngine } from "../shared/CricketEngine.js";

function getISTWeekInfo(nowMs = Date.now()) {
  const IST_OFFSET = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(nowMs + IST_OFFSET);

  const isoKey = (d) => {
    const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const dayNum = date.getUTCDay() || 7; // Mon=1..Sun=7
    date.setUTCDate(date.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
    return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
  };

  const currentWeek = isoKey(istNow);
  const prevWeek = isoKey(new Date(istNow.getTime() - 7 * 86400000));

  // Milliseconds until next Monday 00:00 IST
  const day = istNow.getUTCDay(); // 0=Sun, 1=Mon..6=Sat
  const daysUntilMon = day === 0 ? 1 : 8 - day;
  const nextMonIST = Date.UTC(
    istNow.getUTCFullYear(),
    istNow.getUTCMonth(),
    istNow.getUTCDate() + daysUntilMon,
    0, 0, 0
  );
  const resetsInMs = Math.max(0, nextMonIST - istNow.getTime());

  return { currentWeek, prevWeek, resetsInMs };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const hubStub = () => env.CAMPUS_HUB.get(env.CAMPUS_HUB.idFromName("global"));

    // 1. Live Presence WebSocket (/ws/presence)
    if (url.pathname === "/ws/presence") {
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("Expected WebSocket", { status: 426 });
      }
      return hubStub().fetch(request);
    }

    // 2. Online Matchmaking Queue WebSocket (/ws/matchmake)
    if (url.pathname === "/ws/matchmake") {
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("Expected WebSocket", { status: 426 });
      }
      return hubStub().fetch(request);
    }

    // 3. Leaderboard & Online Count REST API (/api/leaderboard, /api/online-count)
    if (url.pathname === "/api/leaderboard" || url.pathname === "/api/online-count") {
      return hubStub().fetch(request);
    }

    // 4. Cricket Match Room WebSocket (/ws/cricket/ABCD)
    if (url.pathname.startsWith("/ws/cricket/")) {
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("Expected WebSocket upgrade", { status: 426 });
      }
      const roomCode = url.pathname
        .split("/ws/cricket/")[1]
        ?.toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 4);
      if (!roomCode || roomCode.length !== 4) {
        return new Response("Room code must be 4 characters", { status: 400 });
      }
      const id = env.CRICKET_ROOM.idFromName(roomCode);
      return env.CRICKET_ROOM.get(id).fetch(request);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not Found", { status: 404 });
  }
};

export class CampusHub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS players (
        player_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        avatar INTEGER DEFAULT 0,
        total_wins INTEGER DEFAULT 0,
        total_matches INTEGER DEFAULT 0,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS weekly_ranked (
        week_key TEXT NOT NULL,
        player_id TEXT NOT NULL,
        name TEXT NOT NULL,
        avatar INTEGER DEFAULT 0,
        rp INTEGER DEFAULT 0,
        wins INTEGER DEFAULT 0,
        matches INTEGER DEFAULT 0,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (week_key, player_id)
      );
      CREATE INDEX IF NOT EXISTS idx_weekly_rank ON weekly_ranked (week_key, rp DESC, wins DESC);
      CREATE INDEX IF NOT EXISTS idx_total_wins ON players (total_wins DESC);
    `);
  }

  async fetch(request) {
    const url = new URL(request.url);

    // Presence WebSocket
    if (url.pathname === "/ws/presence") {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, ["presence"]);
      this._broadcastOnlineCount();
      return new Response(null, { status: 101, webSocket: client });
    }

    // Matchmaking WebSocket (?mode=ranked|unranked&variant=hand|book&playerId=...&name=...&avatar=0)
    if (url.pathname === "/ws/matchmake") {
      const mode = url.searchParams.get("mode") === "ranked" ? "ranked" : "unranked";
      const variant = url.searchParams.get("variant") === "book" ? "book" : "hand";
      const playerId = (url.searchParams.get("playerId") || crypto.randomUUID()).slice(0, 40);
      const name = (url.searchParams.get("name") || "Backbencher").slice(0, 18);
      const avatar = Number(url.searchParams.get("avatar")) || 0;

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, ["queue"]);
      server.serializeAttachment({ mode, variant, playerId, name, avatar, ts: Date.now() });

      this._tryMatchPlayers(server, mode, variant);
      return new Response(null, { status: 101, webSocket: client });
    }

    // Internal Match Result Recorder (called server-side by CricketRoom)
    if (url.pathname === "/internal/record-match" && request.method === "POST") {
      const body = await request.json();
      await this._recordMatchResult(body);
      return Response.json({ ok: true });
    }

    // Online Count API
    if (url.pathname === "/api/online-count") {
      return Response.json({ online: this._getOnlineCount() });
    }

    // Leaderboard API (reads from D1 `env.DB` when bound, with DO SQLite fallback)
    if (url.pathname === "/api/leaderboard") {
      const { currentWeek, prevWeek, resetsInMs } = getISTWeekInfo();
      let weeklyTop = [];
      let lastWeekWinners = [];
      let allTimeTop = [];

      if (this.env.DB) {
        const [wRes, lwRes, atRes] = await Promise.all([
          this.env.DB.prepare(
            `SELECT player_id, name, avatar, rp, wins, matches
             FROM weekly_ranked
             WHERE week_key = ? AND matches > 0
             ORDER BY rp DESC, wins DESC, updated_at ASC
             LIMIT 20`
          ).bind(currentWeek).all(),
          this.env.DB.prepare(
            `SELECT player_id, name, avatar, rp, wins
             FROM weekly_ranked
             WHERE week_key = ? AND wins > 0
             ORDER BY rp DESC, wins DESC, updated_at ASC
             LIMIT 3`
          ).bind(prevWeek).all(),
          this.env.DB.prepare(
            `SELECT player_id, name, avatar, total_wins, total_matches
             FROM players
             WHERE total_wins > 0
             ORDER BY total_wins DESC, updated_at ASC
             LIMIT 20`
          ).all()
        ]);
        weeklyTop = wRes.results || [];
        lastWeekWinners = lwRes.results || [];
        allTimeTop = atRes.results || [];
      } else {
        weeklyTop = this.ctx.storage.sql
          .exec(
            `SELECT player_id, name, avatar, rp, wins, matches
             FROM weekly_ranked
             WHERE week_key = ? AND matches > 0
             ORDER BY rp DESC, wins DESC, updated_at ASC
             LIMIT 20`,
            currentWeek
          )
          .toArray();

        lastWeekWinners = this.ctx.storage.sql
          .exec(
            `SELECT player_id, name, avatar, rp, wins
             FROM weekly_ranked
             WHERE week_key = ? AND wins > 0
             ORDER BY rp DESC, wins DESC, updated_at ASC
             LIMIT 3`,
            prevWeek
          )
          .toArray();

        allTimeTop = this.ctx.storage.sql
          .exec(
            `SELECT player_id, name, avatar, total_wins, total_matches
             FROM players
             WHERE total_wins > 0
             ORDER BY total_wins DESC, updated_at ASC
             LIMIT 20`
          )
          .toArray();
      }

      return Response.json({
        online: this._getOnlineCount(),
        weekKey: currentWeek,
        prevWeekKey: prevWeek,
        resetsInMs,
        weeklyTop,
        lastWeekWinners,
        allTimeTop
      });
    }

    return new Response("Not Found", { status: 404 });
  }

  _tryMatchPlayers(newSocket, mode, variant) {
    const queued = this.ctx.getWebSockets("queue");
    let opponent = null;

    for (const ws of queued) {
      if (ws === newSocket || ws.readyState !== 1) continue;
      const meta = ws.deserializeAttachment();
      if (meta && meta.mode === mode && meta.variant === variant) {
        opponent = ws;
        break;
      }
    }

    if (!opponent) {
      newSocket.send(JSON.stringify({ type: "QUEUED", mode, variant }));
      return;
    }

    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const roomCode = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");

    const oppMeta = opponent.deserializeAttachment();
    const myMeta = newSocket.deserializeAttachment();

    opponent.send(JSON.stringify({ type: "MATCH_FOUND", roomCode, mode, variant, opponent: myMeta.name }));
    newSocket.send(JSON.stringify({ type: "MATCH_FOUND", roomCode, mode, variant, opponent: oppMeta.name }));

    try { opponent.close(1000, "Matched"); } catch {}
    try { newSocket.close(1000, "Matched"); } catch {}
  }

  async _recordMatchResult({ matchType, players, winner }) {
    if (!Array.isArray(players) || players.length < 2) return;
    const { currentWeek } = getISTWeekInfo();
    const now = Date.now();
    const isTie = winner === "TIE";

    if (this.env.DB) {
      const stmts = [];
      players.forEach((p, idx) => {
        if (!p || !p.playerId) return;
        const won = !isTie && winner === idx ? 1 : 0;

        stmts.push(
          this.env.DB.prepare(
            `INSERT INTO players (player_id, name, avatar, total_wins, total_matches, updated_at)
             VALUES (?, ?, ?, ?, 1, ?)
             ON CONFLICT(player_id) DO UPDATE SET
               name = excluded.name,
               avatar = excluded.avatar,
               total_wins = players.total_wins + excluded.total_wins,
               total_matches = players.total_matches + 1,
               updated_at = excluded.updated_at`
          ).bind(p.playerId, p.name || "Backbencher", p.avatar || 0, won, now)
        );

        if (matchType === "ranked") {
          const rpDelta = isTie ? 5 : won ? 25 : -10;
          const initialRp = Math.max(0, rpDelta);

          stmts.push(
            this.env.DB.prepare(
              `INSERT INTO weekly_ranked (week_key, player_id, name, avatar, rp, wins, matches, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, 1, ?)
               ON CONFLICT(week_key, player_id) DO UPDATE SET
                 name = excluded.name,
                 avatar = excluded.avatar,
                 rp = MAX(0, weekly_ranked.rp + ?),
                 wins = weekly_ranked.wins + excluded.wins,
                 matches = weekly_ranked.matches + 1,
                 updated_at = excluded.updated_at`
            ).bind(
              currentWeek,
              p.playerId,
              p.name || "Backbencher",
              p.avatar || 0,
              initialRp,
              won,
              now,
              rpDelta
            )
          );
        }
      });

      if (stmts.length > 0) {
        await this.env.DB.batch(stmts);
      }
      return;
    }

    this.ctx.storage.transactionSync(() => {
      players.forEach((p, idx) => {
        if (!p || !p.playerId) return;
        const won = !isTie && winner === idx ? 1 : 0;

        // 1. All-Time Total Wins Leaderboard (applies to Ranked, Unranked & Friend online wins)
        this.ctx.storage.sql.exec(
          `INSERT INTO players (player_id, name, avatar, total_wins, total_matches, updated_at)
           VALUES (?, ?, ?, ?, 1, ?)
           ON CONFLICT(player_id) DO UPDATE SET
             name = excluded.name,
             avatar = excluded.avatar,
             total_wins = players.total_wins + excluded.total_wins,
             total_matches = players.total_matches + 1,
             updated_at = excluded.updated_at`,
          p.playerId,
          p.name || "Backbencher",
          p.avatar || 0,
          won,
          now
        );

        // 2. Weekly Ranked Leaderboard (+25 RP win, -10 RP loss floored at 0, +5 RP tie)
        if (matchType === "ranked") {
          const rpDelta = isTie ? 5 : won ? 25 : -10;
          const initialRp = Math.max(0, rpDelta);

          this.ctx.storage.sql.exec(
            `INSERT INTO weekly_ranked (week_key, player_id, name, avatar, rp, wins, matches, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, 1, ?)
             ON CONFLICT(week_key, player_id) DO UPDATE SET
               name = excluded.name,
               avatar = excluded.avatar,
               rp = MAX(0, weekly_ranked.rp + ?),
               wins = weekly_ranked.wins + excluded.wins,
               matches = weekly_ranked.matches + 1,
               updated_at = excluded.updated_at`,
            currentWeek,
            p.playerId,
            p.name || "Backbencher",
            p.avatar || 0,
            initialRp,
            won,
            now,
            rpDelta
          );
        }
      });
    });
  }

  _getOnlineCount() {
    return Math.max(1, this.ctx.getWebSockets("presence").length + this.ctx.getWebSockets("queue").length);
  }

  _broadcastOnlineCount() {
    const payload = JSON.stringify({ type: "ONLINE_COUNT", online: this._getOnlineCount() });
    for (const ws of this.ctx.getWebSockets("presence")) {
      try { ws.send(payload); } catch {}
    }
  }

  async webSocketClose() {
    this._broadcastOnlineCount();
  }
}

export class CricketRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("PING", "PONG"));
    this.engine = new CricketEngine("hand", 1);
    this.matchType = "friend"; // "friend" | "unranked" | "ranked"
    this.reported = false;
    this.playerSlots = new Map(); // playerId -> playerIndex for seamless reconnect
  }

  async fetch(request) {
    const url = new URL(request.url);
    const sockets = this.ctx.getWebSockets();
    const playerId = (url.searchParams.get("playerId") || "").slice(0, 40);

    let playerIndex = null;
    if (playerId && this.playerSlots.has(playerId)) {
      playerIndex = this.playerSlots.get(playerId);
      for (const s of sockets) {
        if (s.deserializeAttachment()?.playerIndex === playerIndex) {
          try { s.close(1000, "Reconnected"); } catch {}
        }
      }
    } else {
      if (sockets.length >= 2) {
        return new Response("Room is full (2/2 players)", { status: 403 });
      }
      const takenSlots = new Set(sockets.map((s) => s.deserializeAttachment()?.playerIndex));
      playerIndex = takenSlots.has(0) ? 1 : 0;
      if (playerId) this.playerSlots.set(playerId, playerIndex);
    }

    const reqMatchType = url.searchParams.get("matchType");
    if (reqMatchType === "ranked" || reqMatchType === "unranked") {
      this.matchType = reqMatchType;
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const name = (url.searchParams.get("name") || `Player ${playerIndex + 1}`).slice(0, 18);
    const avatar = Number(url.searchParams.get("avatar")) || 0;

    this.engine.players[playerIndex].name = name;

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ playerIndex, playerId, name, avatar });

    server.send(
      JSON.stringify({
        type: "INIT",
        playerIndex,
        matchType: this.matchType,
        connected: sockets.length + 1,
        state: this.engine.getPublicState()
      })
    );

    this.broadcastState();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    const { playerIndex } = ws.deserializeAttachment();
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
      this.reported = false;
      if (this.matchType === "ranked") {
        this.matchType = "unranked";
      }
      // Preserve connected player names across rematches
      for (const s of this.ctx.getWebSockets()) {
        const meta = s.deserializeAttachment();
        if (meta && this.engine.players[meta.playerIndex]) {
          this.engine.players[meta.playerIndex].name = meta.name;
        }
      }
    }

    if (this.engine.phase === "GAMEOVER" && !this.reported) {
      this.reported = true;
      await this._reportMatchToHub();
    }

    this.broadcastState();
  }

  async _reportMatchToHub() {
    const roster = [null, null];
    for (const s of this.ctx.getWebSockets()) {
      const meta = s.deserializeAttachment();
      if (meta) {
        roster[meta.playerIndex] = {
          playerId: meta.playerId,
          name: meta.name,
          avatar: meta.avatar
        };
      }
    }
    if (!roster[0] || !roster[1]) return;

    const hub = this.env.CAMPUS_HUB.get(this.env.CAMPUS_HUB.idFromName("global"));
    await hub.fetch("https://internal/record-match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        matchType: this.matchType,
        players: roster,
        winner: this.engine.winner
      })
    });
  }

  async webSocketClose() {
    this.broadcastState();
  }

  broadcastState() {
    const sockets = this.ctx.getWebSockets();
    const avatars = [0, 1];
    for (const s of sockets) {
      const meta = s.deserializeAttachment();
      if (meta) avatars[meta.playerIndex] = meta.avatar;
    }

    const payload = JSON.stringify({
      type: "STATE",
      matchType: this.matchType,
      connected: sockets.length,
      avatars,
      state: this.engine.getPublicState()
    });
    for (const ws of sockets) {
      ws.send(payload);
    }
  }
}
