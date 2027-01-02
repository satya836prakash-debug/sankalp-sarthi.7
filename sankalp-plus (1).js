(() => {
const $ = s => document.querySelector(s);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { alert('Is browser mein save nahi ho paya.'); } };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
let user = load('sankalpUser', null), book = load('sankalpCh', {}), live = false;

const HI = { Home: 'होम', Internships: 'इंटर्नशिप', 'Jobs & career': 'नौकरी और करियर', Scholarship: 'छात्रवृत्ति', 'Study material': 'पढ़ाई सामग्री', 'Book & chapter': 'किताब और अध्याय', 'AI live mode': 'AI लाइव मोड', 'AI lab': 'AI लैब', Profile: 'प्रोफ़ाइल' };
const T = k => (user?.lang === 'Hindi' && HI[k]) || k;
const ST = ['Baaki', 'Adhoora', 'Complete'];
const subjects = () => [user.subjects, user.extra].join(',').split(',').map(s => s.trim()).filter(Boolean);
const pct = s => { const v = Object.values(book[s] || {}); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) * 50 / v.length) : 0; };
const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
const link = (n, h) => `<a href="${h}" target="_blank" rel="noopener">${esc(n)}</a>`;
const json = t => { try { return JSON.parse(t.slice(t.indexOf('['), t.lastIndexOf(']') + 1)); } catch { return null; } };

// Bolte waqt symbol nahi padhne
const clean = t => t.replace(/(\d)\s*\/\s*(\d)/g, '$1 by $2').replace(/(\w)\s+-\s+(\d)/g, '$1 minus $2').replace(/\^2/g, ' squared ').replace(/=/g, ' equals ').replace(/\+/g, ' plus ').replace(/[*#_`~^|\\\/<>\[\]{}()$"]/g, ' ');
window.speak = (text, done) => {
  if (!window.speechSynthesis) return done?.();
  speechSynthesis.cancel();
  const s = clean(text), u = new SpeechSynthesisUtterance(s);
  u.lang = /[\u0900-\u097F]/.test(s) ? 'hi-IN' : 'en-IN';
  u.onend = done || null;
  speechSynthesis.speak(u);
};
function hear(onText, onStop) {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) { onStop?.(); return alert('Voice ke liye Chrome use karein.'); }
  const r = new R(); let got = false;
  r.lang = user.lang === 'English' ? 'en-IN' : 'hi-IN';
  r.onresult = e => { got = true; onText(e.results[0][0].transcript); };
  r.onend = () => { if (!got) onStop?.(); };
  r.start();
}
async function ask(message) {
  try {
    const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) });
    const d = await r.json();
    return d.reply || d.error;
  } catch { return 'Server se jawab nahi mila, dobara try karein.'; }
}

document.head.insertAdjacentHTML('beforeend', `<style>
.sp{position:fixed;inset:0 0 64px;z-index:999;background:#f4f3ed;color:#1d2b24;overflow:auto;padding:20px 16px}.sp.out{bottom:0}
.sp>div{max-width:520px;margin:auto;display:grid;grid-template-columns:minmax(0,1fr);gap:12px}.sp form{display:grid;gap:10px}
.sp input,.sp select,.sp button,.sp a,.bb button,.mb{font:inherit;color:#1d2b24}
.sp input,.sp select,.sp button,.sp a{width:100%;box-sizing:border-box;padding:12px;border-radius:8px;border:1px solid #9aaa9f;background:#fff}
.sp input[type=radio]{width:auto;margin-right:8px}.sp fieldset label{display:block}.sp details>*{margin-top:8px}.sp canvas{width:100%;background:#fff}
.sp .p{background:#2f654f;color:#fff}.sp .w{border-left:4px solid #b45309;background:#fff7e6;padding:12px}.sp .login{width:auto;justify-self:end}
.slides{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:12px}.slides div{flex:0 0 100%;scroll-snap-align:center;background:#2f654f;color:#fff;border-radius:12px;padding:24px;box-sizing:border-box}.slides img{width:100%;margin-top:12px}
body{padding-bottom:64px}.bb{position:fixed;inset:auto 0 0;height:64px;z-index:1000;display:flex;background:#fff;border-top:1px solid #ccc}.bb button{flex:1;border:0;background:none;font-size:12px}
.mb{display:none}@media(max-width:720px){.mb{display:block;position:fixed;left:10px;bottom:74px;z-index:998;padding:10px 14px;background:#fff;border:1px solid #9aaa9f;border-radius:8px}}
.mobile-nav,.side-bottom,.goal-card,.insight-card,.labs-panel,.right-column>.mastery-card:nth-child(2){display:none!important}
</style>`);

