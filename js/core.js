// Shared helpers: loading data, saving your lists, formatting, sheets, small charts.
const $ = s => document.querySelector(s), view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cache = {}; const load = f => cache[f] ??= fetch('data/' + f + (VER ? '?v=' + VER : '')).then(r => { if (!r.ok) throw Error(f); return r.json(); }).catch(e => { delete cache[f]; throw e; });
let M, SY = {};                                   // meta, symbol table
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), DOW = 'Sun Mon Tue Wed Thu Fri Sat'.split(' ');
const D = {
  utc: d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)), iso: t => new Date(t).toISOString().slice(0, 10),
  add: (d, n) => D.iso(D.utc(d) + n * 864e5), diff: (a, b) => Math.round((D.utc(b) - D.utc(a)) / 864e5),
  s: d => { if (!d) return ''; const y = d.slice(0, 4); return `${MON[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}` + (y !== D.today().slice(0, 4) ? `, ${y}` : ''); },
  w: d => DOW[new Date(D.utc(d)).getUTCDay()] + ', ' + D.s(d), y: d => `${MON[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}, ${d.slice(0, 4)}`,
  today: () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; }
};
const usd = (v, k = 0) => { const a = Math.abs(v), s = v < 0 ? '-$' : '$'; return a >= 1e12 ? s + (a / 1e12).toFixed(2) + 'T' : a >= 1e9 ? s + (a / 1e9).toFixed(a >= 1e10 ? 0 : 1) + 'B' : a >= 1e6 ? s + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M' : a >= 1e3 ? s + Math.round(a / 1e3) + 'K' : s + a.toFixed(k); };
const px = v => v == null ? '–' : '$' + v.toLocaleString('en-US', { minimumFractionDigits: v >= 10000 ? 0 : 2, maximumFractionDigits: v >= 10000 ? 0 : 2 });
const pc = (v, n = 1) => v == null ? '–' : Math.abs(v) < .5 * 10 ** -n ? (0).toFixed(n) + '%' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(Math.abs(v) >= 100 ? 0 : n) + '%';
const cls = v => v > 0 ? 'up' : v < 0 ? 'dn' : ''; const P = (v, n) => `<span class="${cls(v)}">${pc(v, n)}</span>`;
const q = (k, t) => `<button class="q" data-w="${k}">${t}</button>`;                // a tappable term
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const ext = (u, t) => /^https:\/\//.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : '';
const IC = { star: '<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L3 9.700l6.200-.9z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', find: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', back: '<path d="M15 5l-7 7 7 7"/>', play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', stop: '<path d="M8 5v14M16 5v14"/>', now: '<path d="M4 12h12M12 6l6 6-6 6"/>' };
const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const name = s => SY[s]?.n || s;
// ---- bars
const undo = ([c, o, h, l, v]) => ({ c: c.map(x => x / 100), o: c.map((x, i) => (x + o[i]) / 100), h: c.map((x, i) => (x + h[i]) / 100), l: c.map((x, i) => (x - l[i]) / 100), v: v.map(x => x * 1000) });
const BAR = {};
async function bars(s) {
  if (BAR[s]) return BAR[s]; const y = SY[s]; if (!y) throw Error('unknown ' + s);
  if (y.kind === 'crypto') { const j = (await load('crypto.json')).sym[s], b = undo(j.b); b.v = j.b[4].map(x => x * 1000); b.d = j.d; return BAR[s] = b; }
  const r = (await load(`bars/${y.sh}.json`))[s], b = undo(r.slice(1)); b.d = r[0] === 0 ? M.cal : r[0].map(i => M.cal[i]); return BAR[s] = b;
}
const LB = {}; async function longBars(s) { if (!SY[s]?.long) return null; if (LB[s]) return LB[s]; const j = await load(`long/${s}.json`), b = undo(j.b); b.d = j.d; return LB[s] = b; }
// ---- your lists, kept in the page's private database with a copy on this phone
const S = { watch: ['SPY', PUB ? 'AAPL' : 'NVDA', 'BTC-USD'], follow: [], rules: {}, tm: { n: 0, ok: 0, up: 0 } }; let dbDoc = null, dbRead = false, dirty = false;
const keep = () => { try { localStorage.setItem('fd', JSON.stringify(S)); } catch { } };
const take = o => { for (const k of Object.keys(S)) if (o && o[k] != null) S[k] = JSON.parse(JSON.stringify(o[k])); };
try { take(JSON.parse(localStorage.getItem('fd') || 'null')); } catch { }
let busy = false; async function push() { if (!dbDoc || !dbRead || busy) return; busy = true; try { while (dirty) { dirty = false; await dbDoc.set(JSON.parse(JSON.stringify(S))); } } catch { dirty = true; toast('Saved on this phone only for now.'); } busy = false; }
function save() { keep(); dirty = true; push(); }
async function openDb(redraw) {
  try { const db = await window.claude?.use?.('db'); if (!db) return; dbDoc = db.doc('state/main');
    dbDoc.onSnapshot(s => { if (s.metadata?.fromCache) return; const first = !dbRead; dbRead = true; if (dirty) return push(); if (s.exists) { const a = JSON.stringify(S); take(s.data()); keep(); if (first && a !== JSON.stringify(S)) redraw(); } }, () => { }); } catch { }
}
const has = (l, v) => S[l].includes(v); function flip(l, v) { S[l] = has(l, v) ? S[l].filter(x => x !== v) : [...S[l], v]; save(); }
// ---- sheet and toast
// A tap on a drawing opens a sheet as the finger lifts. The phone then sends a click to whatever is now under the finger,
// which used to close the sheet again or press a link in it. calm() drops that one late click.
let calmTo = 0; const calm = () => calmTo = performance.now() + 400;
addEventListener('click', e => { if (performance.now() < calmTo && e.isTrusted && e.detail && e.target.closest?.('#sheet,#shade,#bub .top,#bub .bot')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
let lastFocus; function sheet(h) { calm(); lastFocus = document.activeElement; const s = $('#sheet'); s.innerHTML = `<button class="icon x" data-close aria-label="Close">${ic('x')}</button>` + h; s.hidden = $('#shade').hidden = false; s.scrollTop = 0; s.querySelector('.x').focus({ preventScroll: true }); (document.fullscreenElement || document.body).append($('#shade'), s, $('#toast')); }
function unsheet() { $('#sheet').hidden = $('#shade').hidden = true; lastFocus?.focus?.({ preventScroll: true }); }
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => e.hidden = true, 2600); }
const word = (k, x = '') => { const w = WORDS[k]; sheet(`<h2 style="margin-top:0">${w[0]}</h2><p>${w[1]}</p><h3 style="margin-top:14px">Why it matters</h3><p>${w[2]}</p>${x}`); };
document.addEventListener('click', e => {
  const t = e.target.closest('[data-w],[data-close],[data-watch],[data-follow]'); if (e.target.id === 'shade') return unsheet(); if (!t) return;
  if (t.dataset.w) { e.preventDefault(); e.stopPropagation(); word(t.dataset.w); } else if ('close' in t.dataset) unsheet();
  else { const l = t.dataset.watch ? 'watch' : 'follow', v = t.dataset[l]; flip(l, v); const on = has(l, v); t.setAttribute('aria-pressed', on); if (t.dataset.on) t.textContent = on ? t.dataset.on : t.dataset.off; toast(l === 'watch' ? (on ? `${v} is on your list` : `${v} is off your list`) : on ? 'Following' : 'Not following anymore'); }
}, true);
addEventListener('keydown', e => { if (e.key === 'Escape') unsheet(); });
const chips = (a, on, attr) => `<div class="chips" role="group">${a.map(([k, t]) => `<button class="chip" data-${attr}="${esc(k)}" aria-pressed="${k === on}">${t}</button>`).join('')}</div>`;
const onChip = (root, attr, f) => root.querySelectorAll(`[data-${attr}]`).forEach(b => b.onclick = () => { b.parentNode.querySelectorAll(`[data-${attr}]`).forEach(x => x.setAttribute('aria-pressed', x === b)); f(b.dataset[attr]); });
// ---- small charts. series: [{v:[], c:'css colour', bars:bool, w:width}]
function mini(el, dates, series, o = {}) {
  const draw = () => {
    const w = el.clientWidth || 340, h = o.h || 130, pb = 20, pr = o.pr ?? 52, all = series.flatMap(s => s.v).filter(x => x != null); if (!all.length) return;
    let lo = Math.min(...all, o.zero ? 0 : Infinity), hi = Math.max(...all, o.zero ? 0 : -Infinity); if (o.min != null) lo = o.min; if (o.max != null) hi = o.max; if (hi === lo) hi = lo + 1;
    const n = dates.length, X = i => 2 + (w - pr - 4) * (n < 2 ? .5 : i / (n - 1)), Y = v => 6 + (h - pb - 10) * (1 - (v - lo) / (hi - lo)), f = o.f || (v => v.toFixed(1)); let g = '';
    for (const v of o.lines || (o.zero ? [0] : [])) if (v >= lo && v <= hi) g += `<line x1="0" x2="${w - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/>`;
    for (const s of series) if (s.bars) { const bw = Math.max(1, (w - pr) / n - 1); s.v.forEach((v, i) => { if (v != null) { const a = Y(Math.max(v, 0)), b = Y(Math.min(v, 0)); g += `<rect x="${(X(i) - bw / 2).toFixed(1)}" y="${a.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, b - a).toFixed(1)}" fill="${s.c || (v >= 0 ? 'var(--up)' : 'var(--dn)')}"/>`; } }); }
      else { let d = '', on = false; s.v.forEach((v, i) => { if (v == null) { on = false; return; } d += (on ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); on = true; }); g += `<path d="${d}" fill="none" stroke="${s.c || 'var(--blue)'}" stroke-width="${s.w || 2}" stroke-linejoin="round"/>`; }
    const lab = [[Y(hi), hi], [Y(lo), lo]]; if (o.last !== false) { const v = [...series[0].v].reverse().find(x => x != null); lab.unshift([Y(v), v, 1]); }
    const put = []; for (const [y, v, b] of lab) if (put.every(p => Math.abs(p - y) > 14)) { put.push(y); g += `<text x="${w - pr + 5}" y="${y + 4.5}" ${b ? 'style="fill:var(--ink);font-weight:600"' : ''}>${esc(f(v))}</text>`; }
    g += `<text x="0" y="${h - 3}">${D.s(dates[0])}</text><text x="${w - pr}" y="${h - 3}" text-anchor="end">${D.s(dates[n - 1])}</text>`;
    el.innerHTML = `<svg class="sp" viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${esc(o.label || 'Chart')}">${g}</svg>`;
  };
  draw(); let w0 = el.clientWidth; new ResizeObserver(() => { if (el.clientWidth !== w0) { w0 = el.clientWidth; draw(); } }).observe(el);
}
function spark(c, w = 84, h = 34) { const a = c.slice(-60), lo = Math.min(...a), hi = Math.max(...a) || 1; return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path fill="none" stroke-width="2" stroke="var(--${a.at(-1) >= a[0] ? 'up' : 'dn'})" d="${a.map((v, i) => (i ? 'L' : 'M') + (i / (a.length - 1) * (w - 2) + 1).toFixed(1) + ' ' + (h - 3 - (v - lo) / (hi - lo || 1) * (h - 6)).toFixed(1)).join('')}"/></svg>`; }
// ---- what's going on, in words
const params = (r, s) => ({ ...Q.defs(r), ...(S.rules[r.k] || {}) });
function verdicts(b) { return Q.RULES.map(r => { const s = Q.state(r.f(b, params(r))); return { r, s }; }).filter(x => x.s); }
function story(b, y) {
  const n = b.c.length - 1, c = b.c[n], m200 = Q.sma(b.c, 200)[n], m50 = Q.sma(b.c, 50)[n], hi = Math.max(...b.h.slice(-252)), lo = Math.min(...b.l.slice(-252)), r = Q.rsi(b.c)[n], mo = n > 21 ? (c / b.c[n - 21] - 1) * 100 : 0; let t = '';
  if (m200) { const g = (c / m200 - 1) * 100; t = g > 3 ? (c > m50 ? 'Long-term uptrend, and still climbing.' : 'Long-term uptrend, but it has cooled off lately.') : g < -3 ? (c < m50 ? 'Long-term downtrend, and still falling.' : 'Long-term downtrend with a bounce going on.') : 'Sitting right on its 200-day line, so the trend could go either way.'; } else t = 'Too new for a long-term trend.';
  const off = (1 - c / hi) * 100; const e = off < 3 ? `It's ${off < .5 ? 'at' : `within ${Math.ceil(off)}% of`} its one-year high.` : (c / lo - 1) * 100 < 5 ? 'It\'s near its one-year low.' : `It's ${off.toFixed(0)}% below its one-year high.`;
  const x = r > 70 ? ' It went up fast lately.' : r < 30 ? ' It fell fast lately.' : ''; return { t, e: e + x, mo, off, r };
}
