import { getAvatarSVG, getProfile } from "./profile.js";

let overlayEl = null;
let activeTab = "weekly"; // "weekly" | "alltime"
let cachedData = null;

function formatReset(ms) {
  const totalMins = Math.max(1, Math.floor(ms / 60000));
  const days = Math.floor(totalMins / 1440);
  const hours = Math.floor((totalMins % 1440) / 60);
  const mins = totalMins % 60;
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h ${mins}m`;
}

function ensureModal() {
  if (overlayEl) return overlayEl;
  overlayEl = document.createElement("div");
  overlayEl.className = "rules-overlay hidden";
  overlayEl.setAttribute("role", "dialog");
  overlayEl.setAttribute("aria-modal", "true");

  overlayEl.innerHTML = `
    <div class="rules-modal" style="max-width:540px; max-height:88vh; display:flex; flex-direction:column;">
      <div class="rules-modal-head">
        <span id="lb-week-tag" class="rules-tag">RANKED STANDINGS</span>
        <button id="lb-close" class="rules-close" type="button" aria-label="Close">&times;</button>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
        <h2 class="rules-title" style="margin:0;">Bench Leaderboard</h2>
        <span id="lb-reset-timer" style="font-family:var(--font-mono); font-size:0.72rem; color:var(--accent); font-weight:800;"></span>
      </div>

      <!-- LAST WEEK'S TOP 3 CHAMPIONS PODIUM -->
      <div id="lb-last-week-box" style="background:var(--slate-raised); border:1px solid var(--border-strong); border-radius:8px; padding:12px; margin-bottom:14px;">
        <div style="font-family:var(--font-mono); font-size:0.7rem; font-weight:800; color:var(--accent); letter-spacing:0.06em; margin-bottom:8px;">
          LAST WEEK'S TOP 3 WINNERS
        </div>
        <div id="lb-podium" style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px;"></div>
      </div>

      <!-- TAB SWITCHER: WEEKLY RANKED VS ALL-TIME TOTAL WINS -->
      <div style="display:flex; gap:8px; margin-bottom:12px;">
        <button class="pill active" data-lb-tab="weekly" type="button">Weekly Ranked</button>
        <button class="pill" data-lb-tab="alltime" type="button">Total Overall Wins</button>
      </div>

      <div id="lb-rows" style="overflow-y:auto; display:flex; flex-direction:column; gap:7px; padding-right:2px;"></div>
    </div>
  `;

  document.body.appendChild(overlayEl);

  overlayEl.addEventListener("click", (e) => {
    if (e.target === overlayEl) overlayEl.classList.add("hidden");
  });
  overlayEl.querySelector("#lb-close").addEventListener("click", () => overlayEl.classList.add("hidden"));

  overlayEl.querySelectorAll("[data-lb-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.lbTab;
      overlayEl.querySelectorAll("[data-lb-tab]").forEach((b) => b.classList.toggle("active", b.dataset.lbTab === activeTab));
      renderRows();
    });
  });

  return overlayEl;
}

function renderPodium(winners = []) {
  const podium = overlayEl.querySelector("#lb-podium");
  const medals = ["#1 CHAMP", "#2 RUNNER-UP", "#3 BRONZE"];
  const borders = ["#f59e0b", "#cbd5e1", "#c85a32"];

  if (!winners.length) {
    podium.innerHTML = `<div style="grid-column:1/-1; font-size:0.8rem; color:var(--muted);">Season 1 underway — top 3 ranked players appear here next week!</div>`;
    return;
  }

  podium.innerHTML = [0, 1, 2]
    .map((idx) => {
      const w = winners[idx];
      if (!w) {
        return `<div style="background:var(--slate); border:1px dashed var(--border); border-radius:6px; padding:8px; text-align:center; font-size:0.74rem; color:var(--muted);">${medals[idx]}<br/>Open</div>`;
      }
      return `
        <div style="background:var(--slate); border:1.5px solid ${borders[idx]}; border-radius:6px; padding:8px; display:flex; flex-direction:column; align-items:center; text-align:center; gap:4px;">
          <span style="font-family:var(--font-mono); font-size:0.64rem; font-weight:800; color:${borders[idx]};">${medals[idx]}</span>
          <div style="width:30px; height:30px; border-radius:6px; overflow:hidden;">${getAvatarSVG(w.avatar)}</div>
          <div style="font-weight:800; font-size:0.8rem; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${w.name}</div>
          <div style="font-family:var(--font-mono); font-size:0.68rem; color:var(--muted);">${w.rp} RP • ${w.wins}W</div>
        </div>
      `;
    })
    .join("");
}

function renderRows() {
  const rowsEl = overlayEl.querySelector("#lb-rows");
  if (!cachedData) return;

  const me = getProfile().playerId;
  const list = activeTab === "weekly" ? cachedData.weeklyTop : cachedData.allTimeTop;

  if (!list || list.length === 0) {
    rowsEl.innerHTML = `<div style="padding:18px; text-align:center; color:var(--muted); font-size:0.86rem;">No matches recorded yet. Play an Online Ranked match to claim #1!</div>`;
    return;
  }

  rowsEl.innerHTML = list
    .map((row, idx) => {
      const isMe = row.player_id === me;
      const statText =
        activeTab === "weekly"
          ? `${row.rp} RP (${row.wins}W / ${row.matches}M)`
          : `${row.total_wins} WINS (${row.total_matches}M)`;

      return `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:9px 12px; background:${isMe ? "rgba(200,90,50,0.22)" : "var(--slate-raised)"}; border:1px solid ${isMe ? "var(--terracotta)" : "var(--border)"}; border-radius:7px;">
          <div style="display:flex; align-items:center; gap:10px; min-width:0;">
            <span style="font-family:var(--font-mono); font-weight:800; font-size:0.8rem; width:26px; color:${idx < 3 ? "var(--accent)" : "var(--muted)"};">#${idx + 1}</span>
            <div style="width:28px; height:28px; border-radius:5px; overflow:hidden; flex-shrink:0;">${getAvatarSVG(row.avatar)}</div>
            <span style="font-weight:700; font-size:0.88rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${row.name}${isMe ? " (You)" : ""}</span>
          </div>
          <span style="font-family:var(--font-mono); font-size:0.76rem; font-weight:800; color:var(--primary); flex-shrink:0;">${statText}</span>
        </div>
      `;
    })
    .join("");
}

export async function openLeaderboardModal(defaultTab = "weekly") {
  const el = ensureModal();
  activeTab = defaultTab;
  el.querySelectorAll("[data-lb-tab]").forEach((b) => b.classList.toggle("active", b.dataset.lbTab === activeTab));
  el.querySelector("#lb-rows").innerHTML = `<div style="padding:18px; text-align:center; color:var(--muted);">Loading standings...</div>`;
  el.classList.remove("hidden");

  try {
    const res = await fetch("/api/leaderboard");
    cachedData = await res.json();
    el.querySelector("#lb-week-tag").textContent = `WEEK ${cachedData.weekKey}`;
    el.querySelector("#lb-reset-timer").textContent = `RESETS IN ${formatReset(cachedData.resetsInMs)}`;
    renderPodium(cachedData.lastWeekWinners);
    renderRows();
  } catch {
    el.querySelector("#lb-rows").innerHTML = `<div style="padding:18px; text-align:center; color:var(--danger);">Could not load leaderboard.</div>`;
  }
}

