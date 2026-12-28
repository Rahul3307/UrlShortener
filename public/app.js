const STORAGE_KEY = "pulselink_session_v1";

const state = {
  apiKey: null,
  username: null,
  urls: [],
  selectedTtl: "",
  filter: "all",
  sort: "newest",
  search: "",
  livePoll: false,
  pollTimer: null,
  countdownTimer: null,
  lastCreated: null,
  editingCode: null,
  deletingCode: null,
  statsCode: null,
};

const els = {
  healthBadge: document.getElementById("healthBadge"),
  healthText: document.getElementById("healthText"),
  authControls: document.getElementById("authControls"),
  livePollBtn: document.getElementById("livePollBtn"),
  keyManagerBtn: document.getElementById("keyManagerBtn"),
  userAvatar: document.getElementById("userAvatar"),
  navUsername: document.getElementById("navUsername"),
  logoutBtn: document.getElementById("logoutBtn"),

  authGate: document.getElementById("authGate"),
  tabRegister: document.getElementById("tabRegister"),
  tabLoginKey: document.getElementById("tabLoginKey"),
  registerForm: document.getElementById("registerForm"),
  registerUsername: document.getElementById("registerUsername"),
  registerSubmitBtn: document.getElementById("registerSubmitBtn"),
  loginKeyForm: document.getElementById("loginKeyForm"),
  existingApiKey: document.getElementById("existingApiKey"),
  loginKeySubmitBtn: document.getElementById("loginKeySubmitBtn"),

  studioWorkspace: document.getElementById("studioWorkspace"),

  shortenForm: document.getElementById("shortenForm"),
  originalUrlInput: document.getElementById("originalUrlInput"),
  addHttpsBtn: document.getElementById("addHttpsBtn"),
  urlValidityPill: document.getElementById("urlValidityPill"),
  shortenBtn: document.getElementById("shortenBtn"),
  ttlPills: document.querySelectorAll(".ttl-pill"),
  customTtlWrap: document.getElementById("customTtlWrap"),
  customTtlInput: document.getElementById("customTtlInput"),
  homeMaskedKey: document.getElementById("homeMaskedKey"),
  copyHomeKeyBtn: document.getElementById("copyHomeKeyBtn"),

  resultSpotlight: document.getElementById("resultSpotlight"),
  spotlightShortUrl: document.getElementById("spotlightShortUrl"),
  spotlightCopyBtn: document.getElementById("spotlightCopyBtn"),
  spotlightTestBtn: document.getElementById("spotlightTestBtn"),

  kpiActiveLinks: document.getElementById("kpiActiveLinks"),
  kpiTotalLinks: document.getElementById("kpiTotalLinks"),
  kpiTotalClicks: document.getElementById("kpiTotalClicks"),
  kpiExpiring: document.getElementById("kpiExpiring"),
  kpiTopLink: document.getElementById("kpiTopLink"),
  kpiTopClicks: document.getElementById("kpiTopClicks"),

  vaultCountBadge: document.getElementById("vaultCountBadge"),
  searchInput: document.getElementById("searchInput"),
  filterPills: document.querySelectorAll(".filter-pill"),
  sortSelect: document.getElementById("sortSelect"),
  refreshLinksBtn: document.getElementById("refreshLinksBtn"),
  linksList: document.getElementById("linksList"),
  emptyState: document.getElementById("emptyState"),
  emptyTitle: document.getElementById("emptyTitle"),
  emptyDesc: document.getElementById("emptyDesc"),
  sampleChips: document.getElementById("sampleChips"),

  modalBackdrop: document.getElementById("modalBackdrop"),
  statsModal: document.getElementById("statsModal"),
  statsCodeHeading: document.getElementById("statsCodeHeading"),
  statClicks: document.getElementById("statClicks"),
  statStatus: document.getElementById("statStatus"),
  statCreated: document.getElementById("statCreated"),
  statLastAccessed: document.getElementById("statLastAccessed"),
  statOriginalUrl: document.getElementById("statOriginalUrl"),
  statExpires: document.getElementById("statExpires"),

  editModal: document.getElementById("editModal"),
  editCodeHeading: document.getElementById("editCodeHeading"),
  editUrlForm: document.getElementById("editUrlForm"),
  editOriginalUrlInput: document.getElementById("editOriginalUrlInput"),
  saveEditBtn: document.getElementById("saveEditBtn"),

  keyModal: document.getElementById("keyModal"),
  modalUsername: document.getElementById("modalUsername"),
  revokeKeyBtn: document.getElementById("revokeKeyBtn"),

  deleteModal: document.getElementById("deleteModal"),
  deleteCodeHeading: document.getElementById("deleteCodeHeading"),
  confirmDeleteBtn: document.getElementById("confirmDeleteBtn"),

  toastStack: document.getElementById("toastStack"),
};

