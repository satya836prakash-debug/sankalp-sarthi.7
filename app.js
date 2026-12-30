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

$("#promptForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("#promptInput");
  if (!input.value.trim()) {
    showToast("Try asking about a concept or problem");
    input.focus();
    return;
  }
  showToast("Starting your guided tutoring session…");
  input.value = "";
});

$("#voiceButton").addEventListener("click", () => openModal("VOICE LIVE", "Live tutor", "Connected to the voice workspace. Your tutor is ready to listen.", "Join live session"));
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

function openModal(kicker, title, text, primary) {
  $("#modalKicker").textContent = kicker;
  $("#modalTitle").textContent = title;
  $("#modalText").textContent = text;
  $("#modalPrimary").textContent = primary;
  $("#modalBackdrop").classList.add("open");
}
$("#orbitalLab").addEventListener("click", () => openModal("SANKALP LAB", "Orbital explorer", "Rotate the model and compare the spherical 2s orbital with the perpendicular 2p lobes.", "Start guided tour"));
$("#quizLab").addEventListener("click", () => openModal("DAILY CHALLENGE", "2-min micro quiz", "A quick five-question check on your weak topics, tuned to your JEE preparation.", "Start quiz"));
$("#modalClose").addEventListener("click", () => $("#modalBackdrop").classList.remove("open"));
$("#modalBackdrop").addEventListener("click", (event) => {
  if (event.target === $("#modalBackdrop")) $("#modalBackdrop").classList.remove("open");
});
$("#modalPrimary").addEventListener("click", () => {
  $("#modalBackdrop").classList.remove("open");
  showToast("Lesson launched");
});
$("#trackPill").addEventListener("click", () => showToast("Academic track switcher"));
$("#notificationButton").addEventListener("click", () => showToast("You’re all caught up"));
$("#avatarButton").addEventListener("click", () => showToast("Profile menu"));
$("#viewAllSubjects").addEventListener("click", () => showToast("Showing all STEM subjects"));
