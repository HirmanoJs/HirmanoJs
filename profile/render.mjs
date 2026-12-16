// Draws every card twice (dark and light) into profile/cards/ and writes README.md.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';

const here = new URL('.', import.meta.url);
const read = f => JSON.parse(readFileSync(new URL(f, here)));
const cfg = read('config.json'), logo = read('logo.json'), gh = read('data/github.json');
mkdirSync(new URL('cards/', here), { recursive: true });
const req = createRequire(import.meta.url);
const fontFile = w => readFileSync(req.resolve(`@fontsource/jetbrains-mono/files/jetbrains-mono-latin-${w}-normal.woff2`));
const fonts = { 400: fontFile(400), 700: fontFile(700) };

const THEMES = {
  dark: { bg: '#0E0F12', border: '#2A2C33', text: '#F5F5F5', sub: '#9296A0', sq: ['#1B1D22', '#3B3E46', '#6C707A', '#AEB2BB', '#F5F5F5'],
    logo: ['#9EA2AB', '#B3B6BE', '#C6C9CF', '#D6D8DD', '#E4E6E9', '#EFF0F2', '#FFFFFF'] },
  light: { bg: '#FAFAFA', border: '#DADCE0', text: '#15161A', sub: '#636770', sq: ['#E8E9EC', '#C6C8CE', '#92959E', '#555861', '#15161A'],
    logo: ['#6A6D76', '#575A62', '#464951', '#373940', '#2A2C32', '#1F2025', '#121317'] },
};
const T = 14; // seconds per loop
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f = n => +n.toFixed(2);
// Small seeded random, so a card only changes when its data does.
const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

const CSS = `text{font-family:JBM,ui-monospace,monospace}.b{font-weight:700}
.p,.o,.d,.r{animation-duration:${T}s;animation-iteration-count:infinite;animation-fill-mode:both;transform-box:fill-box;transform-origin:center}
.p{animation-name:p}.o{animation-name:o}.d{animation-name:d}.r{animation-name:r}
@keyframes p{0%{opacity:0;transform:scale(.2)}2.5%{opacity:1;transform:scale(1.15)}4%,86%{opacity:1;transform:none}89%,100%{opacity:0;transform:scale(.2)}}
@keyframes o{0%{opacity:0}4%,86%{opacity:1}89%,100%{opacity:0}}
@keyframes d{0%{opacity:0;transform:translateY(-60px)}3%{opacity:1;transform:translateY(3px)}4%,86%{opacity:1;transform:none}89%,100%{opacity:0;transform:none}}
@keyframes r{0%{opacity:0;transform:scaleX(0)}4%,86%{opacity:1;transform:none}89%,100%{opacity:0;transform:scaleX(0)}}
@keyframes line{0%{transform:scaleY(0)}12%,86%{transform:none}89%,100%{transform:scaleY(0)}}
@keyframes sweep{0%,27%{transform:translateX(0);opacity:1}38%{transform:translateX(1100px);opacity:1}39%,100%{transform:translateX(1100px);opacity:0}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.sw{display:none}}`;

const rect = (x, y, s, fill, cls = '', delay = 0, r = s * .22) =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(s)}" height="${f(s)}" rx="${f(r)}" fill="${fill}"${cls ? ` class="${cls}" style="animation-delay:${f(delay)}s"` : ''}/>`;
const text = (x, y, s, size, fill, { b, anchor, delay, cls = 'o' } = {}) =>
  `<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${fill}"${anchor ? ` text-anchor="${anchor}"` : ''} class="${b ? 'b ' : ''}${delay == null ? '' : cls}"${delay == null ? '' : ` style="animation-delay:${f(delay)}s"`}>${esc(s)}</text>`;
const title = (t, name, cmd, x = 40) => rect(x, 34, 14, t.text) + text(x + 28, 48, name, 22, t.text, { b: 1 }) + text(x + 40 + name.length * 13.2, 48, cmd, 20, t.sub);