function panel(html) {
  live = false; window.speechSynthesis?.cancel();
  $('.sp')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="sp${user ? '' : ' out'}"><div>${html}</div></div>`);
  return $('.sp');
}
const home = () => { live = false; window.speechSynthesis?.cancel(); $('.sp')?.remove(); render(); };

function landing() {
  const slides = ['Study page: aapka adhoora kaam', 'Book & chapter: PDF, video aur 5 sawaal', 'AI live mode: bolkar doubt poochhein', 'AI lab: graph aur experiment'];
  panel(`<button class="login">👤 Login</button><h1>Sankalp Sarthi</h1><div class="slides">${slides.map((s, i) => `<div>${s}<img src="slides/${i + 1}.png" alt="" onerror="this.remove()"></div>`).join('')}</div>`)
    .querySelector('.login').onclick = login;
}
async function login() {
  const el = panel('<button>Wapas</button><h2>Gmail se login</h2><div id="g"></div><p id="m">Ruko…</p>');
  el.querySelector('button').onclick = landing;
  const { clientId } = await fetch('/api/google').then(r => r.json()).catch(() => ({}));
  if (!el.isConnected) return;
  if (!clientId) return form({});
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.onload = () => {
    $('#m').textContent = '';
    google.accounts.id.initialize({ client_id: clientId, callback: async ({ credential }) => {
      const r = await fetch('/api/google', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential }) });
      const d = await r.json();
      if (!r.ok) return $('#m').textContent = d.error;
      form({ email: d.email, name: d.name, verified: true });
    } });
    google.accounts.id.renderButton($('#g'), { size: 'large' });
  };
  document.head.append(s);
}
function form(pre) {
  const u = { ...user, ...pre };
  const f = (n, attr = 'required') => `<label><span id="l-${n}"></span><input name="${n}" value="${esc(u[n])}" ${attr}></label>`;
  const sel = (n, label, list) => `<label>${label}<select name="${n}">${list.map(o => `<option ${u[n] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`;
  const el = panel(`<h2>Apni jaankari bharein</h2><form>${sel('type', 'Aap', ['School student', 'College student'])}${f('name')}${f('email', u.verified ? 'readonly' : 'type="email" pattern=".+@gmail\\.com" required')}${f('institute')}${f('board')}${f('level')}${f('subjects')}${f('extra', '')}${sel('lang', 'Website ki language', ['Hindi', 'English', 'Hinglish'])}<button class="p">Save karein</button></form>`);
  const type = el.querySelector('[name=type]');
  const labels = () => {
    const c = type.value.startsWith('College');
    const names = { name: 'Naam', email: 'Gmail', institute: c ? 'College ka naam' : 'School ka naam', board: c ? 'Course ka naam' : 'Board', level: c ? 'Academic year' : 'Class', subjects: 'Subjects (comma se alag)', extra: 'Additional subjects' };
    Object.entries(names).forEach(([n, t]) => el.querySelector('#l-' + n).textContent = t);
  };
  type.onchange = labels; labels();
  el.querySelector('form').onsubmit = e => {
    e.preventDefault();
    user = { ...Object.fromEntries(new FormData(e.target)), verified: !!u.verified };
    save('sankalpUser', user); nav(); home();
  };
}
function render() {
  $('.hero h1').textContent = `Namaste, ${user.name}.`;
  $('#trackPill strong').textContent = `${user.level} • ${user.board}`;
  $('.avatar').textContent = user.name.slice(0, 2).toUpperCase();
  const left = subjects().flatMap(s => Object.entries(book[s] || {}).filter(([, v]) => v < 2).map(([c, v]) => [s, c, v])).sort((a, b) => b[2] - a[2]).slice(0, 4);
  $('.session-list').innerHTML = left.map(([s, c, v]) => `<button class="session-row" data-sub="${esc(s)}"><span class="session-symbol">📘</span><span class="session-info"><strong>${esc(c)}</strong><small>${esc(s)}: ${ST[v]}</small></span></button>`).join('') || '<p>Book &amp; chapter mein apne chapter jodiye.</p>';
  $('.subject-grid').innerHTML = subjects().map(s => `<button class="subject-card" data-sub="${esc(s)}"><h3>${esc(s)}</h3><p>${pct(s)}% complete</p></button>`).join('');
  document.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => chapters(b.dataset.sub));
}

function chapters(open) {
  const folder = s => {
    const list = Object.entries(book[s] || {});
    const next = list.find(x => x[1] === 1) || list.find(x => x[1] === 0);
    return `<details data-s="${esc(s)}" ${s === open ? 'open' : ''}><summary>📁 ${esc(s)}: ${pct(s)}%</summary>${next ? `<p>Ab ye padhein: <b>${esc(next[0])}</b></p>` : ''}
    ${list.map(([c, v]) => `<div data-c="${esc(c)}"><b>${esc(c)}</b><select>${ST.map((t, i) => `<option value="${i}" ${i === v ? 'selected' : ''}>${t}</option>`).join('')}</select>${link(v === 2 ? 'Revision video' : 'Padhne ki video', yt(`${user.board} class ${user.level} ${s} ${c} ${v === 2 ? 'revision' : 'full chapter'}`))}<button>5 sawaal (quiz)</button></div>`).join('')}
    <form><input placeholder="Chapter ka naam" required><button>Chapter jodein</button></form><button class="ai">AI se chapter list (kitab se milaayein)</button></details>`;
  };
  const el = panel(`<h2>${T('Book & chapter')}</h2>${link('NCERT books aur chapter PDF', 'https://ncert.nic.in/textbook.php')}${link('DIKSHA', 'https://diksha.gov.in')}${link('SWAYAM courses', 'https://swayam.gov.in')}${link('Reference books khareedein', 'https://www.amazon.in/s?k=' + encodeURIComponent(`${user.board} ${user.level} reference books`))}${subjects().map(folder).join('')}<div id="q"></div>`);
  const add = (s, names) => { book[s] ||= {}; names.forEach(n => book[s][n] ??= 0); save('sankalpCh', book); render(); chapters(s); };
  el.querySelectorAll('details').forEach(d => {
    const s = d.dataset.s;
    d.querySelector('form').onsubmit = e => { e.preventDefault(); add(s, [e.target.querySelector('input').value.trim()]); };
    d.querySelector('.ai').onclick = async e => {
      e.target.textContent = 'Ruko…';
      const names = json(await ask(`List the chapter names for ${user.board} ${user.level} ${s}. Reply only a JSON array of strings.`));
      if (!el.isConnected) return;
      names ? add(s, names.map(String)) : e.target.textContent = 'List nahi mili, dobara dabayein';
    };
    d.querySelectorAll('[data-c]').forEach(row => {
      const c = row.dataset.c;
      row.querySelector('select').onchange = e => { book[s][c] = +e.target.value; save('sankalpCh', book); render(); chapters(s); };
      row.querySelector('button').onclick = () => quiz(s, c);
    });
  });
}
async function quiz(s, c) {
  const box = $('#q'); box.textContent = 'Sawaal ban rahe hain…'; box.scrollIntoView();
  const qs = json(await ask(`Make 5 MCQ for ${user.level} ${s} chapter "${c}" in ${user.lang}. Reply only JSON: [{"q":"","o":["","","",""],"a":0}] where a is the correct option index.`));
  if (!qs?.every(x => Array.isArray(x.o))) return box.textContent = 'Quiz nahi bana, dobara try karein.';
  box.innerHTML = qs.map((x, i) => `<fieldset><legend>${i + 1}. ${esc(x.q)}</legend>${x.o.map((o, j) => `<label><input type="radio" name="q${i}" value="${j}">${esc(o)}</label>`).join('')}</fieldset>`).join('') + '<button class="p">Jawab check karein</button><div></div>';
  box.querySelector('.p').onclick = () => {
    const n = qs.filter((x, i) => box.querySelector(`[name=q${i}]:checked`)?.value == x.a).length;
    const level = n < 3 ? 'basics explanation' : n < 5 ? 'full chapter' : 'revision important questions';
    box.lastElementChild.innerHTML = `<p>Score: ${n}/${qs.length}</p>${link('Aapke level ki video', yt(`${user.level} ${s} ${c} ${level}`))}`;
  };
}

const warn = '<p class="w"><b>Chetavani:</b> Internship, job ya scholarship ke naam par koi paise maange to mat dijiye.<br><b>Disclaimer:</b> Ye bahar ki websites hain. Khud jaanch karein; aap sab kuch apne risk par karte hain.</p>';
const info = (title, links, extra = warn) => panel(`<h2>${T(title)}</h2>${links.map(l => link(...l)).join('')}${extra}`);
const aicte = ['AICTE Internship (government)', 'https://internship.aicte-india.org'];
const pm = ['PM Internship Scheme (government)', 'https://pminternship.mca.gov.in'];
const SCH = { 'Class 6–8': ['NMMSS (exam class 8 mein, paisa class 9–12 mein)'], 'Class 9–10': ['Pre-Matric Scholarship', 'NMMSS'], 'Class 11–12': ['Post-Matric Scholarship', 'NMMSS'], College: ['Post-Matric Scholarship', 'Central Sector Scheme for college students', 'AICTE Pragati (technical course ki chhatraayein)'] };
function scholarship(band) {
  const n = parseInt(user.level);
  band ||= user.type.startsWith('College') ? 'College' : n <= 8 ? 'Class 6–8' : n <= 10 ? 'Class 9–10' : 'Class 11–12';
  const el = panel(`<h2>${T('Scholarship')}</h2><select>${Object.keys(SCH).map(k => `<option ${k === band ? 'selected' : ''}>${k}</option>`).join('')}</select><ul>${SCH[band].map(x => `<li>${x}</li>`).join('')}</ul><p>Eligibility aur last date portal par check karein.</p>${link('National Scholarship Portal', 'https://scholarships.gov.in')}${warn}`);
  el.querySelector('select').onchange = e => scholarship(e.target.value);
}

function liveMode() {
  const el = panel(`<h2>${T('AI live mode')}</h2><button class="p">🎙️ Baat shuru karein</button><div></div>`);
  const btn = el.querySelector('button'), log = btn.nextElementSibling;
  const add = t => log.insertAdjacentHTML('beforeend', `<p>${esc(t)}</p>`);
  const stop = () => { live = false; window.speechSynthesis?.cancel(); btn.textContent = '🎙️ Baat shuru karein'; };
  const turn = () => live && hear(async q => {
    add('Aap: ' + q);
    const a = await ask(q);
    if (live && el.isConnected) { add('Sankalp: ' + a); speak(a, turn); }
  }, stop);
  btn.onclick = () => { if (live) return stop(); live = true; btn.textContent = '⏹ Rokein'; turn(); };
}
function lab() {
  const el = panel(`<h2>${T('AI lab')}</h2><h3>Graph: y =</h3><input id="fx" value="x^2"><label>x ki value<input id="xv" type="number" value="2"></label><button class="p" id="plot">Graph banayein</button><p id="ans"></p><canvas width="320" height="240"></canvas><h3>Experiment</h3><input id="ex" placeholder="HCl mein NaOH milane par kya hoga?"><button class="p" id="run">AI se samjhein</button><p id="out"></p>`);
  $('#plot').onclick = () => {
    const src = $('#fx').value.toLowerCase().replace(/\^/g, '**');
    const bad = /[^0-9a-z+\-*/(). ]/.test(src) || (src.match(/[a-z]+/g) || []).some(w => !['x', 'sin', 'cos', 'tan', 'log', 'sqrt', 'abs', 'exp', 'pi'].includes(w));
    let f;
    try { if (!bad) f = Function('x', 'return ' + src.replace(/sin|cos|tan|log|sqrt|abs|exp/g, 'Math.$&').replace(/pi/g, 'Math.PI')); } catch {}
    if (!f) return $('#ans').textContent = 'Aise likhein: 2*x+3, x^2, sin(x)';
    const pts = Array.from({ length: 321 }, (_, i) => f((i - 160) / 16));
    const max = Math.max(1, ...pts.filter(Number.isFinite).map(Math.abs));
    const g = el.querySelector('canvas').getContext('2d');
    g.clearRect(0, 0, 320, 240); g.beginPath(); g.moveTo(0, 120); g.lineTo(320, 120); g.moveTo(160, 0); g.lineTo(160, 240); g.strokeStyle = '#999'; g.stroke();
    g.beginPath(); let pen = false;
    pts.forEach((y, i) => { if (!Number.isFinite(y)) return pen = false; g[pen ? 'lineTo' : 'moveTo'](i, 120 - y / max * 110); pen = true; });
    g.strokeStyle = '#2f654f'; g.stroke();
    $('#ans').textContent = `x = ${$('#xv').value} par y = ${f(+$('#xv').value)} (graph mein x: −10 se 10)`;
  };
  $('#run').onclick = async () => {
    const q = $('#ex').value.trim(); if (!q) return;
    $('#out').textContent = 'Ruko…';
    const a = await ask(`Explain step by step what happens, why, and any safety warning. Reply in the language of this question: ${q}`);
    if (el.isConnected) { $('#out').textContent = a; speak(a); }
  };
}
function profile() {
  const el = panel(`<h2>${T('Profile')}</h2><input id="msg" placeholder="AI ko message likhein"><button class="p" id="send">Bhejein</button><button id="mic">🎙️ Bolkar poochhein</button><p id="rep"></p><h3>Mere subjects</h3>${subjects().map(s => `<button data-f="${esc(s)}">📁 ${esc(s)}: ${pct(s)}%</button>`).join('')}<button id="edit">Profile badlein</button>`);
  const go = async (q, voice) => {
    if (!q) return;
    $('#rep').textContent = 'Ruko…';
    const a = await ask(q);
    if (el.isConnected) { $('#rep').textContent = a; if (voice) speak(a); }
  };
  $('#send').onclick = () => go($('#msg').value.trim());
  $('#mic').onclick = () => hear(q => { $('#msg').value = q; go(q, true); });
  $('#edit').onclick = () => form({ verified: user.verified });
  el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => chapters(b.dataset.f));
}

