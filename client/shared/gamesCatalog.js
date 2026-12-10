export const ZONES = {
  bench: {
    id: "bench",
    code: "ZONE 01",
    name: "Last Bench",
    subtitle: "8 Classroom & Notebook Games",
    atmosphere: "Ruled rough-copy pages, blue ballpoint doodles, and whispered scorecards.",
    accent: "#fde047",
    ink: "#1b4298"
  },
  ground: {
    id: "ground",
    code: "ZONE 02",
    name: "School Ground",
    subtitle: "6 Recess & Maidan Games",
    atmosphere: "Brown kraft cover sheets, chalk boundary lines, and recess sprints.",
    accent: "#bbf7d0",
    ink: "#15803d"
  },
  gully: {
    id: "gully",
    code: "ZONE 03",
    name: "Evening Gully",
    subtitle: "5 Mohalla & Streetlamp Games",
    atmosphere: "Graph-copy grids, streetlamp circles, and post-homework street duels.",
    accent: "#bfdbfe",
    ink: "#1d4ed8"
  }
};

export const GAMES_CATALOG = [
  // --- ZONE 1: LAST BENCH (8 Games) ---
  {
    id: "hand-cricket",
    zone: "bench",
    title: "Hand Cricket",
    tag: "LIVE",
    players: "1P / 2P / Room",
    desc: "Simultaneous 1–6 finger showdown. Same number means OUT.",
    url: "/games/cricket/",
    live: true,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 11V6a2 2 0 0 0-4 0v4M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-5.9-2.4L3.3 16.8a2 2 0 0 1 2.8-2.8L8 16"/></svg>`
  },
  {
    id: "book-cricket",
    zone: "bench",
    title: "Book Cricket",
    tag: "LIVE",
    players: "1P / 2P / Room",
    desc: "Flip random even pages (2–300). Last digit decides runs or OUT.",
    url: "/games/cricket/?mode=book",
    live: true,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`
  },
  {
    id: "pen-fight",
    zone: "bench",
    title: "Pen Fight",
    tag: "SOON",
    players: "1P / 2P / Room",
    desc: "Aim angle and flick power to knock the rival's pen off the bench.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`
  },
  {
    id: "dots-and-boxes",
    zone: "bench",
    title: "Dots & Boxes",
    tag: "SOON",
    players: "1P / 2P / Room",
    desc: "Connect ruled-page dots to claim territory and chain extra turns.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="1"/><line x1="12" y1="4" x2="12" y2="20"/><line x1="4" y1="12" x2="20" y2="12"/></svg>`
  },
  {
    id: "paper-football",
    zone: "bench",
    title: "Paper Football",
    tag: "SOON",
    players: "1P / 2P",
    desc: "Flick a folded paper triangle past eraser and ruler obstacles.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 3 21 19 3 19"/></svg>`
  },
  {
    id: "chopsticks",
    zone: "bench",
    title: "Chopsticks",
    tag: "SOON",
    players: "1P / 2P / Room",
    desc: "Tap hands to add fingers and split evenly to stay alive.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3v10M16 3v10M5 13h14v4a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4v-4z"/></svg>`
  },
  {
    id: "word-chain",
    zone: "bench",
    title: "Word Chain (Atlas)",
    tag: "SOON",
    players: "1P / Room",
    desc: "Name places and words starting with the previous ending letter.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>`
  },
  {
    id: "bingo",
    zone: "bench",
    title: "Bingo (Number Grid)",
    tag: "SOON",
    players: "2–6 Room",
    desc: "Arrange your 5×5 grid and strike five lines before anyone else.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>`
  },

  // --- ZONE 2: SCHOOL GROUND (6 Games) ---
  {
    id: "foot-tag",
    zone: "ground",
    title: "Stop (Foot Tag)",
    tag: "SOON",
    players: "2P / Room",
    desc: "Jump-vector dodge and defender dash duel inside the chalk box.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>`
  },
  {
    id: "oonch-neech",
    zone: "ground",
    title: "Oonch Neech",
    tag: "SOON",
    players: "2–4 Room",
    desc: "Hop between high and low platforms as safe zones flip mid-round.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 18h6v-6h6V6h6"/></svg>`
  },
  {
    id: "barf-paani",
    zone: "ground",
    title: "Barf-Paani",
    tag: "SOON",
    players: "2–6 Room",
    desc: "Freeze tag across the courtyard with speed boosts and rescues.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"/></svg>`
  },
  {
    id: "tippy-tippy-top",
    zone: "ground",
    title: "Tippy Tippy Top",
    tag: "SOON",
    players: "2–4 Room",
    desc: "Sprint to touch the called color tile before the seeker tags you.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>`
  },
  {
    id: "chidiya-udd",
    zone: "ground",
    title: "Chidiya Udd",
    tag: "SOON",
    players: "1P / 2P",
    desc: "Lift your finger only when it flies — survive rapid fake-outs.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12c4-5 8-5 10 0 2-5 6-5 10 0"/></svg>`
  },
  {
    id: "hand-slaps",
    zone: "ground",
    title: "Hand Slaps",
    tag: "SOON",
    players: "1P / 2P",
    desc: "Millisecond reaction duel — slap or pull back before impact.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`
  },

  // --- ZONE 3: EVENING GULLY (5 Games) ---
  {
    id: "gilli-danda",
    zone: "gully",
    title: "Gilli-Danda",
    tag: "SOON",
    players: "1P / High Score",
    desc: "Two-tap timing: pop the wooden gilli up and launch it down the lane.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="20" x2="20" y2="4"/><ellipse cx="7" cy="7" rx="3" ry="1.5" transform="rotate(-45 7 7)"/></svg>`
  },
  {
    id: "five-stones",
    zone: "gully",
    title: "Five Stones (Gitte)",
    tag: "SOON",
    players: "1P / High Score",
    desc: "Toss one pebble up and sweep the ground stones before the catch.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5" r="2"/><circle cx="6" cy="17" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="18" cy="17" r="2"/></svg>`
  },
  {
    id: "tazos",
    zone: "gully",
    title: "Tazos / Beyblade",
    tag: "SOON",
    players: "1P / 2P",
    desc: "Set launch angle and spin RPM in a street-side arena clash.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 9 9M12 21a9 9 0 0 1-9-9"/></svg>`
  },
  {
    id: "dark-room",
    zone: "gully",
    title: "Dark Room",
    tag: "SOON",
    players: "2–4 Room",
    desc: "Narrow flashlight cone and footstep sound-ripple stealth hunt.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`
  },
  {
    id: "aankh-micholi",
    zone: "gully",
    title: "Aankh Micholi",
    tag: "SOON",
    players: "2–4 Room",
    desc: "Blindfolded seeker tracks claps and footsteps by sound waves.",
    url: null,
    live: false,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
  }
];
