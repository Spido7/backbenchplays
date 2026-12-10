// Reusable Pre-Game Rules Modal for all BackbenchPlays.in games

let modalEl = null;
let onConfirmCb = null;
let keyHandler = null;

function ensureModal() {
  if (modalEl) return modalEl;

  modalEl = document.createElement("div");
  modalEl.id = "rules-modal-overlay";
  modalEl.className = "rules-overlay hidden";
  modalEl.setAttribute("role", "dialog");
  modalEl.setAttribute("aria-modal", "true");
  modalEl.setAttribute("aria-labelledby", "rules-modal-title");

  modalEl.innerHTML = `
    <div class="rules-modal">
      <div class="rules-modal-head">
        <span id="rules-modal-tag" class="rules-tag">HOW TO PLAY</span>
        <button id="rules-modal-close" class="rules-close" type="button" aria-label="Close">&times;</button>
      </div>
      <h2 id="rules-modal-title" class="rules-title">Game Rules</h2>
      <ol id="rules-modal-list" class="rules-list"></ol>
      <div id="rules-modal-controls" class="rules-controls hidden"></div>
      <div class="rules-modal-actions">
        <button id="rules-modal-cancel" class="btn secondary" type="button">Cancel</button>
        <button id="rules-modal-start" class="btn primary" type="button">Start Match</button>
      </div>
    </div>
  `;

  document.body.appendChild(modalEl);

  // Close on backdrop click, X button, or Cancel
  modalEl.addEventListener("click", (e) => {
    if (e.target === modalEl) closeRulesModal();
  });
  modalEl.querySelector("#rules-modal-close").addEventListener("click", closeRulesModal);
  modalEl.querySelector("#rules-modal-cancel").addEventListener("click", closeRulesModal);

  // Confirm and launch
  modalEl.querySelector("#rules-modal-start").addEventListener("click", () => {
    const cb = onConfirmCb;
    closeRulesModal();
    if (typeof cb === "function") cb();
  });

  return modalEl;
}

export function showRulesModal({
  tag = "HOW TO PLAY",
  title = "Game Rules",
  rules = [],
  controlsText = "",
  confirmLabel = "Start Match",
  showCancel = true,
  onStart = null
}) {
  const el = ensureModal();
  onConfirmCb = onStart;

  el.querySelector("#rules-modal-tag").textContent = tag;
  el.querySelector("#rules-modal-title").textContent = title;

  const list = el.querySelector("#rules-modal-list");
  list.innerHTML = rules
    .map((rule, i) => `<li><span class="rule-num">${i + 1}</span><span>${rule}</span></li>`)
    .join("");

  const controlsBox = el.querySelector("#rules-modal-controls");
  if (controlsText) {
    controlsBox.innerHTML = `<strong>Controls:</strong> ${controlsText}`;
    controlsBox.classList.remove("hidden");
  } else {
    controlsBox.classList.add("hidden");
  }

  const startBtn = el.querySelector("#rules-modal-start");
  const cancelBtn = el.querySelector("#rules-modal-cancel");
  startBtn.textContent = confirmLabel;
  cancelBtn.classList.toggle("hidden", !showCancel);

  el.classList.remove("hidden");
  startBtn.focus();

  if (keyHandler) window.removeEventListener("keydown", keyHandler);
  keyHandler = (e) => {
    if (e.key === "Escape") {
      closeRulesModal();
    } else if (e.key === "Enter") {
      e.preventDefault();
      startBtn.click();
    }
  };
  window.addEventListener("keydown", keyHandler);
}

export function closeRulesModal() {
  if (!modalEl) return;
  modalEl.classList.add("hidden");
  onConfirmCb = null;
  if (keyHandler) {
    window.removeEventListener("keydown", keyHandler);
    keyHandler = null;
  }
}

export function isRulesModalOpen() {
  return Boolean(modalEl && !modalEl.classList.contains("hidden"));
}

