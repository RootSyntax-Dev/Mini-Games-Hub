(function (global) {
  "use strict";

  const AVATARS = [
    { id: "knight", label: "Pilot", svg: `<svg viewBox="0 0 36 36" fill="none"><rect width="36" height="36" rx="10" fill="#1b202c"/><path d="M9 19a9 9 0 0 1 18 0v4H9v-4Z" fill="#e11d48"/><rect x="12" y="15" width="12" height="5" rx="2.5" fill="#f3f5f8"/></svg>` },
    { id: "cyber", label: "Nexus", svg: `<svg viewBox="0 0 36 36" fill="none"><rect width="36" height="36" rx="10" fill="#1b202c"/><polygon points="18,7 28,18 18,29 8,18" stroke="#38bdf8" stroke-width="2.5" fill="#0f172a"/><circle cx="18" cy="18" r="4" fill="#38bdf8"/></svg>` },
    { id: "zen", label: "Nova", svg: `<svg viewBox="0 0 36 36" fill="none"><rect width="36" height="36" rx="10" fill="#1b202c"/><circle cx="18" cy="18" r="9" stroke="#22c55e" stroke-width="2.5"/><circle cx="18" cy="18" r="4" fill="#22c55e"/></svg>` },
    { id: "crown", label: "Ace", svg: `<svg viewBox="0 0 36 36" fill="none"><rect width="36" height="36" rx="10" fill="#1b202c"/><path d="M9 24l2-10 7 5 7-5 2 10H9Z" fill="#eab308"/></svg>` },
    { id: "ghost", label: "Pixel", svg: `<svg viewBox="0 0 36 36" fill="none"><rect width="36" height="36" rx="10" fill="#1b202c"/><path d="M11 26V16a7 7 0 0 1 14 0v10l-3.5-2.5L18 26l-3.5-2.5L11 26Z" fill="#a855f7"/><circle cx="15" cy="16" r="1.5" fill="#fff"/><circle cx="21" cy="16" r="1.5" fill="#fff"/></svg>` },
    { id: "ember", label: "Spark", svg: `<svg viewBox="0 0 36 36" fill="none"><rect width="36" height="36" rx="10" fill="#1b202c"/><path d="M18 7l3 8 8 3-8 3-3 8-3-8-8-3 8-3 3-8Z" fill="#f97316"/></svg>` },
  ];

  const BADGE_SVGS = {
    trophy: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9H4a2 2 0 0 1-2-2V5h4m12 4h2a2 2 0 0 0 2-2V5h-4M6 5h12v6a6 6 0 0 1-12 0V5Zm6 12v4m-4 0h8"/></svg>`,
    spark: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8Z"/></svg>`,
    brain: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9 12h6m-3-3v6"/></svg>`,
    cards: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="5" width="11" height="14" rx="2"/><path d="M9 5V3h9a2 2 0 0 1 2 2v12h-3"/></svg>`,
    bolt: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9"/></svg>`,
    star: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><polygon points="12 2 15 8.5 22 9.3 17 14 18.5 21 12 17.5 5.5 21 7 14 2 9.3 9 8.5"/></svg>`,
    compass: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><polygon points="15 9 13 13 9 15 11 11"/></svg>`,
    medal: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="14" r="6"/><path d="M9 3h6l-1 5h-4L9 3Z"/></svg>`,
    crown: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 18h18L19 7l-4 5-3-6-3 6-4-5-2 11Z"/></svg>`,
    flame: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2s6 5 6 11a6 6 0 1 1-12 0c0-3 2-6 3-7 0 2 1 3 3 3-1-2 0-7 0-7Z"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/></svg>`,
    gem: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><polygon points="6 4 18 4 22 10 12 21 2 10"/></svg>`,
  };

  function getAvatarSvg(id) {
    const found = AVATARS.find((a) => a.id === id) || AVATARS[0];
    return found.svg;
  }

  function getBadgeSvg(key) {
    return BADGE_SVGS[key] || BADGE_SVGS.trophy;
  }

  global.ArcadeIcons = {
    AVATARS,
    getAvatarSvg,
    getBadgeSvg,
  };
})(window);