/* ---------- Utilities ---------- */

function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  const dot = document.createElement("span");
  dot.className = "toast-dot";
  const text = document.createElement("span");
  text.textContent = message;
  toast.append(dot, text);
  els.toastStack.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(6px)";
    toast.style.transition = "all 0.2s ease";
    setTimeout(() => toast.remove(), 220);
  }, 3200);
}

async function copyText(value, successMsg = "Copied to clipboard") {
  try {
    await navigator.clipboard.writeText(value);
    showToast(successMsg, "success");
  } catch {
    showToast("Could not access clipboard", "error");
  }
}

function isValidHttpUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isExpired(urlRecord) {
  if (!urlRecord.expiresAt) return false;
  return new Date(urlRecord.expiresAt).getTime() <= Date.now();
}

function formatRelative(dateInput) {
  if (!dateInput) return "Never";
  const diffSec = Math.floor((Date.now() - new Date(dateInput).getTime()) / 1000);
  if (diffSec < 5) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function formatCountdown(expiresAt) {
  if (!expiresAt) return "Never expires";
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (d > 0) return `Expires in ${d}d ${h}h`;
  if (h > 0) return `Expires in ${h}h ${m}m`;
  if (m > 0) return `Expires in ${m}m ${String(s).padStart(2, "0")}s`;
  return `Expires in ${s}s`;
}

function maskKey(key) {
  if (!key) return "";
  if (key.length <= 12) return "••••••••";
  return `${key.slice(0, 6)}••••••••••••${key.slice(-6)}`;
}

/* ---------- API Client ---------- */

async function apiFetch(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (state.apiKey && options.auth !== false) {
    headers["x-api-key"] = state.apiKey;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (res.status === 401 && options.auth !== false && state.apiKey) {
    clearSession();
    showToast("Session expired or API key invalid (server may have restarted).", "error");
    throw new Error(data?.message || "Unauthorized");
  }

  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }

  return data;
}

async function checkHealth() {
  const start = performance.now();
  try {
    const res = await apiFetch("/api/health", { auth: false });
    const ms = Math.max(1, Math.round(performance.now() - start));
    els.healthBadge.classList.remove("offline");
    els.healthBadge.classList.add("online");
    els.healthText.textContent = res.success ? `API Online · ${ms}ms` : "API Degraded";
  } catch {
    els.healthBadge.classList.remove("online");
    els.healthBadge.classList.add("offline");
    els.healthText.textContent = "API Offline";
  }
}

/* ---------- Session Management ---------- */

function saveSession(apiKey, username) {
  state.apiKey = apiKey;
  state.username = username;
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ apiKey, username }));
}

function clearSession() {
  state.apiKey = null;
  state.username = null;
  state.urls = [];
  state.lastCreated = null;
  stopLivePoll();
  localStorage.removeItem(STORAGE_KEY);
  els.resultSpotlight.classList.add("hidden");
  renderAuthView();
}

