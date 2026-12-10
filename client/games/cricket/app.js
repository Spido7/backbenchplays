import { CricketEngine } from "../../shared/CricketEngine.js";
import { getHandSVG } from "./handAssets.js";
import { showRulesModal, isRulesModalOpen } from "../../shared/rulesModal.js";

const $ = (id) => document.getElementById(id);

let selectedVariant = "hand"; // "hand" | "book"
let playMode = null; // "bot" | "local" | "online"
let engine = null;
let ws = null;
let myPlayerIndex = 0;
let localTurnP = 0; // For pass-and-play clicking in Local Hand Cricket
let currentState = null;
let winBannerShown = false;
let lastBannerBatter = null;
let roleSplashTimeout = null;

// --- Variant Selector ---
document.querySelectorAll(".pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedVariant = btn.dataset.variant;
  });
});

// --- Mode Launchers ---
$("btn-bot").addEventListener("click", () => {
  promptRulesThenStart("bot", () => startOffline("bot"));
});
$("btn-local").addEventListener("click", () => {
  promptRulesThenStart("local", () => startOffline("local"));
});
$("btn-create-room").addEventListener("click", () => {
  const code = Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)]).join("");
  promptRulesThenStart("online", () => connectOnline(code));
});
$("btn-join-room").addEventListener("click", () => {
  const code = $("input-room-code").value.trim().toUpperCase();
  const err = $("lobby-error");
  if (code.length !== 4) {
    err.textContent = "Enter a 4-letter room code.";
    return;
  }
  err.textContent = "";
  promptRulesThenStart("online", () => connectOnline(code));
});
$("btn-rules")?.addEventListener("click", () => {
  const variant = currentState?.variant || selectedVariant;
  const cfg = getCricketRulesConfig(variant, playMode || "bot");
  showRulesModal({
    ...cfg,
    confirmLabel: "Back to Match",
    showCancel: false
  });
});
$("btn-exit").addEventListener("click", exitToMenu);

$("btn-overlay-rematch").addEventListener("click", () => {
  hideWinBanner();
  $("btn-rematch").click();
});

$("btn-overlay-close").addEventListener("click", hideWinBanner);

$("role-splash").addEventListener("click", hideRoleSplash);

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
    const badge = $("room-badge");
    badge.textContent = `ROOM: ${roomCode} (Copy)`;
    badge.classList.add("copyable");
    badge.onclick = () => {
      navigator.clipboard?.writeText(roomCode);
      badge.textContent = `COPIED: ${roomCode}`;
      setTimeout(() => { badge.textContent = `ROOM: ${roomCode} (Copy)`; }, 1500);
    };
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
    // Optimistic local feedback for zero perceived input lag
    $(`p${myPlayerIndex}-ready`).textContent = "LOCKED";
    $(`hand-p${myPlayerIndex}`).classList.add("ready-bounce");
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
  if (isRulesModalOpen()) return;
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
  $("p0-role").textContent = state.phase === "PLAYING" ? (state.batter === 0 ? "BAT" : "BOWL") : "";
  $("p1-role").textContent = state.phase === "PLAYING" ? (state.batter === 1 ? "BAT" : "BOWL") : "";
  $("p0-box").classList.toggle("batting", state.phase === "PLAYING" && state.batter === 0);
  $("p1-box").classList.toggle("batting", state.phase === "PLAYING" && state.batter === 1);

  $("p0-ready").textContent = p0.ready ? "LOCKED" : "";
  $("p1-ready").textContent = p1.ready ? "LOCKED" : "";

  $("innings-label").textContent = state.innings === 1 ? "1st Innings" : "2nd Innings";
  $("target-label").textContent = state.target ? `Target: ${state.target}` : "Set a target";

  const banner = $("event-banner");
  banner.textContent = connected < 2 && playMode === "online" ? "Waiting for Player 2 to join..." : state.lastEvent.text;
  banner.classList.toggle("out", Boolean(state.lastEvent.isOut));

  renderHands(state);
  updateRoleSplash(state, connected);

  // Toggle Control Panels
  $("toss-controls").classList.toggle("hidden", !(state.phase === "TOSS" && (playMode !== "online" || (myPlayerIndex === 0 && connected === 2))));
  $("hand-controls").classList.toggle("hidden", !(state.phase === "PLAYING" && state.variant === "hand" && connected === 2));
  $("book-controls").classList.toggle("hidden", !(state.phase === "PLAYING" && state.variant === "book" && connected === 2));
  $("gameover-controls").classList.toggle("hidden", state.phase !== "GAMEOVER");

  if (state.variant === "hand") {
    $("turn-hint").textContent =
      playMode === "local"
        ? `Local Turn: P1 keys (1–6) | P2 keys (U,I,O,J,K,L) — or tap for Player ${localTurnP + 1}`
        : `You are ${myPlayerIndex === state.batter ? "BATTING" : "BOWLING"} — pick 1 to 6`;
  } else if (state.variant === "book") {
    $("book-page-display").textContent = state.lastEvent.pageNumber ? `Page ${state.lastEvent.pageNumber}` : "Ready to Flip";
    const isMyBat = playMode === "local" || (playMode === "bot" && state.batter === 0) || (playMode === "online" && myPlayerIndex === state.batter);
    $("btn-flip-page").disabled = !isMyBat;
    $("btn-flip-page").textContent = isMyBat ? "Flip Book Page" : "Opponent is flipping...";
  }

  if (state.phase === "GAMEOVER" && !winBannerShown) {
    winBannerShown = true;
    showWinBanner(state);
  } else if (state.phase !== "GAMEOVER" && winBannerShown) {
    winBannerShown = false;
    hideWinBanner();
  }
}

