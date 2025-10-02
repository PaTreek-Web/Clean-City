/* --------------------------------------------------------------
   pledge.js – Core logic for CleanCity “Make a Pledge” page
   --------------------------------------------------------------
   What it does
   ----------
   • Store pledges in localStorage (key: "cleanCityPledges")
   • Render the pledge list, counters, progress bars & badges
   • Handle the main form submit + quick‑pledge buttons
   • Show a Bootstrap toast on successful add / delete
   • Simple validation & UI feedback
   -------------------------------------------------------------- */

(() => {
  // ---------- 1️⃣ CONSTANTS & SELECTORS ----------
  const STORAGE_KEY = "cleanCityPledges";

  const form = document.getElementById("pledgeForm");
  const categorySel = document.getElementById("pledgeCategory");
  const quantityInp = document.getElementById("pledgeQuantity");
  const actionInp = document.getElementById("pledgeAction");

  const quickButtons = document.querySelectorAll(".quick-pledge");

  const listContainer = document.getElementById("pledgesList");
  const noPledgesMsg = document.getElementById("noPledges");
  const pledgeCountBadge = document.getElementById("pledgeCount");

  const totalPledgesEl = document.getElementById("totalPledges");
  const yourPledgesEl = document.getElementById("yourPledges");
  const weeklyGoalEl = document.getElementById("weeklyGoal");

  const pledgeMakerProgress = document.getElementById("pledgeMakerProgress");
  const pledgeMakerBar = document.getElementById("pledgeMakerBar");
  const commitmentProgress = document.getElementById("commitmentProgress");
  const commitmentBar = document.getElementById("commitmentBar");
  const earnedBadgesDiv = document.getElementById("earnedBadges");

  const toastContainer = document.getElementById("pledgeToast");

  // ---------- 2️⃣ DATA MODEL ----------
  // A pledge = { id, category, quantity, action, date }
  const loadPledges = () => {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  };

  const savePledges = (arr) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
  };

  let pledges = loadPledges(); // in‑memory copy

  // ---------- 3️⃣ UI RENDERING ----------
  const renderList = () => {
    // Clear list
    listContainer.innerHTML = "";

    if (pledges.length === 0) {
      noPledgesMsg.style.display = "block";
      pledgeCountBadge.textContent = "0";
      return;
    }

    noPledgesMsg.style.display = "none";
    pledgeCountBadge.textContent = pledges.length;

    // Create a list‑group item for each pledge
    pledges.forEach((p) => {
      const item = document.createElement("div");
      item.className = "list-group-item d-flex justify-content-between align-items-start";
      item.dataset.id = p.id;

      const left = document.createElement("div");
      left.innerHTML = `
        <h6 class="mb-1 text-capitalize">${p.category}</h6>
        <small class="text-muted">Qty / wk: <strong>${p.quantity}</strong></small><br>
        <small class="text-muted">${p.action}</small>
      `;

      const right = document.createElement("div");
      right.className = "ms-3 text-end";

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-sm btn-outline-danger";
      delBtn.innerHTML = `<i class="bi bi-x-lg"></i>`;
      delBtn.title = "Remove pledge";

      delBtn.addEventListener("click", () => deletePledge(p.id));

      right.appendChild(delBtn);
      item.appendChild(left);
      item.appendChild(right);
      listContainer.appendChild(item);
    });
  };

  const renderStats = () => {
    const total = pledges.length;
    const weeklyItems = pledges.reduce((sum, p) => sum + Number(p.quantity), 0);

    totalPledgesEl.textContent = total;
    yourPledgesEl.textContent = total; // same for now (no multi‑user)
    weeklyGoalEl.textContent = weeklyItems;

    // ---- Progress bars ----
    // Pledge Maker: 5 pledges → 100%
    const makerTarget = 5;
    const makerPct = Math.min((total / makerTarget) * 100, 100);
    pledgeMakerBar.style.width = `${makerPct}%`;
    pledgeMakerProgress.textContent = `${total}/${makerTarget} pledges`;

    // Commitment Champion: 100 weekly items → 100%
    const commitTarget = 100;
    const commitPct = Math.min((weeklyItems / commitTarget) * 100, 100);
    commitmentBar.style.width = `${commitPct}%`;
    commitmentProgress.textContent = `${weeklyItems}/${commitTarget} weekly items`;

    // ---- Badges ----
    const badges = [];

    if (total >= 5) {
      badges.push(`
        <span class="badge bg-success me-2 mb-2">
          <i class="bi bi-award me-1"></i>Pledge Maker
        </span>`);
    }
    if (weeklyItems >= 100) {
      badges.push(`
        <span class="badge bg-primary me-2 mb-2">
          <i class="bi bi-trophy me-1"></i>Commitment Champion
        </span>`);
    }

    earnedBadgesDiv.innerHTML = badges.join("");
  };

  const renderAll = () => {
    renderList();
    renderStats();
  };

  // ---------- 4️⃣ TOAST HELPERS ----------
  const showToast = (message, type = "success") => {
    // Bootstrap toast markup
    const toastEl = document.createElement("div");
    toastEl.className = `toast align-items-center text-bg-${type} border-0`;
    toastEl.role = "alert";
    toastEl.ariaLive = "assertive";
    toastEl.ariaAtomic = "true";

    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body">
          ${message}
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
    `;

    toastContainer.appendChild(toastEl);
    const bsToast = new bootstrap.Toast(toastEl, { delay: 3000 });
    bsToast.show();

    // Remove from DOM after hidden
    toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
  };

  // ---------- 5️⃣ PLEDGE LOGIC ----------
  const addPledge = (category, quantity, action) => {
    const newPledge = {
      id: Date.now().toString(), // simple unique id
      category,
      quantity: Number(quantity),
      action: action.trim(),
      date: new Date().toISOString(),
    };
    pledges.unshift(newPledge); // newest on top
    savePledges(pledges);
    renderAll();
    showToast("✅ Pledge added!", "success");
  };

  const deletePledge = (id) => {
    pledges = pledges.filter((p) => p.id !== id);
    savePledges(pledges);
    renderAll();
    showToast("❌ Pledge removed", "danger");
  };

  // ---------- 6️⃣ EVENT LISTENERS ----------
  // Form submit
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const category = categorySel.value.trim();
    const quantity = quantityInp.value.trim();
    const action = actionInp.value.trim();

    if (!category || !quantity || !action) {
      showToast("⚠️ Please fill in all fields.", "warning");
      return;
    }

    addPledge(category, quantity, action);

    // Reset form
    form.reset();
    // Optional: focus the first field again
    categorySel.focus();
  });

  // Quick‑pledge buttons
  quickButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const category = btn.dataset.category;
      const quantity = btn.dataset.quantity;
      const action = btn.dataset.action;

      addPledge(category, quantity, action);
    });
  });

  // ---------- 7️⃣ INITIAL RENDER ----------
  renderAll();
})();