function renderAuthView() {
  const signedIn = Boolean(state.apiKey && state.username);
  els.authGate.classList.toggle("hidden", signedIn);
  els.studioWorkspace.classList.toggle("hidden", !signedIn);
  els.authControls.classList.toggle("hidden", !signedIn);

  if (signedIn) {
    els.navUsername.textContent = `@${state.username}`;
    els.userAvatar.textContent = state.username.slice(0, 1).toUpperCase();
    els.homeMaskedKey.textContent = maskKey(state.apiKey);
  } else {
    els.homeMaskedKey.textContent = "";
  }
}

async function bootstrapSession() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    renderAuthView();
    return;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed?.apiKey) {
      renderAuthView();
      return;
    }
    state.apiKey = parsed.apiKey;
    const me = await apiFetch("/api/users/me");
    saveSession(parsed.apiKey, me.username);
    renderAuthView();
    await loadUserUrls();
  } catch {
    clearSession();
  }
}

/* ---------- Data Loading & Rendering ---------- */

async function loadUserUrls(showSpinner = false) {
  if (!state.apiKey) return;
  if (showSpinner) els.refreshLinksBtn.classList.add("spinning");
  try {
    const data = await apiFetch("/api/users/urls");
    state.urls = Array.isArray(data.urls) ? data.urls : [];
    renderStudio();
  } catch (err) {
    if (err.message !== "Unauthorized") {
      showToast(err.message, "error");
    }
  } finally {
    els.refreshLinksBtn.classList.remove("spinning");
  }
}

function renderStudio() {
  renderKpis();
  renderLinks();
}

function renderKpis() {
  const total = state.urls.length;
  const active = state.urls.filter((u) => !isExpired(u)).length;
  const clicks = state.urls.reduce((sum, u) => sum + (u.clicks || 0), 0);
  const expiring = state.urls.filter((u) => u.expiresAt && !isExpired(u)).length;

  const top = [...state.urls].sort((a, b) => (b.clicks || 0) - (a.clicks || 0))[0];

  els.kpiActiveLinks.textContent = String(active);
  els.kpiTotalLinks.textContent = `${total} total stored`;
  els.kpiTotalClicks.textContent = String(clicks);
  els.kpiExpiring.textContent = String(expiring);

  if (top && top.clicks > 0) {
    els.kpiTopLink.textContent = `/${top.shortCode}`;
    els.kpiTopClicks.textContent = `${top.clicks} ${top.clicks === 1 ? "click" : "clicks"}`;
  } else {
    els.kpiTopLink.textContent = "—";
    els.kpiTopClicks.textContent = "No clicks recorded yet";
  }
}

