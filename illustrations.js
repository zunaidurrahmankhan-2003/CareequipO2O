'use strict';
/**
 * illustrations.js  -  PRODUCT PICTURES (drawn in code)
 * Each equipment type has a small SVG drawing. seed.js writes them to public/uploads/seed-N.svg.
 * They are placeholders you can replace any time in Admin > Products & images
 * (upload a photo, or paste an image link).
 */
const W = '#f7fbfd';      // device white
const G1 = '#dfe9ef';     // light grey
const G2 = '#b9c9d3';     // mid grey
const D = '#2b3a48';      // dark grey (wheels, trim)
const NAVY = '#0f2a47';
const TEAL = '#0e8f8a';
const AQ = '#7be3d8';
const CORAL = '#ff6b57';
const GLASS = '#d9f0ff';

const wheel = (cx, cy, r = 14) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${D}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.42}" fill="${G1}"/>`;

/* ---------- one drawing per type (each returns SVG markup inside a 600 x 450 canvas) ---------- */
const drawings = {
  concentrator: (flow = '5 L/min') => `
    <rect x="245" y="96" width="110" height="34" rx="17" fill="${G1}"/>
    <rect x="205" y="118" width="190" height="228" rx="24" fill="${W}"/>
    <rect x="205" y="118" width="190" height="228" rx="24" fill="none" stroke="${G2}" stroke-width="3"/>
    <rect x="225" y="140" width="150" height="74" rx="12" fill="${NAVY}"/>
    <text x="300" y="190" font-size="30" font-weight="700" fill="${AQ}" text-anchor="middle" font-family="Arial,sans-serif">${flow}</text>
    <circle cx="238" cy="152" r="4" fill="#3ddc84"/><circle cx="252" cy="152" r="4" fill="${G2}"/>
    <circle cx="345" cy="238" r="13" fill="${G1}" stroke="${G2}" stroke-width="3"/><line x1="345" y1="238" x2="352" y2="230" stroke="${D}" stroke-width="3" stroke-linecap="round"/>
    <path d="M230 262h140M230 282h140M230 302h140M230 322h140" stroke="${G1}" stroke-width="7" stroke-linecap="round"/>
    ${wheel(240, 358)}${wheel(360, 358)}
    <path d="M395 190 C470 190 480 270 440 306 C410 332 450 350 480 326" fill="none" stroke="${AQ}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="480" cy="326" r="7" fill="${AQ}"/>`,

  bed: (electric) => `
    <rect x="122" y="205" width="14" height="140" rx="7" fill="${D}"/>
    <rect x="466" y="248" width="14" height="97" rx="7" fill="${D}"/>
    <rect x="150" y="318" width="310" height="20" rx="8" fill="#5d7080"/>
    <rect x="178" y="336" width="14" height="22" fill="#5d7080"/><rect x="418" y="336" width="14" height="22" fill="#5d7080"/>
    ${wheel(185, 366, 12)}${wheel(425, 366, 12)}
    <line x1="248" y1="284" x2="172" y2="236" stroke="${G2}" stroke-width="42" stroke-linecap="round"/>
    <line x1="248" y1="284" x2="172" y2="236" stroke="${W}" stroke-width="36" stroke-linecap="round"/>
    <rect x="236" y="266" width="214" height="40" rx="16" fill="${G2}"/>
    <rect x="236" y="262" width="214" height="38" rx="16" fill="${W}"/>
    <rect x="300" y="268" width="140" height="26" rx="10" fill="${AQ}" opacity=".92"/>
    <ellipse cx="190" cy="240" rx="27" ry="12" fill="${G1}" transform="rotate(-33 190 240)"/>
    <rect x="258" y="222" width="176" height="16" rx="8" fill="${G2}"/>
    <rect x="276" y="236" width="8" height="30" rx="4" fill="${G2}"/><rect x="410" y="236" width="8" height="30" rx="4" fill="${G2}"/>
    ${electric
      ? `<path d="M452 312 C486 316 492 340 488 352" fill="none" stroke="${D}" stroke-width="4" stroke-linecap="round"/>
         <rect x="474" y="350" width="26" height="36" rx="8" fill="${NAVY}"/><circle cx="487" cy="362" r="5" fill="${AQ}"/><circle cx="487" cy="376" r="5" fill="${CORAL}"/>`
      : `<line x1="452" y1="330" x2="508" y2="360" stroke="${D}" stroke-width="7" stroke-linecap="round"/>
         <circle cx="510" cy="361" r="11" fill="${CORAL}"/>`}`,

  cpap: (bipap) => `
    <rect x="165" y="${bipap ? 232 : 250}" width="180" height="${bipap ? 113 : 95}" rx="18" fill="${W}" stroke="${G2}" stroke-width="3"/>
    <rect x="186" y="${bipap ? 252 : 268}" width="${bipap ? 100 : 92}" height="${bipap ? 52 : 36}" rx="9" fill="${NAVY}"/>
    ${bipap
      ? `<path d="M194 288 q10 -26 20 0 t20 0 t20 0 t20 0" fill="none" stroke="${AQ}" stroke-width="3"/><text x="196" y="270" font-size="12" font-weight="700" fill="#fff" font-family="Arial,sans-serif">BiPAP S/T</text>`
      : `<text x="232" y="292" font-size="18" font-weight="700" fill="${AQ}" text-anchor="middle" font-family="Arial,sans-serif">CPAP</text>`}
    <circle cx="312" cy="${bipap ? 272 : 285}" r="14" fill="${G1}" stroke="${G2}" stroke-width="3"/><circle cx="312" cy="${bipap ? 272 : 285}" r="4" fill="${D}"/>
    ${bipap ? `<circle cx="312" cy="318" r="9" fill="${G1}" stroke="${G2}" stroke-width="3"/>` : ''}
    <rect x="348" y="262" width="64" height="83" rx="14" fill="${GLASS}" stroke="#fff" stroke-width="4"/>
    <rect x="352" y="300" width="56" height="41" rx="10" fill="#7fc8ff"/>
    <rect x="344" y="252" width="72" height="16" rx="8" fill="${D}"/>
    <path d="M412 296 C480 292 486 214 432 186" fill="none" stroke="#e8f1f6" stroke-width="13" stroke-linecap="round"/>
    <path d="M412 296 C480 292 486 214 432 186" fill="none" stroke="${G2}" stroke-width="2" stroke-dasharray="3 9" stroke-linecap="round"/>
    <path d="M322 150 q32 -44 64 0 q-6 44 -32 48 q-26 -4 -32 -48z" fill="${W}" stroke="${G2}" stroke-width="3"/>
    <path d="M338 158 q16 -22 32 0 q-3 22 -16 25 q-13 -3 -16 -25z" fill="${GLASS}"/>
    <path d="M322 150 C290 150 280 185 296 214 M386 150 C416 150 426 120 410 96" fill="none" stroke="${AQ}" stroke-width="7" stroke-linecap="round" opacity=".9"/>`,

  monitor: () => `
    <rect x="150" y="82" width="300" height="214" rx="20" fill="#1b2a38"/>
    <rect x="166" y="98" width="268" height="182" rx="9" fill="#06111b"/>
    <path d="M176 150h24l6-22 9 44 6-22h32l6-22 9 44 6-22h28l6-22 9 44" fill="none" stroke="#3ddc84" stroke-width="3" stroke-linejoin="round"/>
    <path d="M176 218 q15 -34 30 0 t30 0 t30 0 t30 0 t30 0" fill="none" stroke="#4cc9f0" stroke-width="3"/>
    <path d="M176 258 q10 -10 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#fff" stroke-width="2" opacity=".75"/>
    <text x="352" y="124" font-size="11" fill="#3ddc84" font-family="Arial,sans-serif" font-weight="700">HR</text>
    <text x="350" y="158" font-size="36" font-weight="700" fill="#3ddc84" font-family="Arial,sans-serif">72</text>
    <text x="352" y="190" font-size="11" fill="#4cc9f0" font-family="Arial,sans-serif" font-weight="700">SpO₂</text>
    <text x="350" y="222" font-size="34" font-weight="700" fill="#4cc9f0" font-family="Arial,sans-serif">98</text>
    <text x="350" y="262" font-size="20" font-weight="700" fill="${CORAL}" font-family="Arial,sans-serif">120/80</text>
    <rect x="270" y="62" width="60" height="22" rx="11" fill="${G1}"/>
    <rect x="290" y="296" width="20" height="52" fill="#5d7080"/>
    <rect x="205" y="344" width="190" height="16" rx="8" fill="${D}"/>
    ${wheel(222, 370, 10)}${wheel(378, 370, 10)}`,

  oximeter: () => `
    <g transform="rotate(-9 300 240)">
      <path d="M226 202 C206 118 394 118 374 202" fill="none" stroke="#fff" stroke-width="5" opacity=".75" stroke-linecap="round"/>
      <rect x="176" y="198" width="248" height="74" rx="34" fill="${W}" stroke="${G2}" stroke-width="3"/>
      <rect x="214" y="210" width="118" height="46" rx="10" fill="#06111b"/>
      <text x="248" y="246" font-size="32" font-weight="700" fill="#3ddc84" text-anchor="middle" font-family="Arial,sans-serif">98</text>
      <text x="296" y="230" font-size="11" fill="#4cc9f0" font-family="Arial,sans-serif" font-weight="700">%SpO₂</text>
      <text x="296" y="248" font-size="11" fill="${CORAL}" font-family="Arial,sans-serif" font-weight="700">♥ 72</text>
      <circle cx="378" cy="234" r="14" fill="${CORAL}"/>
      <rect x="190" y="268" width="220" height="40" rx="20" fill="${G1}" stroke="${G2}" stroke-width="3"/>
      <rect x="226" y="276" width="148" height="20" rx="10" fill="${G2}"/>
    </g>`,

  wheelchair: () => {
    const spokes = Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4;
      return `<line x1="${280 + Math.cos(a) * 9}" y1="${295 + Math.sin(a) * 9}" x2="${280 + Math.cos(a) * 60}" y2="${295 + Math.sin(a) * 60}" stroke="${G2}" stroke-width="2"/>`;
    }).join('');
    return `
    <rect x="236" y="130" width="14" height="108" rx="7" fill="${G1}"/>
    <rect x="198" y="124" width="62" height="14" rx="7" fill="${D}"/>
    <rect x="240" y="148" width="22" height="86" rx="10" fill="${TEAL}"/>
    <rect x="248" y="226" width="140" height="20" rx="9" fill="${TEAL}"/>
    <rect x="270" y="186" width="106" height="12" rx="6" fill="${G1}"/>
    <rect x="350" y="194" width="10" height="36" rx="5" fill="${G1}"/>
    <line x1="388" y1="244" x2="446" y2="322" stroke="${G1}" stroke-width="11" stroke-linecap="round"/>
    <rect x="426" y="318" width="52" height="11" rx="5" fill="${D}"/>
    <line x1="384" y1="246" x2="408" y2="332" stroke="${G1}" stroke-width="9" stroke-linecap="round"/>
    <circle cx="410" cy="349" r="20" fill="${D}"/><circle cx="410" cy="349" r="8" fill="${G1}"/>
    <line x1="262" y1="246" x2="262" y2="296" stroke="${G1}" stroke-width="9" stroke-linecap="round"/>
    <circle cx="280" cy="295" r="72" fill="none" stroke="${D}" stroke-width="9"/>
    <circle cx="280" cy="295" r="60" fill="none" stroke="${G2}" stroke-width="3"/>
    ${spokes}
    <circle cx="280" cy="295" r="10" fill="${D}"/>`;
  },

  rollator: () => `
    <line x1="208" y1="152" x2="190" y2="344" stroke="${G1}" stroke-width="11" stroke-linecap="round"/>
    <line x1="392" y1="152" x2="410" y2="344" stroke="${G1}" stroke-width="11" stroke-linecap="round"/>
    <rect x="164" y="136" width="78" height="16" rx="8" fill="${D}"/><rect x="358" y="136" width="78" height="16" rx="8" fill="${D}"/>
    <rect x="236" y="148" width="6" height="40" rx="3" fill="${CORAL}"/><rect x="358" y="148" width="6" height="40" rx="3" fill="${CORAL}"/>
    <rect x="228" y="274" width="144" height="64" rx="12" fill="none" stroke="${G1}" stroke-width="5"/>
    <path d="M252 274v64M276 274v64M300 274v64M324 274v64M348 274v64M228 306h144" stroke="${G1}" stroke-width="3"/>
    <rect x="198" y="232" width="204" height="24" rx="12" fill="${NAVY}"/>
    <line x1="204" y1="256" x2="228" y2="340" stroke="${G1}" stroke-width="7"/><line x1="396" y1="256" x2="372" y2="340" stroke="${G1}" stroke-width="7"/>
    ${wheel(190, 354, 22)}${wheel(410, 354, 22)}`,

  nebulizer: () => `
    <rect x="190" y="208" width="176" height="26" rx="13" fill="${G1}"/>
    <rect x="178" y="226" width="200" height="112" rx="22" fill="${W}" stroke="${G2}" stroke-width="3"/>
    <circle cx="224" cy="282" r="16" fill="${TEAL}"/><circle cx="224" cy="282" r="6" fill="#fff"/>
    <path d="M272 262h74M272 282h74M272 302h74" stroke="${G1}" stroke-width="7" stroke-linecap="round"/>
    <rect x="388" y="248" width="36" height="46" rx="9" fill="${GLASS}" stroke="#fff" stroke-width="3"/>
    <rect x="392" y="270" width="28" height="20" rx="6" fill="#7fc8ff"/>
    <path d="M378 306 C456 306 482 244 456 204" fill="none" stroke="#e8f1f6" stroke-width="9" stroke-linecap="round"/>
    <path d="M424 166 q32 -46 64 0 q-6 44 -32 48 q-26 -4 -32 -48z" fill="${GLASS}" stroke="#fff" stroke-width="3"/>
    <path d="M424 166 C400 160 396 134 410 118 M488 166 C512 160 516 134 502 118" fill="none" stroke="${AQ}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="456" cy="204" r="7" fill="${W}" stroke="${G2}" stroke-width="2"/>`,

  suction: () => `
    <rect x="252" y="168" width="100" height="26" rx="13" fill="${G1}"/>
    <rect x="190" y="188" width="210" height="156" rx="22" fill="${W}" stroke="${G2}" stroke-width="3"/>
    <circle cx="256" cy="260" r="36" fill="#fff" stroke="${G2}" stroke-width="6"/>
    <path d="M232 280 A30 30 0 0 1 280 280" fill="none" stroke="${G2}" stroke-width="3" stroke-dasharray="2 7"/>
    <line x1="256" y1="260" x2="274" y2="240" stroke="${CORAL}" stroke-width="4" stroke-linecap="round"/><circle cx="256" cy="260" r="5" fill="${D}"/>
    <circle cx="340" cy="238" r="15" fill="${G1}" stroke="${G2}" stroke-width="3"/><line x1="340" y1="238" x2="347" y2="230" stroke="${D}" stroke-width="3" stroke-linecap="round"/>
    <rect x="308" y="292" width="64" height="28" rx="14" fill="${TEAL}"/><circle cx="356" cy="306" r="9" fill="#fff"/>
    <rect x="410" y="212" width="74" height="122" rx="15" fill="${GLASS}" stroke="#fff" stroke-width="4" opacity=".95"/>
    <rect x="414" y="280" width="66" height="50" rx="11" fill="#8fd0f5"/>
    <rect x="404" y="196" width="86" height="24" rx="9" fill="${D}"/>
    <path d="M447 196 C447 130 350 150 336 108" fill="none" stroke="#e8f1f6" stroke-width="9" stroke-linecap="round"/>
    <circle cx="336" cy="104" r="7" fill="${CORAL}"/>`,
};

/** Build one complete picture: coloured background + soft shadow + the device + a caption. */
function illustration(type, c1, c2, label) {
  const draw = {
    concentrator: () => drawings.concentrator(/10\s*L/i.test(String(label)) ? '10 L/min' : '5 L/min'),
    bed_e: () => drawings.bed(true),
    bed_m: () => drawings.bed(false),
    cpap: () => drawings.cpap(false),
    bipap: () => drawings.cpap(true),
    monitor: drawings.monitor,
    oximeter: drawings.oximeter,
    wheelchair: drawings.wheelchair,
    rollator: drawings.rollator,
    nebulizer: drawings.nebulizer,
    suction: drawings.suction,
  }[type] || drawings.monitor;
  const safe = String(label).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450" role="img" aria-label="${safe}">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
<rect width="600" height="450" fill="url(#bg)"/>
<circle cx="500" cy="70" r="130" fill="#fff" opacity=".11"/><circle cx="70" cy="380" r="150" fill="#fff" opacity=".09"/>
<ellipse cx="300" cy="378" rx="190" ry="14" fill="#000" opacity=".2"/>
${draw()}
<text x="300" y="424" font-size="23" fill="#fff" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700">${safe}</text>
</svg>`;
}

module.exports = { illustration };
