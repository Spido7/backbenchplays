import { CricketEngine } from "../../shared/CricketEngine.js";

const $ = (id) => document.getElementById(id);

let selectedVariant = "hand"; // "hand" | "book"
let playMode = null; // "bot" | "local" | "online"
let engine = null;
let ws = null;
let myPlayerIndex = 0;
let localTurnP = 0; // For pass-and-play clicking in Local Hand Cricket
let currentState = null;

// --- Variant Selector ---
document.querySelectorAll(".pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedVariant = btn.dataset.variant;
  });
});

// --- Mode Launchers ---
$("btn-bot").addEventListener("click", () => startOffline("bot"));
$("btn-local").addEventListener("click", () => startOffline("local"));
$("btn-create-room").addEventListener("click", () => {
  const code = Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)]).join("");
  connectOnline(code);
});
$("btn-join-room").addEventListener("click", () => {
  const code = $("input-room-code").value.trim().toUpperCase();
  if (code.length !== 4) return alert("Enter a valid 4-letter room code.");
  connectOnline(code);
});
$("btn-exit").addEventListener("click", exitToMenu);

function startOffline(mode) {
  playMode = mode;
  myPlayerIndex = 0;
  localTurnP = 0;
  engine = new CricketEngine(selectedVariant, 1);
  if (mode === "bot") engine.players[1].name = "AI Bot";

  $("room-badge").textContent = mode === "bot" ? "Mode: Solo vs AI Bot" : "Mode: Local 2-Player";
  showGameScreen();
  render(engine.getPublicState(), 2);
}

function connectOnline(roomCode) {
  playMode = "online";
  const proto = location.protocol === "https:" ? "wss" : "ws";
  ws = new WebSocket(`${proto}://${location.host}/ws/cricket/${roomCode}`);

  ws.onopen = () => {
    $("room-badge").textContent = `Room: ${roomCode} (Share this code!)`;
    showGameScreen();
  };

  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.type === "INIT") {
      myPlayerIndex = msg.playerIndex;
      // Host syncs chosen variant on fresh room
      if (myPlayerIndex === 0 && msg.connected === 1 && selectedVariant !== msg.state.variant) {
        ws.send(JSON.stringify({ type: "RESET", variant: selectedVariant, wickets: 1 }));
      }
    }
    if (msg.state) render(msg.state, msg.connected);
  };

  ws.onclose = () => {
    if (playMode === "online") alert("Disconnected from room.");
  };
}

// --- Player Actions ---
document.querySelectorAll("[data-toss]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const choice = btn.dataset.toss;
    if (playMode === "online") {
      ws.send(JSON.stringify({ type: "TOSS", choice }));
    } else {
      engine.chooseToss(0, choice);
      render(engine.getPublicState(), 2);
      maybeBotBookTurn();
    }
  });
});

document.querySelectorAll(".num-btn").forEach((btn) => {
  btn.addEventListener("click", () => handleHandInput(Number(btn.dataset.num)));
});

$("btn-flip-page").addEventListener("click", () => {
  if (playMode === "online") {
    ws.send(JSON.stringify({ type: "MOVE", value: 1 }));
  } else {
    engine.submitMove(engine.batter, 1);
    render(engine.getPublicState(), 2);
    maybeBotBookTurn();
  }
});

$("btn-rematch").addEventListener("click", () => {
  if (playMode === "online") {
    ws.send(JSON.stringify({ type: "RESET", variant: currentState.variant, wickets: 1 }));
  } else {
    engine.reset(selectedVariant, 1);
    if (playMode === "bot") engine.players[1].name = "AI Bot";
    localTurnP = 0;
    render(engine.getPublicState(), 2);
  }
});

function handleHandInput(num, forcedPlayerIndex = null) {
  if (!currentState || currentState.phase !== "PLAYING" || currentState.variant !== "hand") return;

  if (playMode === "online") {
    ws.send(JSON.stringify({ type: "MOVE", value: num }));
  } else if (playMode === "bot") {
    engine.submitMove(0, num);
    const botPick = Math.floor(Math.random() * 6) + 1;
    engine.submitMove(1, botPick);
    render(engine.getPublicState(), 2);
  } else if (playMode === "local") {
    const pIdx = forcedPlayerIndex !== null ? forcedPlayerIndex : localTurnP;
    engine.submitMove(pIdx, num);
    if (forcedPlayerIndex === null) localTurnP = localTurnP === 0 ? 1 : 0;
    render(engine.getPublicState(), 2);
  }
}