function nav() {
  $('.bb')?.remove(); $('.mb')?.remove();
  const make = (parent, list, cls) => list.forEach(([n, fn]) => {
    const b = document.createElement('button');
    b.className = cls; b.innerHTML = `<span>${T(n)}</span>`; b.onclick = fn; parent.append(b);
  });
  const side = [
    ['Home', home],
    ['Internships', () => info('Internships', [['Internship kya hai (YouTube)', yt('internship kya hai kaise kare')], aicte, pm])],
    ['Jobs & career', () => info('Jobs & career', [['Career guidance (YouTube)', yt('future career and jobs guidance India students')], ['National Career Service (government)', 'https://www.ncs.gov.in'], aicte, pm])],
    ['Scholarship', () => scholarship()],
    ['Study material', () => info('Study material', [['NCERT books class 6–12 (PDF)', 'https://ncert.nic.in/textbook.php'], ...[6, 7, 8, 9, 10, 11, 12].map(n => [`Class ${n}: study channels aur videos`, yt(`class ${n} NCERT study channel`)])], '')]
  ];
  const bar = document.createElement('nav'); bar.className = 'bb';
  make(bar, [['Scholarship', () => scholarship()], ['Book & chapter', () => chapters()], ['AI live mode', liveMode], ['AI lab', lab], ['Profile', profile]], '');
  const menu = document.createElement('button'); menu.className = 'mb'; menu.textContent = '☰ Menu';
  menu.onclick = () => make(panel('<h2>Menu</h2>').firstElementChild, side, '');
  document.body.append(bar, menu);
  $('.side-nav').innerHTML = ''; make($('.side-nav'), side, 'nav-item');
  $('#avatarButton').onclick = profile;
}

if (user) { nav(); render(); } else landing();
})();