// ---------- numbers ----------
const days = gh.days;
const fmt = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
let best = { len: 0, start: 0 }, run = 0;
days.forEach((d, i) => { run = d.count ? run + 1 : 0; if (run > best.len) best = { len: run, start: i - run + 1 }; });
let cur = 0, e = days.length - 1;
if (!days[e].count) e--; // today isn't over yet
for (let i = e; i >= 0 && days[i].count; i--) cur++;
const groupMax = key => { const m = {}; days.forEach((d, i) => { const k = key(d, i); m[k] = (m[k] || 0) + d.count; }); return Math.max(...Object.values(m)); };
const stats = [
  ['total', gh.total], ['best month', groupMax(d => d.date.slice(0, 7))], ['best week', groupMax((d, i) => Math.floor(i / 7))],
  ['best day', Math.max(...days.map(d => d.count))], ['active days', days.filter(d => d.count).length],
];

// ---------- 5x7 pixel font ----------
const G = { A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111', D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000', G: '01111 10000 10000 10011 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '11111 00100 00100 00100 00100 00100 11111', J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111', M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001', Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111' };

// ---------- cards: each returns [width, height, body, alt] ----------
const cards = {
  header(t) {
    let s = '';
    const P = 8.5, S = 7, X = 40, Y = 40, bands = {};
    logo.forEach((row, y) => [...row].forEach((c, x) => {
      // light falls from the top left, with a little grain
      const grain = ((x * 7919 + y * 104729) % 17) / 17;
      const shade = Math.max(0, Math.min(6, Math.round(6.4 - (x * .5 + y) / 11 + grain * 1.6 - .8)));
      const fill = c === '#' ? t.logo[shade] : t.sq[0];
      const k = Math.floor((x + y) / 2);
      ((bands[k] ??= {})[fill] ??= []).push(`M${f(X + x * P + 1.5)} ${f(Y + y * P)}h${S - 3}q1.5 0 1.5 1.5v${S - 3}q0 1.5-1.5 1.5h-${S - 3}q-1.5 0-1.5-1.5v-${S - 3}q0-1.5 1.5-1.5z`);
    }));
    for (const [k, fills] of Object.entries(bands)) {
      s += `<g class="o" style="animation-delay:${f(k * .05)}s">` + Object.entries(fills).map(([c, d]) => `<path fill="${c}" d="${d.join('')}"/>`).join('') + '</g>';
    }
    const name = cfg.name.toUpperCase(), cols = 45, rows = 11, p = 18, q = 14.5, gx = 430, gy = 60;
    const off = Math.floor((cols - (name.length * 6 - 1)) / 2), lit = new Set();
    [...name].forEach((ch, i) => (G[ch] ?? '').split(' ').forEach((r, y) => [...r].forEach((b, x) => b === '1' && lit.add(`${off + i * 6 + x},${y + 2}`))));
    const rand = rng(7); let over = '', clip = '', base = '', noise = '';
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
      const px = gx + x * p, py = gy + y * p, r = rand();
      base += rect(px, py, q, t.sq[0]);
      if (lit.has(`${x},${y}`)) {
        over += rect(px, py, q, t.sq[4], 'p', 1.4 + x * .045);
        clip += rect(px, py, q, '#fff');
      }
      if (r > .62) noise += rect(px, py, q, t.sq[r > .93 ? 3 : r > .8 ? 2 : 1], 'n', .1 + rand() * .7);
    }
    s += `<style>.n{opacity:0;animation:n ${T}s infinite both}@keyframes n{0%{opacity:0}3%,12%{opacity:1}22%,100%{opacity:0}}</style>`;
    s += base + noise + over + `<defs><clipPath id="c">${clip}</clipPath><linearGradient id="g"><stop offset="0" stop-color="${t.bg}" stop-opacity="0"/><stop offset=".5" stop-color="${t.bg}" stop-opacity=".7"/><stop offset="1" stop-color="${t.bg}" stop-opacity="0"/></linearGradient></defs>`;
    s += `<g clip-path="url(#c)"><rect class="sw" x="${gx - 190}" y="${gy}" width="180" height="${rows * p}" fill="url(#g)" style="animation:sweep ${T}s infinite both"/></g>`;
    s += text(gx, 316, cfg.role, 34, t.text, { b: 1, delay: 2.6 }) + text(gx, 356, cfg.since, 22, t.sub, { delay: 2.9 });
    return [1280, 420, s, `${cfg.name}: ${cfg.role}`];
  },
  about(t) {
    const top = 112, gap = 48, n = cfg.about.length;
    let s = title(t, 'about', 'git log --graph');
    s += `<rect x="51" y="${top - 7}" width="3" height="${gap * (n - 1)}" fill="${t.sq[2]}" style="transform-box:fill-box;transform-origin:top;animation:line ${T}s infinite both"/>`;
    cfg.about.forEach((c, i) => {
      const y = top + i * gap, d = .2 + i * .3, hash = createHash('sha1').update(c.message).digest('hex').slice(0, 7);
      s += rect(44, y - 15, 17, i ? t.sq[3] : t.sq[4], 'p', d);
      s += text(88, y, hash, 22, t.sub, { delay: d });
      let x = 88 + 8.5 * 13.2;
      if (!i) { s += text(x, y, '(HEAD -> main)', 22, t.text, { b: 1, delay: d }); x += 15 * 13.2; }
      s += text(x, y, c.message, 22, t.text, { delay: d }) + text(1240, y, c.tag, 20, t.sub, { anchor: 'end', delay: d });
    });
    return [1280, top + gap * (n - 1) + 40, s, 'About: ' + cfg.about.map(c => c.message).join('; ')];
  },
  stack(t) {
    const W = 138, gap = 13.7, rows = Math.ceil(cfg.stack.length / 8);
    let s = title(t, 'stack', 'ls ./tools');
    cfg.stack.forEach(([name, key], i) => {
      const x = 40 + (i % 8) * (W + gap), y = 84 + Math.floor(i / 8) * (W + gap), ic = icons[key];
      if (!ic) throw new Error(`No icon called ${key}`);
      s += `<g class="p" style="animation-delay:${f(.15 + i * .1)}s"><rect x="${f(x)}" y="${f(y)}" width="${W}" height="${W}" rx="14" fill="${t.sq[0]}" stroke="${t.border}"/><path fill="${t.text}" transform="translate(${f(x + W / 2 - 25)} ${f(y + 26)}) scale(2.1)" d="${ic.path}"/>${text(x + W / 2, y + 114, name, 17, t.sub, { anchor: 'middle' })}</g>`;
    });
    return [1280, 84 + rows * (W + gap) + 22, s, 'Stack: ' + cfg.stack.map(x => x[0]).join(', ')];
  },
  stats(t) {
    let s = title(t, 'stats', 'last 12 months', 32);
    const max = Math.log10(Math.max(...stats.map(x => x[1]), 10) + 1);
    stats.forEach(([label, v], i) => {
      const cx = 32 + 113.2 * (i + .5), n = v ? Math.max(1, Math.round(Math.log10(v + 1) / max * 10)) : 0;
      for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++)
        s += rect(cx - 31 + c * 21, 334 - k * 21, 18, t.sq[k === n - 1 ? 4 : k > n * .5 ? 3 : 2], 'd', .1 + i * .18 + k * .09 + c * .03);
      s += text(cx, 334 - n * 21 + 6, v.toLocaleString('en-US'), 24, t.text, { b: 1, anchor: 'middle', delay: .4 + i * .18 + n * .09 });
      s += text(cx, 384, label, 16, t.sub, { anchor: 'middle' });
    });
    return [630, 416, s, 'Stats, last 12 months: ' + stats.map(x => `${x[1]} ${x[0]}`).join(', ')];
  },
  languages(t) {
    let s = title(t, 'languages', '1 square = 1%', 32), i = 0;
    const shades = [4, 2, 1, 3];
    cfg.languages.forEach(([name, pct], li) => {
      const c = t.sq[shades[li % 4]];
      for (let k = 0; k < pct && i < 100; k++, i++) s += rect(32 + (i % 10) * 31, 82 + Math.floor(i / 10) * 31, 26, c, 'p', .1 + i * .025);
      const y = 128 + li * 78, d = .4 + li * .8;
      s += rect(378, y - 18, 20, c, 'p', d) + text(412, y, name, 22, t.text, { b: 1, delay: d }) + text(412, y + 28, `${pct}% of projects`, 17, t.sub, { delay: d });
    });
    return [630, 416, s, 'Main language per project: ' + cfg.languages.map(x => x.join(' ') + '%').join(', ')];
  },
  streak(t) {
    let s = title(t, 'streak', 'git log --since="1 year ago"');
    const p = 16.6, q = 13.4, lead = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
    let month = '', lastX = -99;
    days.forEach((d, i) => {
      const c = Math.floor((i + lead) / 7), r = (i + lead) % 7, x = 40 + c * p, y = 112 + r * p;
      const inStreak = i >= best.start && i < best.start + best.len;
      const m = d.date.slice(0, 7);
      if (m !== month && r === 0) { if (x - lastX > 45) { s += text(x, 100, new Date(d.date).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }), 15, t.sub); lastX = x; } month = m; }
      s += rect(x, y, q, t.sq[0]) + (d.count ? rect(x, y, q, t.sq[d.level > 2 ? 2 : 1], 'p', c * .02) : '');
      if (inStreak) { const dl = 1.5 + (i - best.start) * .16; s += rect(x - 1, y - 1, q + 2, t.sq[4], 'p', dl); }
    });
    const b1 = days[best.start]?.date, b2 = days[best.start + best.len - 1]?.date;
    [[gh.total.toLocaleString('en-US'), 'contributions'], [cur, cur === 1 ? 'day now' : 'days now'], [best.len, `days best, ${fmt(b1)} - ${fmt(b2)}`]]
      .forEach(([v, l], i) => { const y = 124 + i * 58; s += text(964, y, v, 32, t.text, { b: 1, delay: .5 + i * .5 }) + text(964, y + 22, l, 16, t.sub, { delay: .5 + i * .5 }); });
    return [1280, 286, s, `${gh.total} contributions in the last year, current streak ${cur} days, longest streak ${best.len} days`];
  },
  discord(t) {
    const ic = icons.siDiscord; let s = '';
    const rand = rng(21);
    for (let c = 0; c < 14; c++) for (let r = 0; r < 4; r++) { const v = rand(); s += rect(970 + c * 19, 27 + r * 19, 15.5, t.sq[v > .9 ? 4 : v > .75 ? 3 : v > .5 ? 2 : v > .25 ? 1 : 0], 'p', .2 + c * .07 + r * .03); }
    s += `<path fill="${t.text}" transform="translate(40 34) scale(2.2)" d="${ic.path}"/>`;
    s += text(116, 57, 'Discord', 26, t.text, { b: 1 }) + text(116, 87, 'open my profile and send me a message', 20, t.sub);
    return [1280, 120, s, 'Message me on Discord'];
  },
  footer(t) {
    let s = text(40, 52, '$ git push origin main', 22, t.text, { b: 1, delay: 0 });
    for (let i = 0; i < 48; i++) s += rect(40 + i * 25, 76, 21, t.sq[0]) + rect(40 + i * 25, 76, 21, t.sq[i > 35 ? 4 : i > 20 ? 3 : 2], 'p', .4 + i * .045);
    s += text(40, 134, 'Everything up-to-date', 22, t.sub, { delay: 2.8 });
    return [1280, 162, s, 'git push origin main: Everything up-to-date'];
  },
};

