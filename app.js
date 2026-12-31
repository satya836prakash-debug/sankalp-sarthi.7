const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

function showToast(message) {
  $("#toastText").textContent = message;
  $("#toast").classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => $("#toast").classList.remove("show"), 2400);
}

$$(".progress-ring").forEach((ring) => {
  const progress = Number(ring.dataset.progress);
  $(".progress-value", ring).style.strokeDashoffset = String(113 - (113 * progress) / 100);
});

$("#languageActive").addEventListener("click", (event) => {
  event.stopPropagation();
  $("#languageMenu").classList.toggle("open");
});
$("#languageMenu").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  $("#languageActive").childNodes[0].nodeValue = `${button.dataset.lang} `;
  $("#languageMenu").classList.remove("open");
  showToast(`Switched to ${button.textContent} • terms locked in English`);
});
document.addEventListener("click", () => $("#languageMenu").classList.remove("open"));

$$(".nav-item").forEach((item) => item.addEventListener("click", () => {
  $$(".nav-item").forEach((nav) => nav.classList.remove("active"));
  item.classList.add("active");
  showToast(`${item.textContent.trim()} view selected`);
}));

let modalAction = null;

function openModal(kicker, title, text, primary, action) {
  $("#modalKicker").textContent = kicker;
  $("#modalTitle").textContent = title;
  $("#modalText").textContent = text;
  $("#modalPrimary").textContent = primary;
  modalAction = action || null;
  $("#modalBackdrop").classList.add("open");
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = /[\u0900-\u097F]/.test(text) ? "hi-IN" : "en-IN";
  speechSynthesis.speak(u);
}

async function askTutor(question, spoken) {
  showToast("Sankalp is thinking…");
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: question })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    openModal("SANKALP ANSWER", question.slice(0, 60), data.reply, "Close", () => {
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    });
    if (spoken) speak(data.reply);
  } catch (err) {
    showToast(`Error: ${err.message}`);
  }
}

$("#promptForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("#promptInput");
  const question = input.value.trim();
  if (!question) {
    showToast("Try asking about a concept or problem");
    input.focus();
    return;
  }
  input.value = "";
  askTutor(question, false);
});

$("#voiceButton").addEventListener("click", () => {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    showToast("Voice is not supported in this browser. Try Chrome.");
    return;
  }
  const rec = new Recognition();
  rec.lang = $("#languageActive").textContent.trim().startsWith("EN") ? "en-IN" : "hi-IN";
  rec.interimResults = false;
  rec.onstart = () => showToast("Listening… bolo");
  rec.onerror = () => showToast("Could not hear you. Check the microphone permission.");
  rec.onresult = (e) => askTutor(e.results[0][0].transcript, true);
  rec.start();
});

$("#cameraButton").addEventListener("click", () => showToast("Opening homework camera"));
$("#attachButton").addEventListener("click", () => showToast("Choose an image or PDF"));
$("#latexButton").addEventListener("click", () => {
  const input = $("#promptInput");
  input.value += input.value && !input.value.endsWith(" ") ? " $x^2 + y^2 = r^2$" : "$x^2 + y^2 = r^2$";
  input.focus();
});
$("#modeChip").addEventListener("click", () => {
  const modes = ["Guided", "Intuition", "Bilingual", "Exam rigorous"];
  const label = $("#modeLabel");
  label.textContent = modes[(modes.indexOf(label.textContent) + 1) % modes.length];
  showToast(`Pedagogy mode: ${label.textContent}`);
});

$$(".subject-card").forEach((card) => card.addEventListener("click", () => showToast(`Opening ${card.dataset.subject}`)));
$$(".session-row").forEach((row) => row.addEventListener("click", () => showToast(`Resuming ${$("strong", row).textContent}`)));

$("#orbitalLab").addEventListener("click", () => openModal("SANKALP LAB", "Orbital explorer", "Rotate the model and compare the spherical 2s orbital with the perpendicular 2p lobes.", "Start guided tour"));
$("#quizLab").addEventListener("click", () => openModal("DAILY CHALLENGE", "2-min micro quiz", "A quick five-question check on your weak topics, tuned to your JEE preparation.", "Start quiz"));

function closeModal() {
  $("#modalBackdrop").classList.remove("open");
  if (modalAction) modalAction();
  modalAction = null;
}
$("#modalClose").addEventListener("click", closeModal);
$("#modalBackdrop").addEventListener("click", (event) => {
  if (event.target === $("#modalBackdrop")) closeModal();
});
$("#modalPrimary").addEventListener("click", () => {
  const wasAnswer = $("#modalKicker").textContent === "SANKALP ANSWER";
  closeModal();
  if (!wasAnswer) showToast("Lesson launched");
});
$("#trackPill").addEventListener("click", () => showToast("Academic track switcher"));
$("#notificationButton").addEventListener("click", () => showToast("You’re all caught up"));
$("#avatarButton").addEventListener("click", () => showToast("Profile menu"));
$("#viewAllSubjects").addEventListener("click", () => showToast("Showing all STEM subjects"));