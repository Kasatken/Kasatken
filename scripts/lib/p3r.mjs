// Shared Persona 3 Reload palette and SVG helpers (no dependencies).

export const C = {
  void: '#060c18',
  navy: '#091326',
  deep: '#0d1e3b',
  cyan: '#00D2FF',
  sky: '#38BDF8',
  white: '#FFFFFF',
  violet: '#7C3AED',
};

export const SANS = "'Arial Black','Impact','Segoe UI',Arial,sans-serif";
export const TEXT = "'Segoe UI','Helvetica Neue',Arial,sans-serif";
export const MONO = "ui-monospace,'SF Mono',Menlo,Consolas,monospace";

export const SKEW = -12;
/** Horizontal shift of a point `y` units below the origin of a skewX(-12) group. */
export const skewShift = (y) => +(y * Math.tan((SKEW * Math.PI) / 180)).toFixed(2);

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[ch]);

export const fmt = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : String(n));

/** Wrap content in a translated + skewed group. */
export const skewed = (x, y, inner) => `<g transform="translate(${x} ${y}) skewX(${SKEW})">${inner}</g>`;

/** Parallelogram-ready plate with a hard offset shadow (draw inside a `skewed` group). */
export function plate({ x = 0, y = 0, w, h, fill, stroke, shadow = C.cyan, shadowOpacity = 0.35, offset = 4 }) {
  const strokeAttr = stroke ? ` stroke="${stroke}" stroke-width="2"` : '';
  return (
    `<rect x="${x + offset}" y="${y + offset}" width="${w}" height="${h}" fill="${shadow}" opacity="${shadowOpacity}"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${strokeAttr}/>`
  );
}

/** Standard document wrapper: dark base so the asset reads the same in light and dark GitHub themes. */
export function svgDoc({ width, height, title, desc = '', defs = '', body }) {
  const id = 'a' + Math.abs([...title].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${id}-t">
  <title id="${id}-t">${esc(title)}</title>${desc ? `\n  <desc>${esc(desc)}</desc>` : ''}
  ${defs ? `<defs>${defs}</defs>\n  ` : ''}<rect width="${width}" height="${height}" fill="${C.void}"/>
${body}
</svg>
`;
}

export const bgGradient = (id = 'bg') =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.void}"/><stop offset="0.6" stop-color="${C.navy}"/><stop offset="1" stop-color="${C.deep}"/></linearGradient>`;

export const frame = (w, h, opacity = 0.35) =>
  `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" fill="none" stroke="${C.cyan}" stroke-opacity="${opacity}" stroke-width="2"/>`;