function getFilteredSortedUrls() {
  const q = state.search.trim().toLowerCase();
  const filtered = state.urls.filter((u) => {
    const expired = isExpired(u);
    if (state.filter === "active" && expired) return false;
    if (state.filter === "expiring" && (!u.expiresAt || expired)) return false;
    if (state.filter === "expired" && !expired) return false;

    if (q) {
      const codeMatch = u.shortCode.toLowerCase().includes(q);
      const urlMatch = u.originalUrl.toLowerCase().includes(q);
      if (!codeMatch && !urlMatch) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (state.sort === "clicks") {
      return (b.clicks || 0) - (a.clicks || 0);
    }
    if (state.sort === "accessed") {
      const ta = a.lastAccessed ? new Date(a.lastAccessed).getTime() : 0;
      const tb = b.lastAccessed ? new Date(b.lastAccessed).getTime() : 0;
      return tb - ta;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return filtered;
}

function renderLinks() {
  const items = getFilteredSortedUrls();
  els.vaultCountBadge.textContent = String(items.length);
  els.linksList.replaceChildren();

  if (items.length === 0) {
    els.emptyState.classList.remove("hidden");
    if (state.urls.length > 0) {
      els.emptyTitle.textContent = "No matching links";
      els.emptyDesc.textContent = "Try clearing your search query or switching the status filter.";
      els.sampleChips.classList.add("hidden");
    } else {
      els.emptyTitle.textContent = "No shortened links yet";
      els.emptyDesc.innerHTML = "Paste any <code>http://</code> or <code>https://</code> URL above to mint your first short code, or try a quick sample:";
      els.sampleChips.classList.remove("hidden");
    }
    return;
  }

  els.emptyState.classList.add("hidden");

  const fragment = document.createDocumentFragment();
  for (const item of items) {
    fragment.appendChild(buildLinkRow(item));
  }
  els.linksList.appendChild(fragment);
}

function buildLinkRow(item) {
  const expired = isExpired(item);
  const fullShortUrl = `${window.location.origin}/${item.shortCode}`;

  const row = document.createElement("article");
  row.className = `link-row${expired ? " expired" : ""}`;

  // Main column
  const main = document.createElement("div");
  main.className = "link-main";

  const shortLine = document.createElement("div");
  shortLine.className = "link-short-line";

  const shortAnchor = document.createElement("a");
  shortAnchor.className = "short-anchor";
  shortAnchor.href = fullShortUrl;
  shortAnchor.target = "_blank";
  shortAnchor.rel = "noopener noreferrer";
  shortAnchor.textContent = `/${item.shortCode}`;
  shortAnchor.addEventListener("click", () => {
    setTimeout(() => loadUserUrls(), 800);
  });

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "mini-copy";
  copyBtn.textContent = "Copy";
  copyBtn.addEventListener("click", () => copyText(fullShortUrl, `Copied /${item.shortCode}`));

  shortLine.append(shortAnchor, copyBtn);

  const origAnchor = document.createElement("a");
  origAnchor.className = "original-url";
  origAnchor.href = item.originalUrl;
  origAnchor.target = "_blank";
  origAnchor.rel = "noopener noreferrer";
  origAnchor.title = item.originalUrl;
  origAnchor.textContent = item.originalUrl;

  const timestamps = document.createElement("div");
  timestamps.className = "link-timestamps";
  const createdSpan = document.createElement("span");
  createdSpan.textContent = `Created ${formatRelative(item.createdAt)}`;
  const accessedSpan = document.createElement("span");
  accessedSpan.textContent = `Last click: ${formatRelative(item.lastAccessed)}`;
  timestamps.append(createdSpan, accessedSpan);

  main.append(shortLine, origAnchor, timestamps);

  // Clicks pill
  const clicksPill = document.createElement("span");
  clicksPill.className = "click-pill";
  clicksPill.textContent = `${item.clicks || 0} ${item.clicks === 1 ? "click" : "clicks"}`;

  // TTL badge
  const ttlBadge = document.createElement("span");
  ttlBadge.className = "ttl-badge";
  if (expired) {
    ttlBadge.classList.add("expired");
    ttlBadge.textContent = "Expired";
  } else if (item.expiresAt) {
    ttlBadge.classList.add("expiring");
    ttlBadge.dataset.expiresAt = item.expiresAt;
    ttlBadge.textContent = formatCountdown(item.expiresAt);
  } else {
    ttlBadge.textContent = "Never expires";
  }

  // Actions
  const actions = document.createElement("div");
  actions.className = "row-actions";

  const statsBtn = document.createElement("button");
  statsBtn.type = "button";
  statsBtn.className = "ghost-btn";
  statsBtn.textContent = "Stats";
  statsBtn.addEventListener("click", () => openStatsModal(item.shortCode));

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "ghost-btn";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => openEditModal(item));

  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "ghost-btn";
  delBtn.style.color = "#fda4af";
  delBtn.textContent = "Delete";
  delBtn.addEventListener("click", () => openDeleteModal(item.shortCode));

  actions.append(statsBtn, editBtn, delBtn);

  row.append(main, clicksPill, ttlBadge, actions);
  return row;
}

/* ---------- Timers ---------- */

function startCountdownTicker() {
  if (state.countdownTimer) clearInterval(state.countdownTimer);
  state.countdownTimer = setInterval(() => {
    const badges = document.querySelectorAll(".ttl-badge[data-expires-at]");
    let expiredNow = false;
    badges.forEach((badge) => {
      const expiresAt = badge.dataset.expiresAt;
      const text = formatCountdown(expiresAt);
      badge.textContent = text;
      if (text === "Expired" && !badge.classList.contains("expired")) {
        expiredNow = true;
      }
    });
    if (expiredNow) {
      renderStudio();
    }
  }, 1000);
}

function stopLivePoll() {
  state.livePoll = false;
  els.livePollBtn.classList.remove("active");
  if (state.pollTimer) {
    clearInterval(state.pollTimer);
    state.pollTimer = null;
  }
}

function toggleLivePoll() {
  if (state.livePoll) {
    stopLivePoll();
    showToast("Live auto-refresh paused");
  } else {
    state.livePoll = true;
    els.livePollBtn.classList.add("active");
    loadUserUrls();
    state.pollTimer = setInterval(() => loadUserUrls(), 5000);
    showToast("Live telemetry enabled (every 5s)", "success");
  }
}

/* ---------- Modals ---------- */

function openModal(modalEl) {
  closeAllModals();
  els.modalBackdrop.classList.remove("hidden");
  modalEl.classList.remove("hidden");
}

function closeAllModals() {
  els.modalBackdrop.classList.add("hidden");
  [els.statsModal, els.editModal, els.keyModal, els.deleteModal].forEach((m) =>
    m.classList.add("hidden")
  );
}

async function openStatsModal(shortCode) {
  state.statsCode = shortCode;
  els.statsCodeHeading.textContent = `/${shortCode}`;
  els.statClicks.textContent = "—";
  els.statStatus.textContent = "Loading…";
  els.statStatus.style.color = "var(--text-muted)";
  els.statCreated.textContent = "—";
  els.statLastAccessed.textContent = "—";
  els.statOriginalUrl.textContent = "Loading…";
  els.statOriginalUrl.href = "#";
  els.statExpires.textContent = "—";
  openModal(els.statsModal);

  try {
    const res = await apiFetch(`/api/stats/${encodeURIComponent(shortCode)}`);
    const d = res.data;
    els.statClicks.textContent = String(d.clicks ?? 0);
    const expired = isExpired(d);
    els.statStatus.textContent = expired ? "Expired" : "Active";
    els.statStatus.style.color = expired ? "var(--rose)" : "var(--emerald)";
    els.statCreated.textContent = new Date(d.createdAt).toLocaleString();
    els.statLastAccessed.textContent = d.lastAccessed
      ? `${formatRelative(d.lastAccessed)} (${new Date(d.lastAccessed).toLocaleTimeString()})`
      : "Never";
    els.statOriginalUrl.textContent = d.originalUrl;
    els.statOriginalUrl.href = d.originalUrl;
    els.statExpires.textContent = d.expiresAt
      ? `${formatCountdown(d.expiresAt)} · ${new Date(d.expiresAt).toLocaleString()}`
      : "Never expires";
  } catch (err) {
    showToast(err.message, "error");
    closeAllModals();
  }
}

function openEditModal(item) {
  state.editingCode = item.shortCode;
  els.editCodeHeading.textContent = `/${item.shortCode}`;
  els.editOriginalUrlInput.value = item.originalUrl;
  openModal(els.editModal);
  setTimeout(() => els.editOriginalUrlInput.focus(), 50);
}

function openKeyModal() {
  els.modalUsername.textContent = `@${state.username}`;
  openModal(els.keyModal);
}

function openDeleteModal(shortCode) {
  state.deletingCode = shortCode;
  els.deleteCodeHeading.textContent = `/${shortCode}`;
  openModal(els.deleteModal);
}

/* ---------- Event Listeners ---------- */

els.healthBadge.addEventListener("click", checkHealth);

els.copyHomeKeyBtn.addEventListener("click", () => {
  if (state.apiKey) {
    copyText(state.apiKey, "API key copied");
  }
});

// Auth tabs
els.tabRegister.addEventListener("click", () => {
  els.tabRegister.classList.add("active");
  els.tabLoginKey.classList.remove("active");
  els.registerForm.classList.remove("hidden");
  els.loginKeyForm.classList.add("hidden");
  els.registerUsername.focus();
});

els.tabLoginKey.addEventListener("click", () => {
  els.tabLoginKey.classList.add("active");
  els.tabRegister.classList.remove("active");
  els.loginKeyForm.classList.remove("hidden");
  els.registerForm.classList.add("hidden");
  els.existingApiKey.focus();
});

// Register
els.registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const username = els.registerUsername.value.trim();
  if (!username) {
    showToast("Please enter a username", "error");
    return;
  }

  els.registerSubmitBtn.disabled = true;
  try {
    const res = await apiFetch("/api/users/register", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ username }),
    });
    saveSession(res.apiKey, username);
    els.registerUsername.value = "";
    renderAuthView();
    showToast(`Workspace @${username} created!`, "success");
    await loadUserUrls();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    els.registerSubmitBtn.disabled = false;
  }
});