const alts = {};
for (const [name, draw] of Object.entries(cards)) for (const [mode, t] of Object.entries(THEMES)) {
  const [w, h, body, alt] = draw(t);
  alts[name] = alt;
  const chars = [...new Set([...body.matchAll(/<text[^>]*>([^<]*)/g)].map(m => m[1].replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&amp;/g, '&')).join(''))].join('');
  let face = '';
  for (const wt of [400, 700]) {
    const b = await subsetFont(fonts[wt], chars, { targetFormat: 'woff2' });
    face += `@font-face{font-family:JBM;font-weight:${wt};src:url(data:font/woff2;base64,${b.toString('base64')})}`;
  }
  writeFileSync(new URL(`cards/${name}-${mode}.svg`, here),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${esc(alt)}</title><style>${face}${CSS}</style><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${t.bg}" stroke="${t.border}" stroke-width="2"/>${body}</svg>\n`);
}

const pic = (n, w) => `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${n}-dark.svg"><img src="profile/cards/${n}-light.svg" width="${w}" alt="${esc(alts[n])}"></picture>`;
writeFileSync(new URL('../README.md', here), `<!-- Made by profile/render.mjs. Edit profile/config.json instead. -->
<div align="center">

${['header', 'about', 'stack'].map(n => pic(n, '100%')).join('\n\n')}

${pic('stats', '49%')} ${pic('languages', '49%')}

${pic('streak', '100%')}

<a href="${cfg.discord}">${pic('discord', '100%')}</a>

${pic('footer', '100%')}

</div>
`);
console.log('Rendered', Object.keys(cards).length * 2, 'cards.');
