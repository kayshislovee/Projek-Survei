/**
 * script.js — Frontend Survei SMK × Kuliah
 * Fetch data dari Python backend (/api/data) lalu update UI.
 */

// ============================================================
// KONFIGURASI
// ============================================================

// Jika server Python jalan di port berbeda, ganti di sini.
// Kalau file HTML dibuka langsung dari Flask, bisa pakai "/api/data"
const API_URL = "/api/data";

// Interval refresh otomatis (ms). Default: 60 detik.
const REFRESH_INTERVAL = 60_000;

// ============================================================
// TOAST NOTIFICATION
// ============================================================

let toastEl = null;

function showToast(msg, type = "info") {
  if (!toastEl) {
    toastEl = document.createElement("div");
    toastEl.className = "toast";
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = msg;
  toastEl.className = `toast ${type}`;
  // force reflow
  toastEl.getBoundingClientRect();
  toastEl.classList.add("show");
  clearTimeout(toastEl._timer);
  toastEl._timer = setTimeout(() => toastEl.classList.remove("show"), 3500);
}

// ============================================================
// SET LOADING STATE
// ============================================================

function setLoading(isLoading) {
  const ids = [
    "hero-pct", "hero-total", "hero-updated",
    "stat-sejalur", "pct-sejalur",
    "stat-tidak",   "pct-tidak",
    "stat-total",
    "donut-pct", "leg-sejalur", "leg-tidak",
  ];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle("loading", isLoading);
  });

  const btn = document.getElementById("refresh-btn");
  if (btn) btn.disabled = isLoading;
}

// ============================================================
// UPDATE UI
// ============================================================

function updateUI(data) {
  const { sejalur, tidak, total, pct_sejalur, pct_tidak, updated } = data;

  // --- Hero card ---
  setText("hero-pct",     pct_sejalur + "%");
  setText("hero-total",   total);
  setText("hero-updated", updated);
  setWidth("hero-bar",    pct_sejalur);

  // --- Result cards ---
  setText("stat-sejalur", sejalur);
  setText("pct-sejalur",  pct_sejalur + "%");
  setWidth("bar-sejalur", pct_sejalur);

  setText("stat-tidak",   tidak);
  setText("pct-tidak",    pct_tidak + "%");
  setWidth("bar-tidak",   pct_tidak);

  setText("stat-total",   total);

  // --- Donut chart ---
  setText("donut-pct", pct_sejalur + "%");
  setText("leg-sejalur", sejalur + " orang");
  setText("leg-tidak",   tidak + " orang");
  updateDonut(pct_sejalur);
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.remove("loading");
    el.textContent = val;
  }
}

function setWidth(id, pct) {
  const el = document.getElementById(id);
  if (el) el.style.width = pct + "%";
}

// ============================================================
// DONUT CHART
// ============================================================
// Circumference = 2 * π * r = 2 * 3.14159 * 64 ≈ 402.12

const CIRC = 402.12;

function updateDonut(pctSejalur) {
  const pctTidak = 100 - pctSejalur;

  const lenSejalur = (pctSejalur / 100) * CIRC;
  const lenTidak   = (pctTidak   / 100) * CIRC;

  // "tidak" digambar dulu (dari offset 0)
  const segTidak   = document.getElementById("seg-tidak");
  const segSejalur = document.getElementById("seg-sejalur");

  if (segTidak) {
    segTidak.setAttribute("stroke-dasharray", `${lenTidak} ${CIRC - lenTidak}`);
    segTidak.setAttribute("stroke-dashoffset", "0");
  }

  if (segSejalur) {
    // offset negatif agar mulai setelah segmen "tidak"
    segSejalur.setAttribute("stroke-dasharray", `${lenSejalur} ${CIRC - lenSejalur}`);
    segSejalur.setAttribute("stroke-dashoffset", `${-lenTidak}`);
  }
}

// ============================================================
// FETCH DATA
// ============================================================

async function fetchData() {
  setLoading(true);
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();

    if (json.status !== "ok") throw new Error(json.message || "Error dari server");

    updateUI(json.data);
    showToast("✓ Data berhasil diperbarui", "success");
  } catch (err) {
    console.error("fetchData error:", err);
    showToast("⚠ Gagal memuat data: " + err.message, "error");
  } finally {
    setLoading(false);
  }
}

// ============================================================
// INIT
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  // Fetch pertama kali
  fetchData();

  // Auto-refresh setiap 60 detik
  setInterval(fetchData, REFRESH_INTERVAL);
});