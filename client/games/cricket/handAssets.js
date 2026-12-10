export function getHandSVG(value = 0, { cuffColor = "#22c55e", skin = "#f4c29f", shade = "#dfa37b" } = {}) {
  const stroke = "#0f172a";

  // Helper for each of the 4 main fingers (index, middle, ring, pinky)
  const finger = (x, extendedY, h, isUp) => {
    if (isUp) {
      return `
        <rect x="${x}" y="${extendedY}" width="13.5" height="${h}" rx="6.75"
              fill="${skin}" stroke="${stroke}" stroke-width="3" />
        <line x1="${x + 4}" y1="${extendedY + 12}" x2="${x + 9.5}" y2="${extendedY + 12}"
              stroke="${shade}" stroke-width="2" stroke-linecap="round" />
      `;
    }
    // Curled finger knuckle
    return `
      <rect x="${x}" y="53" width="13.5" height="20" rx="6.5"
            fill="${shade}" stroke="${stroke}" stroke-width="3" />
    `;
  };

  // Which fingers are extended for 0 (Fist), 1–5, and 6 (Thumbs Up)
  const up = {
    index:  [1, 2, 3, 4, 5].includes(value),
    middle: [2, 3, 4, 5].includes(value),
    ring:   [3, 4, 5].includes(value),
    pinky:  [4, 5].includes(value),
  };

  let thumbSVG = "";
  if (value === 5) {
    // Open palm: thumb angled outward
    thumbSVG = `
      <path d="M 32 76 L 14 58 C 9 53 15 44 22 48 L 37 60 Z"
            fill="${skin}" stroke="${stroke}" stroke-width="3" stroke-linejoin="round" />
    `;
  } else if (value === 6) {
    // Classic Indian Hand Cricket 6: Thumbs Up!
    thumbSVG = `
      <rect x="22" y="16" width="15" height="44" rx="7.5"
            fill="${skin}" stroke="${stroke}" stroke-width="3" />
      <line x1="26" y1="30" x2="33" y2="30" stroke="${shade}" stroke-width="2" stroke-linecap="round" />
    `;
  } else {
    // Tucked thumb across curled fingers / palm (0, 1, 2, 3, 4)
    thumbSVG = `
      <rect x="24" y="61" width="32" height="14" rx="7"
            transform="rotate(-12 40 68)"
            fill="${skin}" stroke="${stroke}" stroke-width="3" />
    `;
  }

  return `
    <svg viewBox="0 0 120 125" class="hand-svg" aria-label="Hand showing ${value}">
      <!-- Wrist Cuff / Sleeve -->
      <rect x="37" y="96" width="46" height="22" rx="6"
            fill="${cuffColor}" stroke="${stroke}" stroke-width="3" />

      <!-- Palm Base -->
      <rect x="32" y="56" width="59" height="46" rx="16"
            fill="${skin}" stroke="${stroke}" stroke-width="3" />

      <!-- 4 Fingers (Index, Middle, Ring, Pinky) -->
      ${finger(33, 16, 48, up.index)}
      ${finger(48, 10, 54, up.middle)}
      ${finger(63, 15, 49, up.ring)}
      ${finger(78, 25, 40, up.pinky)}

      <!-- Thumb -->
      ${thumbSVG}
    </svg>
  `;
}

