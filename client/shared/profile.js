const PROFILE_KEY = "bbp-campus-profile";

export const AVATARS = [
  { id: 0, bg: "#c85a32", hair: "#171d1b", skin: "#e0a982", glasses: true },
  { id: 1, bg: "#f59e0b", hair: "#27272a", skin: "#c98e67", glasses: false },
  { id: 2, bg: "#22c55e", hair: "#09090b", skin: "#f0be99", glasses: false },
  { id: 3, bg: "#38bdf8", hair: "#3f2e21", skin: "#d69c74", glasses: true }
];

function makeId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "bp-" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
}

const NAME_PREFIXES = [
  "LastBencher",
  "ChalkMaster",
  "GullyKing",
  "RecessStar",
  "CopyCat",
  "InkBlot",
  "PenFlicker",
  "BenchBoss",
  "TiffinAce",
  "ChunaHit"
];

function makeUniqueUsername() {
  const prefix = NAME_PREFIXES[Math.floor(Math.random() * NAME_PREFIXES.length)];
  const tag = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}#${tag}`;
}

export function getAvatarSVG(avatarId = 0) {
  const a = AVATARS[avatarId % AVATARS.length] || AVATARS[0];
  return `
    <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
      <rect width="64" height="64" rx="8" fill="${a.bg}"/>
      <path d="M14 64 C14 48 50 48 50 64 Z" fill="#171d1b"/>
      <rect x="27" y="38" width="10" height="10" rx="4" fill="${a.skin}"/>
      <circle cx="32" cy="28" r="14" fill="${a.skin}"/>
      <path d="M18 26 C18 12 46 12 46 26 C44 19 20 19 18 26 Z" fill="${a.hair}"/>
      <circle cx="27" cy="28" r="2" fill="#171d1b"/>
      <circle cx="37" cy="28" r="2" fill="#171d1b"/>
      ${a.glasses ? `
        <rect x="22" y="24" width="9" height="7" rx="1.5" fill="none" stroke="#171d1b" stroke-width="2"/>
        <rect x="33" y="24" width="9" height="7" rx="1.5" fill="none" stroke="#171d1b" stroke-width="2"/>
        <line x1="31" y1="27" x2="33" y2="27" stroke="#171d1b" stroke-width="2"/>
      ` : ""}
      <path d="M28 34 Q32 37 36 34" fill="none" stroke="#171d1b" stroke-width="2" stroke-linecap="round"/>
    </svg>
  `;
}

export function getProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      let dirty = false;
      if (!parsed.playerId) {
        parsed.playerId = makeId();
        dirty = true;
      }
      if (!parsed.name || parsed.name === "Backbencher") {
        parsed.name = makeUniqueUsername();
        dirty = true;
      }
      if (dirty) {
        localStorage.setItem(PROFILE_KEY, JSON.stringify(parsed));
      }
      return { trophies: 0, avatar: 0, ...parsed };
    }
  } catch {}
  const fresh = {
    playerId: makeId(),
    name: makeUniqueUsername(),
    trophies: 0,
    avatar: Math.floor(Math.random() * AVATARS.length)
  };
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(fresh));
  } catch {}
  return fresh;
}

export function saveProfile(partial) {
  const next = { ...getProfile(), ...partial };
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function recordWin() {
  const p = getProfile();
  return saveProfile({ trophies: (p.trophies || 0) + 1 });
}

export function getRankTitle(trophies) {
  if (trophies >= 25) return "Mohalla Captain";
  if (trophies >= 10) return "Recess Champion";
  if (trophies >= 3) return "Bench Striker";
  return "New Admission";
}

export function connectPresence(onCount) {
  const proto = location.protocol === "https:" ? "wss" : "ws";
  let ws = null;
  let closed = false;

  const connect = () => {
    if (closed) return;
    ws = new WebSocket(`${proto}://${location.host}/ws/presence`);
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === "ONLINE_COUNT") onCount(msg.online);
      } catch {}
    };
    ws.onclose = () => {
      if (!closed) setTimeout(connect, 4000);
    };
  };

  connect();
  return () => {
    closed = true;
    try { ws?.close(); } catch {}
  };
}