// Connect existing key
els.loginKeyForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const key = els.existingApiKey.value.trim();
  if (!key) return;

  els.loginKeySubmitBtn.disabled = true;
  try {
    const me = await apiFetch("/api/users/me", {
      auth: false,
      headers: { "x-api-key": key },
    });
    saveSession(key, me.username);
    els.existingApiKey.value = "";
    renderAuthView();
    showToast(`Connected as @${me.username}`, "success");
    await loadUserUrls();
  } catch (err) {
    showToast(err.message || "Invalid API key", "error");
  } finally {
    els.loginKeySubmitBtn.disabled = false;
  }
});

els.logoutBtn.addEventListener("click", () => {
  clearSession();
  showToast("Signed out of workspace");
});

els.livePollBtn.addEventListener("click", toggleLivePoll);
els.keyManagerBtn.addEventListener("click", openKeyModal);

// Omnibar validation
function updateUrlValidationUI() {
  const val = els.originalUrlInput.value.trim();
  if (!val) {
    els.urlValidityPill.classList.add("hidden");
    els.addHttpsBtn.classList.add("hidden");
    return;
  }
  const valid = isValidHttpUrl(val);
  els.urlValidityPill.classList.remove("hidden", "valid", "invalid");
  if (valid) {
    els.urlValidityPill.classList.add("valid");
    els.urlValidityPill.textContent = "Valid URL";
    els.addHttpsBtn.classList.add("hidden");
  } else {
    els.urlValidityPill.classList.add("invalid");
    els.urlValidityPill.textContent = "Needs http(s)://";
    const looksLikeDomain = /^[\w.-]+\.[a-z]{2,}/i.test(val) && !val.includes("://");
    els.addHttpsBtn.classList.toggle("hidden", !looksLikeDomain);
  }
}

