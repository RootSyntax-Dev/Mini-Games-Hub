(function (global) {
  "use strict";

  const AVATARS = [
    {
      id: "ninja",
      label: "Cool Ninja",
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="32" fill="#181c28"/><circle cx="32" cy="33" r="19" fill="#0d1017"/><path d="M14 27h36v8H14z" fill="#e11d48"/><path d="M47 29l9-5-2 7z" fill="#e11d48"/><rect x="19" y="29" width="26" height="8" rx="4" fill="#f3f5f8"/><rect x="24" y="31" width="5" height="4" rx="1.5" fill="#0b0d12"/><rect x="35" y="31" width="5" height="4" rx="1.5" fill="#0b0d12"/></svg>`,
    },
    {
      id: "cat",
      label: "Space Cat",
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="32" fill="#171f2e"/><circle cx="32" cy="33" r="22" stroke="#38bdf8" stroke-width="2.5" fill="#0f1522"/><polygon points="20,25 22,13 29,21" fill="#fb923c"/><polygon points="44,25 42,13 35,21" fill="#fb923c"/><circle cx="32" cy="34" r="14" fill="#fb923c"/><circle cx="26" cy="32" r="3.4" fill="#fff"/><circle cx="38" cy="32" r="3.4" fill="#fff"/><circle cx="25" cy="32" r="1.7" fill="#0b0d12"/><circle cx="39" cy="33" r="1.7" fill="#0b0d12"/><polygon points="32,36 29.5,39 34.5,39" fill="#e11d48"/><path d="M16 36h6M42 36h6" stroke="#fed7aa" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    },
    {
      id: "wizard",
      label: "Pixel Wizard",
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="32" fill="#1c162d"/><path d="M32 9l15 22H17z" fill="#6366f1"/><rect x="13" y="29" width="38" height="5" rx="2.5" fill="#eab308"/><circle cx="32" cy="40" r="11" fill="#f3f5f8"/><rect x="26" y="37" width="4" height="4" fill="#0b0d12"/><rect x="34" y="37" width="4" height="4" fill="#0b0d12"/><path d="M22 45l10 10 10-10H22Z" fill="#cbd5e1"/><polygon points="32,16 34,21 39,21 35,24 36,28 32,25 28,28 29,24 25,21 30,21" fill="#fde047"/></svg>`,
    },
    {
      id: "skull",
      label: "Cyber Skull",
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="32" fill="#1d141d"/><path d="M18 32a14 14 0 1 1 28 0v8l-5 8H23l-5-8v-8Z" fill="#f3f5f8"/><rect x="19" y="26" width="26" height="8" rx="3" fill="#e11d48"/><path d="M22 28h8M34 28h8" stroke="#fecdd3" stroke-width="2" stroke-linecap="round"/><path d="M27 42v5M32 42v5M37 42v5" stroke="#0b0d12" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    },
    {
      id: "duck",
      label: "Gamer Duck",
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="32" fill="#162229"/><circle cx="32" cy="35" r="16" fill="#facc15"/><path d="M15 32a17 17 0 0 1 34 0" stroke="#e11d48" stroke-width="4" fill="none"/><rect x="12" y="29" width="6" height="12" rx="3" fill="#e11d48"/><rect x="46" y="29" width="6" height="12" rx="3" fill="#e11d48"/><circle cx="26" cy="32" r="2.5" fill="#0b0d12"/><circle cx="38" cy="32" r="2.5" fill="#0b0d12"/><ellipse cx="32" cy="40" rx="9" ry="4.5" fill="#f97316"/></svg>`,
    },
    {
      id: "alien",
      label: "Alien Boss",
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="32" fill="#11221b"/><path d="M32 10v9" stroke="#4ade80" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="10" r="3.5" fill="#e11d48"/><ellipse cx="32" cy="36" rx="16" ry="17" fill="#22c55e"/><ellipse cx="24" cy="33" rx="3.5" ry="5" fill="#0b0d12"/><ellipse cx="40" cy="33" rx="3.5" ry="5" fill="#0b0d12"/><circle cx="32" cy="27" r="2.6" fill="#0b0d12"/><path d="M26 44q6 4 12 0" stroke="#0b0d12" stroke-width="2.5" stroke-linecap="round"/></svg>`,
    },
    {
      id: "robot",
      label: "Glitch Bot",
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="32" fill="#141b29"/><path d="M32 10l4 7h-5l3 5" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="16" y="21" width="32" height="26" rx="7" fill="#232b3e" stroke="#38bdf8" stroke-width="2.2"/><rect x="21" y="26" width="22" height="10" rx="3" fill="#0b0d12"/><rect x="24" y="29" width="5" height="4" fill="#38bdf8"/><rect x="35" y="29" width="5" height="4" fill="#e11d48"/><path d="M24 41h16" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/></svg>`,
    },
    {
      id: "panda",
      label: "Chill Panda",
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="32" fill="#17211d"/><circle cx="19" cy="20" r="6" fill="#0b0d12"/><circle cx="45" cy="20" r="6" fill="#0b0d12"/><circle cx="32" cy="35" r="17" fill="#f8fafc"/><rect x="18" y="28" width="12" height="8" rx="3" fill="#e11d48"/><rect x="34" y="28" width="12" height="8" rx="3" fill="#e11d48"/><path d="M30 31h4" stroke="#e11d48" stroke-width="2.5"/><ellipse cx="32" cy="39" rx="3" ry="2" fill="#0b0d12"/><path d="M28 43q4 3 8 0" stroke="#0b0d12" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    },
    {
      id: "fox",
      label: "Pirate Fox",
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="32" fill="#231915"/><polygon points="15,32 19,14 30,23" fill="#f97316"/><polygon points="49,32 45,14 34,23" fill="#f97316"/><path d="M16 32l16 19 16-19-8-10H24z" fill="#fb923c"/><path d="M20 26l24 6" stroke="#0b0d12" stroke-width="2.5"/><circle cx="25" cy="31" r="4" fill="#0b0d12"/><circle cx="39" cy="32" r="2.4" fill="#0b0d12"/><circle cx="32" cy="45" r="2.5" fill="#0b0d12"/></svg>`,
    },
    {
      id: "taco",
      label: "Taco King",
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="32" fill="#241c13"/><path d="M21 25l3-10 8 6 8-6 3 10H21Z" fill="#eab308" stroke="#fde047" stroke-width="1.5"/><path d="M13 44a19 17 0 0 1 38 0H13Z" fill="#f59e0b"/><path d="M18 40q5-6 10 0t10 0 8 0" stroke="#22c55e" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="27" cy="39" r="2.2" fill="#e11d48"/><circle cx="37" cy="39" r="2.2" fill="#e11d48"/><circle cx="26" cy="43" r="1.5" fill="#0b0d12"/><circle cx="38" cy="43" r="1.5" fill="#0b0d12"/></svg>`,
    },
    {
      id: "ghost",
      label: "Ghost Hacker",
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="32" fill="#181526"/><path d="M18 49V31a14 14 0 0 1 28 0v18l-5.5-4-4.5 4-4-4-4 4-4.5-4L18 49Z" fill="#a855f7"/><rect x="22" y="28" width="20" height="7" rx="3.5" fill="#0b0d12"/><circle cx="27" cy="31.5" r="2" fill="#22d3ee"/><circle cx="37" cy="31.5" r="2" fill="#22d3ee"/></svg>`,
    },
    {
      id: "dragon",
      label: "Crimson Dragon",
      svg: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="32" fill="#221218"/><polygon points="20,24 14,10 27,19" fill="#eab308"/><polygon points="44,24 50,10 37,19" fill="#eab308"/><rect x="17" y="20" width="30" height="26" rx="11" fill="#e11d48"/><polygon points="24,31 30,33 24,35" fill="#fde047"/><polygon points="40,31 34,33 40,35" fill="#fde047"/><path d="M25 41h14" stroke="#fda4af" stroke-width="2.5" stroke-linecap="round"/></svg>`,
    },
  ];

  const LEGACY_MAP = {
    knight: "ninja",
    cyber: "robot",
    zen: "panda",
    crown: "taco",
    ghost: "ghost",
    ember: "dragon",
  };

  const BADGE_SVGS = {
    trophy: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9H4a2 2 0 0 1-2-2V5h4m12 4h2a2 2 0 0 0 2-2V5h-4M6 5h12v6a6 6 0 0 1-12 0V5Zm6 12v4m-4 0h8"/></svg>`,
    spark: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8Z"/></svg>`,
    brain: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9 12h6m-3-3v6"/></svg>`,
    cards: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="5" width="11" height="14" rx="2"/><path d="M9 5V3h9a2 2 0 0 1 2 2v12h-3"/></svg>`,
    bolt: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9"/></svg>`,
    star: `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><polygon points="12 2 15 8.5 22 9.3 17 14 18.5 21 12 17.5 5.5 21 7 14 2 9.3 9 8.5"/></svg>`,
    compass: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><polygon points="15 9 13 13 9 15 11 11"/></svg>`,
    medal: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="14" r="6"/><path d="M9 3h6l-1 5h-4L9 3Z"/></svg>`,
    crown: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 18h18L19 7l-4 5-3-6-3 6-4-5-2 11Z"/></svg>`,
    flame: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2s6 5 6 11a6 6 0 1 1-12 0c0-3 2-6 3-7 0 2 1 3 3 3-1-2 0-7 0-7Z"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/></svg>`,
    gem: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="6 4 18 4 22 10 12 21 2 10"/></svg>`,
  };

  function getAvatarSvg(id) {
    const resolved = LEGACY_MAP[id] || id;
    const found = AVATARS.find((a) => a.id === resolved) || AVATARS[0];
    return found.svg;
  }

  function renderAvatarHtml(id, customAvatarUrl, altText) {
    if (typeof customAvatarUrl === "string" && customAvatarUrl.startsWith("data:image/")) {
      const safeAlt = String(altText || "Player avatar").replace(/"/g, "&quot;");
      return `<img class="avatar-custom-img" src="${customAvatarUrl}" alt="${safeAlt}" />`;
    }
    return getAvatarSvg(id);
  }

  function getBadgeSvg(key) {
    return BADGE_SVGS[key] || BADGE_SVGS.trophy;
  }

  const SOUND_ON_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>`;
  const SOUND_OFF_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`;

  global.ArcadeIcons = {
    AVATARS,
    getAvatarSvg,
    renderAvatarHtml,
    getBadgeSvg,
    SOUND_ON_SVG,
    SOUND_OFF_SVG,
  };
})(window);
