(() => {
  const $ = (id) => document.getElementById(id);
  const start = $("start-timer"), stop = $("stop-timer");
  let device = null, began = 0, tick = null;
  try { device = localStorage.getItem("device_id"); } catch {}
  if (!device) {
    device = crypto.randomUUID();
    try { localStorage.setItem("device_id", device); } catch {}
  }

  async function sync(minutes) {
    try {
      const res = await fetch("/api/history", {
        method: minutes ? "POST" : "GET",
        headers: { "Content-Type": "application/json", "x-device-id": device },
        body: minutes ? JSON.stringify({ minutes }) : undefined
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      $("timer-status").textContent = `Aaj: ${data.today} min · Total: ${data.total} min`;
    } catch {
      $("timer-status").textContent = minutes ? "Save nahi hua. Database check karein." : "History load nahi hui.";
    }
  }

  function show() {
    const s = Math.floor((Date.now() - began) / 1000);
    $("timer-display").textContent = [s / 3600, (s % 3600) / 60, s % 60]
      .map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");
  }

  start.addEventListener("click", () => {
    began = Date.now();
    start.disabled = true;
    stop.disabled = false;
    show();
    tick = setInterval(show, 1000);
  });

  stop.addEventListener("click", () => {
    clearInterval(tick);
    start.disabled = false;
    stop.disabled = true;
    const minutes = Math.min(720, Math.floor((Date.now() - began) / 60000));
    if (minutes >= 1) sync(minutes);
    else $("timer-status").textContent = "1 minute se kam session save nahi hota.";
  });

  sync();
})();
