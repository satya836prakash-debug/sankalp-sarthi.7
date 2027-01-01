(() => {
  const btn = document.createElement('button');
  btn.textContent = 'प्रोफाइल';
  btn.style.cssText = 'position:fixed;top:12px;right:12px;z-index:1000;padding:8px 14px';
  const box = document.createElement('dialog');
  box.style.cssText = 'width:min(320px,90vw);max-height:80vh';
  document.body.append(btn, box);

  const el = (tag, text, parent = box) => {
    const e = document.createElement(tag);
    e.textContent = text;
    e.style.cssText = 'display:block;width:100%;margin:6px 0;box-sizing:border-box';
    parent.append(e);
    return e;
  };
  const api = async (path, body) => {
    const r = await fetch('/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (localStorage.token || '') },
      body: body && JSON.stringify(body)
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(data.error || 'सर्वर में दिक्कत है'), { status: r.status });
    return data;
  };
  const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('username'); render(); };

  async function render() {
    box.replaceChildren();
    if (!localStorage.token) {
      const name = el('input', ''); name.placeholder = 'यूज़रनेम';
      const pass = el('input', ''); pass.placeholder = 'पासवर्ड'; pass.type = 'password';
      const login = el('button', 'लॉगिन'), signup = el('button', 'नया प्रोफाइल बनाएँ');
      const msg = el('p', '');
      const go = async (path) => {
        try {
          const d = await api(path, { username: name.value, password: pass.value });
          localStorage.token = d.token; localStorage.username = d.username;
          render();
        } catch (e) { msg.textContent = e.message; }
      };
      login.onclick = () => go('login');
      signup.onclick = () => go('signup');
    } else {
      el('h3', localStorage.username);
      const list = el('div', 'लोड हो रहा है…');
      el('button', 'लॉगआउट').onclick = logout;
      try {
        const { history } = await api('get-history');
        list.textContent = history.length ? '' : 'अभी कोई सर्च नहीं है';
        history.forEach(h => el('p', h.query, list));
      } catch (e) {
        if (e.status === 401) return logout();
        list.textContent = e.message;
      }
    }
    el('button', 'बंद करें').onclick = () => box.close();
  }
  btn.onclick = () => { render(); box.showModal(); };

  window.saveHistory = (query) => {
    if (localStorage.token) api('save-history', { query }).catch(console.error);
  };
})();