els.originalUrlInput.addEventListener("input", updateUrlValidationUI);

els.addHttpsBtn.addEventListener("click", () => {
  const val = els.originalUrlInput.value.trim();
  if (val && !val.includes("://")) {
    els.originalUrlInput.value = `https://${val}`;
    updateUrlValidationUI();
    els.originalUrlInput.focus();
  }
});

// TTL selector
els.ttlPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    els.ttlPills.forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    state.selectedTtl = pill.dataset.ttl;
    const isCustom = state.selectedTtl === "custom";
    els.customTtlWrap.classList.toggle("hidden", !isCustom);
    if (isCustom) {
      els.customTtlInput.focus();
    }
  });
});

// Shorten URL submit
els.shortenForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const originalUrl = els.originalUrlInput.value.trim();

  if (!isValidHttpUrl(originalUrl)) {
    showToast("Please provide a valid http:// or https:// URL", "error");
    els.originalUrlInput.focus();
    return;
  }

  const payload = { originalUrl };
  if (state.selectedTtl === "custom") {
    const customSec = Number(els.customTtlInput.value);
    if (!Number.isFinite(customSec) || customSec <= 0) {
      showToast("Enter a positive expiration time in seconds", "error");
      els.customTtlInput.focus();
      return;
    }
    payload.expiresIn = customSec;
  } else if (state.selectedTtl) {
    payload.expiresIn = Number(state.selectedTtl);
  }

  els.shortenBtn.disabled = true;
  try {
    const res = await apiFetch("/api/shorten", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    state.lastCreated = res;
    els.spotlightShortUrl.textContent = res.shortURL;
    els.spotlightShortUrl.href = res.shortURL;
    els.resultSpotlight.classList.remove("hidden");
    els.originalUrlInput.value = "";
    updateUrlValidationUI();
    showToast(`Created /${res.shortCode}`, "success");
    await loadUserUrls();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    els.shortenBtn.disabled = false;
  }
});

