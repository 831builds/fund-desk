// Which screen to show, and starting up.
const TABS = [['today', 'Today', '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>'], ['chart', 'Chart', '<path d="M7 3v4M7 15v6M17 3v6M17 17v4"/><rect x="4" y="7" width="6" height="8" rx="1"/><rect x="14" y="9" width="6" height="8" rx="1"/>'], ['people', 'Who', '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7M16 4.500a4 4 0 010 7M18 14.500c2.500 1 4 3.500 4 6.500"/>'], ['flow', PUB ? 'Unusual' : 'Flow', '<path d="M3 8h14l-4-4M21 16H7l4 4"/>'], ['bubbles', 'Bubbles', '<circle cx="9" cy="10" r="6"/><circle cx="18" cy="17" r="4"/><circle cx="19" cy="6" r="2"/>']];
let cur; const SCR = { today: Today, chart: Chart, people: People, flow: Flow, bubbles: Bub };
function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'today', i = h.indexOf('-'), a = i < 0 ? h : h.slice(0, i), b = i < 0 ? '' : h.slice(i + 1), k = SCR[a] ? a : 'today'; if (cur !== 'bubbles') Bub.back = cur ? (cur === 'chart' ? 'chart-' + Chart.sym : cur) : 'today'; unsheetQuiet(); if (cur) SCR[cur].leave?.(); cur = k;  // put the sheet back on the page first: in full screen it sits inside the bubbles, which leave() removes
  document.querySelectorAll('#nav a').forEach(x => x.toggleAttribute('aria-current', x.dataset.k === k)); scrollTo(0, 0); SCR[k].show(b);
}
const unsheetQuiet = () => { $('#sheet').hidden = $('#shade').hidden = true; document.body.append($('#shade'), $('#sheet'), $('#toast')); };
(async () => {
  $('#nav').innerHTML = TABS.map(([k, t, p]) => `<a href="#${k}" data-k="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${t}</a>`).join('');
  try { M = await load('meta.json'); } catch { view.innerHTML = '<p class="boot">That didn\'t load. Check your connection and open this again.</p>'; return; }
  for (const r of M.syms) SY[r[0]] = { s: r[0], n: r[1], sec: r[2], kind: r[3], sh: r[4], long: r[5], p: r[6], d1: r[7], d5: r[8], d21: r[9] };
  addEventListener('hashchange', route); route(); openDb(() => { if (cur === 'today') Today.show(); });
  const re = () => { if (cur === 'chart' && Chart.ch && !Chart.tm) Chart.draw(); }; matchMedia('(prefers-color-scheme:dark)').addEventListener('change', re); new MutationObserver(re).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