function showGameScreen() {
  $("menu-screen").classList.add("hidden");
  $("game-screen").classList.remove("hidden");
}

function exitToMenu() {
  if (ws) { ws.close(); ws = null; }
  playMode = null;
  hideRoleSplash();
  lastBannerBatter = null;
  hideWinBanner();
  winBannerShown = false;
  $("game-screen").classList.add("hidden");
  $("menu-screen").classList.remove("hidden");
}

function renderHands(state) {
  const arena = $("hand-arena");
  const isHand = state.variant === "hand";
  arena.classList.toggle("hidden", !isHand);
  if (!isHand) return;

  const [p0, p1] = state.players;
  const m0 = state.lastEvent.p0Move;
  const m1 = state.lastEvent.p1Move;

  // Show closed fist (0) if waiting/locked in, otherwise show last thrown hand (1–6)
  const showVal0 = p0.ready ? 0 : (m0 ?? 0);
  const showVal1 = p1.ready ? 0 : (m1 ?? 0);

  const el0 = $("hand-p0");
  const el1 = $("hand-p1");

  el0.innerHTML = getHandSVG(showVal0, { cuffColor: "#22c55e" });
  el1.innerHTML = getHandSVG(showVal1, { cuffColor: "#38bdf8" });

  $("hand-p0-num").textContent = p0.ready ? "Locked!" : (m0 ? `Threw ${m0}` : "Ready");
  $("hand-p1-num").textContent = p1.ready ? "Locked!" : (m1 ? `Threw ${m1}` : "Ready");

  // Toggle bounce animation when a player has locked in their move
  el0.classList.toggle("ready-bounce", p0.ready);
  el1.classList.toggle("ready-bounce", p1.ready);

  // Trigger pop animation when both hands reveal a new ball
  if (!p0.ready && !p1.ready && m0 !== null && m1 !== null) {
    el0.classList.remove("pop");
    el1.classList.remove("pop");
    void el0.offsetWidth; // force reflow to replay CSS animation
    el0.classList.add("pop");
    el1.classList.add("pop");
  }
}

function showWinBanner(state) {
  const overlay = $("win-overlay");
  const banner = $("win-banner");
  const [p0, p1] = state.players;

  let kicker = "VICTORY";
  let title = "";
  let theme = "win"; // "win", "tie", or "loss"

  if (state.winner === "TIE") {
    kicker = "DEADLOCK";
    title = "Match Tied!";
    theme = "tie";
  } else {
    const winnerObj = state.players[state.winner];
    const isMyWin =
      (playMode === "online" && state.winner === myPlayerIndex) ||
      (playMode === "bot" && state.winner === 0);

    if (playMode === "local") {
      title = `${winnerObj.name} Wins!`;
    } else if (isMyWin) {
      title = "You Win!";
    } else {
      kicker = "DEFEAT";
      title = `${winnerObj.name} Wins!`;
      theme = "loss";
    }
  }

  banner.className = `win-banner ${theme}`.trim();
  $("win-kicker").textContent = kicker;
  $("win-title").textContent = title;
  $("win-sub").textContent = `${p0.name}: ${p0.score}/${p0.wickets}  •  ${p1.name}: ${p1.score}/${p1.wickets}`;

  overlay.classList.remove("hidden");
  if (theme !== "loss") spawnConfetti();
}