// Spotlight actions
els.spotlightCopyBtn.addEventListener("click", () => {
  if (state.lastCreated?.shortURL) {
    copyText(state.lastCreated.shortURL, "Short URL copied!");
  }
});

els.spotlightTestBtn.addEventListener("click", () => {
  if (state.lastCreated?.shortURL) {
    window.open(state.lastCreated.shortURL, "_blank", "noopener,noreferrer");
    setTimeout(() => loadUserUrls(), 800);
  }
});

// Vault controls
els.searchInput.addEventListener("input", (e) => {
  state.search = e.target.value;
  renderLinks();
});

els.filterPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    els.filterPills.forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    state.filter = pill.dataset.filter;
    renderLinks();
  });
});

els.sortSelect.addEventListener("change", (e) => {
  state.sort = e.target.value;
  renderLinks();
});

els.refreshLinksBtn.addEventListener("click", () => loadUserUrls(true));

// Sample URL quick-fill
els.sampleChips.addEventListener("click", (e) => {
  const chip = e.target.closest(".sample-chip");
  if (!chip) return;
  els.originalUrlInput.value = chip.dataset.url;
  updateUrlValidationUI();
  els.originalUrlInput.focus();
});

// Edit Modal submit
els.editUrlForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const originalUrl = els.editOriginalUrlInput.value.trim();
  if (!isValidHttpUrl(originalUrl)) {
    showToast("Please enter a valid http:// or https:// URL", "error");
    return;
  }

  els.saveEditBtn.disabled = true;
  try {
    await apiFetch(`/api/users/urls/${encodeURIComponent(state.editingCode)}`, {
      method: "PATCH",
      body: JSON.stringify({ originalUrl }),
    });
    closeAllModals();
    showToast(`Updated /${state.editingCode}`, "success");
    await loadUserUrls();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    els.saveEditBtn.disabled = false;
  }
});

// Revoke access
els.revokeKeyBtn.addEventListener("click", async () => {
  els.revokeKeyBtn.disabled = true;
  try {
    await apiFetch("/api/users/api-key", { method: "DELETE" });
    closeAllModals();
    clearSession();
    showToast("Workspace access revoked", "success");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    els.revokeKeyBtn.disabled = false;
  }
});

// Delete modal confirm
els.confirmDeleteBtn.addEventListener("click", async () => {
  if (!state.deletingCode) return;
  els.confirmDeleteBtn.disabled = true;
  try {
    await apiFetch(`/api/urls/${encodeURIComponent(state.deletingCode)}`, {
      method: "DELETE",
    });
    const code = state.deletingCode;
    closeAllModals();
    if (state.lastCreated?.shortCode === code) {
      els.resultSpotlight.classList.add("hidden");
    }
    showToast(`Deleted /${code}`, "success");
    await loadUserUrls();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    els.confirmDeleteBtn.disabled = false;
  }
});

// Modal close listeners
els.modalBackdrop.addEventListener("click", closeAllModals);
document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", closeAllModals);
});

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeAllModals();
    return;
  }
  if (
    e.key === "/" &&
    document.activeElement.tagName !== "INPUT" &&
    document.activeElement.tagName !== "TEXTAREA" &&
    state.apiKey
  ) {
    e.preventDefault();
    els.originalUrlInput.focus();
  }
});

/* ---------- Boot ---------- */
checkHealth();
startCountdownTicker();
bootstrapSession();