function maybeBotBookTurn() {
  if (playMode === "bot" && engine.variant === "book" && engine.phase === "PLAYING" && engine.batter === 1) {
    setTimeout(() => {
      if (engine.phase === "PLAYING" && engine.batter === 1) {
        engine.submitMove(1, 1);
        render(engine.getPublicState(), 2);
        maybeBotBookTurn();
      }
    }, 850);
  }
}

// Keyboard shortcuts for fast Local 2P Hand Cricket (P1: 1-6, P2: U,I,O,J,K,L)
window.addEventListener("keydown", (e) => {
  if (playMode !== "local" || !currentState || currentState.variant !== "hand") return;
  if (e.key >= "1" && e.key <= "6") handleHandInput(Number(e.key), 0);
  const p2Map = { u: 1, i: 2, o: 3, j: 4, k: 5, l: 6 };
  const k = e.key.toLowerCase();
  if (p2Map[k]) handleHandInput(p2Map[k], 1);
});

// --- UI Rendering ---
function render(state, connected = 2) {
  currentState = state;
  const [p0, p1] = state.players;

  $("p0-score").textContent = `${p0.score}/${p0.wickets}`;
  $("p1-score").textContent = `${p1.score}/${p1.wickets}`;
  $("p0-role").textContent = state.phase === "PLAYING" ? (state.batter === 0 ? "🏏" : "⚾") : "";
  $("p1-role").textContent = state.phase === "PLAYING" ? (state.batter === 1 ? "🏏" : "⚾") : "";
  $("p0-box").classList.toggle("batting", state.phase === "PLAYING" && state.batter === 0);
  $("p1-box").classList.toggle("batting", state.phase === "PLAYING" && state.batter === 1);

  $("p0-ready").textContent = p0.ready ? "✔ Locked in" : "";
  $("p1-ready").textContent = p1.ready ? "✔ Locked in" : "";

  $("innings-label").textContent = state.innings === 1 ? "1st Innings" : "2nd Innings";
  $("target-label").textContent = state.target ? `Target: ${state.target}` : "Set a target";

  const banner = $("event-banner");
  banner.textContent = connected < 2 && playMode === "online" ? "Waiting for Player 2 to join..." : state.lastEvent.text;
  banner.classList.toggle("out", Boolean(state.lastEvent.isOut));

  // Toggle Control Panels
  $("toss-controls").classList.toggle("hidden", !(state.phase === "TOSS" && (playMode !== "online" || (myPlayerIndex === 0 && connected === 2))));
  $("hand-controls").classList.toggle("hidden", !(state.phase === "PLAYING" && state.variant === "hand" && connected === 2));
  $("book-controls").classList.toggle("hidden", !(state.phase === "PLAYING" && state.variant === "book" && connected === 2));
  $("gameover-controls").classList.toggle("hidden", state.phase !== "GAMEOVER");

  if (state.variant === "hand") {
    $("turn-hint").textContent =
      playMode === "local"
        ? `Local Turn: P1 keys (1–6) | P2 keys (U,I,O,J,K,L) — or tap for Player ${localTurnP + 1}`
        : `You are ${myPlayerIndex === state.batter ? "BATTING 🏏" : "BOWLING ⚾"} — pick 1 to 6`;
  } else if (state.variant === "book") {
    $("book-page-display").textContent = state.lastEvent.pageNumber ? `📖 Page ${state.lastEvent.pageNumber}` : "📖 Ready to Flip";
    const isMyBat = playMode === "local" || (playMode === "bot" && state.batter === 0) || (playMode === "online" && myPlayerIndex === state.batter);
    $("btn-flip-page").disabled = !isMyBat;
    $("btn-flip-page").textContent = isMyBat ? "Flip Book Page" : "Opponent is flipping...";
  }
}

function showGameScreen() {
  $("menu-screen").classList.add("hidden");
  $("game-screen").classList.remove("hidden");
}

function exitToMenu() {
  if (ws) { ws.close(); ws = null; }
  playMode = null;
  $("game-screen").classList.add("hidden");
  $("menu-screen").classList.remove("hidden");
}

