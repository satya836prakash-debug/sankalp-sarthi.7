(() => {
const KEY = 'sankalpUser';
const $ = s => document.querySelector(s);
const get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const esc = s => String(s || '').replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');

document.head.insertAdjacentHTML('beforeend', `<style>
.sp{position:fixed;inset:0;z-index:999;background:#f4f3ed;color:#1d2b24;overflow:auto;padding:24px 16px}
.sp>div,.sp form{max-width:480px;margin:auto;display:grid;gap:12px}
.sp input,.sp select,.sp button,.sp a{font:inherit;width:100%;box-sizing:border-box;padding:12px;border-radius:8px;border:1px solid #9aaa9f;background:#fff;color:#1d2b24}
.sp .p{background:#2f654f;color:#fff}
.sp .w{border-left:4px solid #b45309;background:#fff7e6;padding:12px}
</style>`);

function panel(html) {
  $('.sp')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="sp"><div>${html}</div></div>`);
  return $('.sp');
}

function greet() {
  const u = get();
  if (!u) return;
  if ($('.hero h1')) $('.hero h1').textContent = `Namaste, ${u.name}.`;
  if ($('#trackPill strong')) $('#trackPill strong').textContent = `${u.level} • ${u.subjects}`;
  if ($('.avatar')) $('.avatar').textContent = u.name.slice(0, 2).toUpperCase();
}

function profile() {
  const u = get() || {};
  const field = (n, label, extra = 'required') =>
    `<label>${label}<input name="${n}" value="${esc(u[n])}" ${extra}></label>`;
  const select = (n, label, list) =>
    `<label>${label}<select name="${n}">${list.map(o => `<option ${u[n] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`;
  const el = panel(`<h2>${u.name ? 'Aapki profile' : 'Account banaiye'}</h2><form>
    ${field('name', 'Naam')}
    ${field('email', 'Gmail', 'type="email" pattern=".+@gmail\\.com" required')}
    ${select('type', 'Aap', ['School student', 'College student'])}
    ${field('institute', 'School ya college ka naam')}
    ${field('board', 'Board ya course')}
    ${field('level', 'Class ya academic year')}
    ${field('subjects', 'Subjects')}
    ${field('extra', 'Additional subjects', '')}
    ${select('lang', 'Language', ['Hindi', 'English', 'Hinglish'])}
    <button class="p">Save karein</button></form>`);
  el.querySelector('form').onsubmit = e => {
    e.preventDefault();
    try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(new FormData(e.target)))); }
    catch { alert('Is browser mein save nahi ho paya.'); return; }
    el.remove();
    greet();
  };
}

const yt = q => ['YouTube videos', 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q)];
const aicte = ['AICTE Internship', 'https://internship.aicte-india.org'];
const pages = {
  'Internships': () => [yt('internship kya hai kaise kare'), aicte, ['PM Internship Scheme', 'https://pminternship.mca.gov.in']],
  'Jobs & career': () => [yt('career guidance future jobs India students'), ['National Career Service', 'https://www.ncs.gov.in'], aicte],
  'Scholarship': () => [['National Scholarship Portal', 'https://scholarships.gov.in']],
  'Books': () => {
    const u = get() || {};
    return [['NCERT books PDF', 'https://ncert.nic.in/textbook.php'], ['DIKSHA', 'https://diksha.gov.in'],
      ['SWAYAM courses', 'https://swayam.gov.in'], yt(`${u.level || ''} ${u.subjects || ''} NCERT chapter revision`)];
  }
};

function show(title) {
  const el = panel(`<button>Wapas</button><h2>${title}</h2>
    ${pages[title]().map(([n, h]) => `<a href="${h}" target="_blank" rel="noopener">${n}</a>`).join('')}
    <p class="w">Chetavani: Internship, job ya scholarship ke naam par koi paise maange to mat dijiye. Ye bahar ki websites hain. Khud jaanch karein; aage badhna aapke apne risk par hai.</p>`);
  el.querySelector('button').onclick = () => el.remove();
}

function button(parent, label, action, cls = '') {
  const b = document.createElement('button');
  b.className = cls;
  b.innerHTML = `<span>${label}</span>`;
  b.onclick = action;
  parent?.append(b);
}

Object.keys(pages).forEach(t => button($('.side-nav'), t, () => show(t), 'nav-item'));

const nav = $('.mobile-nav');
if (nav) {
  nav.innerHTML = '';
  button(nav, 'Scholarship', () => show('Scholarship'));
  button(nav, 'Books', () => show('Books'));
  button(nav, 'AI Live', () => $('#voiceButton')?.click());
  button(nav, 'AI Lab', () => $('[data-view="labs"]')?.click());
  button(nav, 'Profile', profile);
}

greet();
if (!get()) profile();
})();
