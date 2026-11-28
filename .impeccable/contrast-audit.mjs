// Contrast audit for the zone seams — mirrors the render math in main.js.
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const toLin = (h) => hex(h).map(lin);
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const contrast = (a, b) => {
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};
const mix = (a, b, p) => a.map((c, i) => c + (b[i] - c) * p);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

const BLACK = toLin("#0C0E0A");
const CREAM = toLin("#F3EEDF");
const CREAM_MUTED = toLin("#8C9480");
const GOLD = toLin("#E5A83C");
const SWAP = 0.16;

const P = {
  hero: { bg: "#12160F", ink: "#F3EEDF", muted: "#939C86", accent: "#E5A83C" },
  impact: { bg: "#231A0B", ink: "#F5EEDA", muted: "#C8B48A", accent: "#EFB23F" },
  work: { bg: "#E7E3D6", ink: "#14160E", muted: "#5B5E4C", accent: "#7C5110" },
  black: { bg: "#0C0E0A", ink: "#F3EEDF", muted: "#8C9480", accent: "#E5A83C" }
};

function palette(z) {
  return { bg: toLin(z.bg), ink: toLin(z.ink), muted: toLin(z.muted), accent: toLin(z.accent) };
}

function render(aRaw, bRaw, p) {
  const a = palette(aRaw), b = palette(bRaw);
  const lightA = lum(a.ink) > 0.35, lightB = lum(b.ink) > 0.35;
  const darkA = lum(a.ink) < 0.25, darkB = lum(b.ink) < 0.25;
  const sameSide = (lightA && lightB) || (darkA && darkB);
  const g = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const bg = mix(a.bg, b.bg, g);
  if (sameSide) {
    return { bg, ink: mix(a.ink, b.ink, p), mode: "wash" };
  }
  const cA = contrast(bg, a.ink), cB = contrast(bg, b.ink), cC = contrast(bg, CREAM);
  let ink = CREAM;
  if (cA >= cB && cA >= cC) ink = a.ink;
  else if (cB >= cC) ink = b.ink;
  return { bg, ink, mode: "crossfade" };
}

function audit(name, zA, zB) {
  let min = Infinity, minP = 0, minMode = "";
  const samples = [];
  for (let i = 0; i <= 1000; i++) {
    const p = i / 1000;
    const s = render(zA, zB, p);
    const c = contrast(s.bg, s.ink);
    if (c < min) { min = c; minP = p; minMode = s.mode; }
    if (i % 100 === 0) samples.push({ p: p.toFixed(2), c: +c.toFixed(2), mode: s.mode });
  }
  return { name, min: +min.toFixed(2), minP, minMode, samples };
}

const results = [
  audit("hero→impact (same family)", P.hero, P.impact),
  audit("impact→work (ink flip)", P.impact, P.work),
  audit("work→blackout (ink flip)", P.work, P.black)
];

for (const r of results) {
  console.log(`\n${r.name}: min contrast ${r.min}:1 at p=${r.minP} (${r.minMode})`);
  console.log("  " + r.samples.map((s) => `p${s.p}:${s.c}`).join("  "));
}

const below = [];
for (const [name, a, b] of [["impact→work", P.impact, P.work], ["work→blackout", P.work, P.black]]) {
  for (let i = 0; i <= 1000; i++) {
    const p = i / 1000;
    const s = render(a, b, p);
    const c = contrast(s.bg, s.ink);
    if (c < 4.5) below.push({ seam: name, p: +p.toFixed(3), c: +c.toFixed(2), mode: s.mode });
  }
}
console.log(`\nSamples below 4.5:1 across both flipping seams: ${below.length} of 2002`);
if (below.length) {
  const pMin = Math.min(...below.map((x) => x.p));
  const pMax = Math.max(...below.map((x) => x.p));
  console.log(`  window p=${pMin}…${pMax} (inside the blackout cue), worst ${below.reduce((m, x) => Math.min(m, x.c), 99)}:1`);
}