function hideWinBanner() {
  $("win-overlay").classList.add("hidden");
  $("confetti-layer").innerHTML = "";
}

function spawnConfetti() {
  const layer = $("confetti-layer");
  layer.innerHTML = "";
  const colors = ["#22c55e", "#f59e0b", "#38bdf8", "#f43f5e", "#a855f7", "#fde047"];

  for (let i = 0; i < 48; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty("--dur", `${1.8 + Math.random() * 1.6}s`);
    piece.style.setProperty("--delay", `${Math.random() * 0.45}s`);
    piece.style.setProperty("--drift", `${(Math.random() - 0.5) * 140}px`);
    layer.appendChild(piece);
  }
}

function updateRoleSplash(state, connected) {
  const isPlaying = state.phase === "PLAYING" && connected === 2;
  if (!isPlaying) {
    hideRoleSplash();
    lastBannerBatter = null;
    return;
  }

  if (lastBannerBatter === state.batter) return;
  lastBannerBatter = state.batter;

  const batterPlayer = state.players[state.batter];
  const bowlerPlayer = state.players[1 - state.batter];
  let isBattingView = false;
  let title = "";
  let sub = "";

  if (playMode === "local") {
    isBattingView = true;
    title = `${batterPlayer.name.toUpperCase()} IS BATTING`;
    sub =
      state.variant === "hand"
        ? `${bowlerPlayer.name} is Bowling`
        : `Flip the page to score runs!`;
  } else {
    isBattingView = myPlayerIndex === state.batter;
    title = isBattingView ? "YOU ARE BATTING" : "YOU ARE BOWLING";
    if (state.variant === "hand") {
      sub = isBattingView
        ? "Score runs (1–6) — avoid matching the bowler!"
        : "Match the batter's number (1–6) to take a wicket!";
    } else {
      sub = isBattingView
        ? "Flip the book page to score runs!"
        : `${batterPlayer.name} is flipping the book...`;
    }
  }

  const card = $("role-splash-card");
  card.classList.toggle("batting", isBattingView);
  card.classList.toggle("bowling", !isBattingView);
  $("role-icon").textContent = isBattingView ? "BATTING" : "BOWLING";
  $("role-title").textContent = title;
  $("role-sub").textContent = sub;

  $("role-splash").classList.remove("hidden");
  clearTimeout(roleSplashTimeout);
  roleSplashTimeout = setTimeout(hideRoleSplash, 1300);
}

function hideRoleSplash() {
  clearTimeout(roleSplashTimeout);
  $("role-splash")?.classList.add("hidden");
}

function getCricketRulesConfig(variant, mode) {
  if (variant === "book") {
    return {
      tag: "BOOK CRICKET",
      title: "Before You Flip",
      rules: [
        "Player 1 wins the toss and chooses to Bat or Bowl first.",
        "Tap Flip Page to open a random even-numbered page (2–300).",
        "Last digit decides the ball: 2, 4, or 6 adds runs. 8 is a dot ball. 0 is OUT.",
        "After 1st innings ends, the opponent chases Target = Score + 1."
      ],
      controlsText:
        mode === "online"
          ? "Only the active batter flips the page; your friend sees every flip live."
          : "Tap Flip Page (or press Enter) on your turn."
    };
  }

  return {
    tag: "HAND CRICKET",
    title: "Before First Ball",
    rules: [
      "Player 1 chooses to Bat or Bowl first.",
      "Both players pick a number from 1 to 6 at the same time.",
      "Same number = OUT. Different numbers = the batter scores their pick.",
      "Chase the 1st innings score + 1 to win the match."
    ],
    controlsText:
      mode === "local"
        ? "Player 1 uses keys 1–6. Player 2 uses U, I, O, J, K, L (or alternate taps)."
        : "Tap 1–6 on screen to lock in your pick."
  };
}

function promptRulesThenStart(mode, launchFn) {
  const cfg = getCricketRulesConfig(selectedVariant, mode);
  showRulesModal({
    ...cfg,
    confirmLabel: mode === "online" ? "Enter Room" : "Start Match",
    onStart: launchFn
  });
}

