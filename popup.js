const API = "https://bounty.owockibot.xyz/bounties";
let wallets = [];
let darkMode = true;
let bountyCache = null;

// --- Storage ---
function save() {
  chrome.storage.local.set({ wallets, darkMode });
}
function load(cb) {
  chrome.storage.local.get(["wallets", "darkMode"], (d) => {
    wallets = d.wallets || [];
    darkMode = d.darkMode !== undefined ? d.darkMode : true;
    cb();
  });
}

// --- Theme ---
function applyTheme() {
  document.body.classList.toggle("light", !darkMode);
  document.getElementById("themeBtn").textContent = darkMode ? "\u2600" : "\u263D";
}

// --- Fetch Bounties ---
async function fetchBounties() {
  try {
    const res = await fetch(API);
    const json = await res.json();
    bountyCache = Array.isArray(json) ? json : json.data || json.bounties || [];
    return bountyCache;
  } catch {
    return bountyCache || [];
  }
}

function formatUSDC(raw) {
  const n = typeof raw === "string" ? parseFloat(raw) : raw;
  if (isNaN(n)) return 0;
  if (n > 10000) return n / 1e6;
  return n;
}

// --- Compute Stats Per Wallet ---
function computeStats(bounties) {
  const result = {};
  wallets.forEach((w) => {
    result[w] = { earned: 0, pending: 0, completed: 0, claimed: 0, bountyIds: [] };
  });

  for (const b of bounties) {
    const claimer = (b.claimedBy || "").toLowerCase();
    const w = wallets.find((x) => x.toLowerCase() === claimer);
    if (!w) continue;
    const s = result[w];
    s.bountyIds.push(b.id);
    if (b.status === "completed" || b.status === "approved" || b.status === "payment_failed") {
      s.completed++;
      s.earned += formatUSDC(b.reward || b.amount || 0);
    } else if (b.status === "submitted") {
      s.pending++;
      s.earned += formatUSDC(b.reward || b.amount || 0);
    } else if (b.status === "claimed") {
      s.claimed++;
    }
  }
  return result;
}

// --- Chart ---
function drawChart(bounties) {
  const canvas = document.getElementById("chart");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  // Build 7-day earnings
  const now = Date.now();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const dayStart = now - i * 86400000;
    const dayEnd = dayStart + 86400000;
    let total = 0;
    for (const b of bounties) {
      const claimer = (b.claimedBy || "").toLowerCase();
      if (!wallets.some((w) => w.toLowerCase() === claimer)) continue;
      const ts = b.updatedAt || b.claimedAt || 0;
      if (ts >= dayStart && ts < dayEnd && (b.status === "completed" || b.status === "approved" || b.status === "payment_failed" || b.status === "submitted")) {
        total += formatUSDC(b.reward || b.amount || 0);
      }
    }
    const d = new Date(dayStart);
    days.push({ label: (d.getMonth() + 1) + "/" + d.getDate(), value: total });
  }

  const maxVal = Math.max(...days.map((d) => d.value), 1);
  const padL = 40;
  const padR = 10;
  const padT = 10;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const isDark = darkMode;
  const textColor = isDark ? "#71717a" : "#666";
  const lineColor = isDark ? "#6366f1" : "#4f46e5";
  const fillColor = isDark ? "rgba(99,102,241,0.15)" : "rgba(79,70,229,0.1)";
  const gridColor = isDark ? "#1e2230" : "#e0e0e0";

  // Grid lines
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padT + (plotH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(W - padR, y);
    ctx.stroke();
  }

  // Y-axis labels
  ctx.fillStyle = textColor;
  ctx.font = "10px monospace";
  ctx.textAlign = "right";
  for (let i = 0; i <= 4; i++) {
    const y = padT + (plotH * i) / 4;
    const val = maxVal - (maxVal * i) / 4;
    ctx.fillText("$" + val.toFixed(0), padL - 4, y + 4);
  }

  // Points
  const points = days.map((d, i) => ({
    x: padL + (plotW * i) / (days.length - 1),
    y: padT + plotH - (d.value / maxVal) * plotH,
  }));

  // Fill
  ctx.beginPath();
  ctx.moveTo(points[0].x, padT + plotH);
  points.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(points[points.length - 1].x, padT + plotH);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();

  // Line
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  points.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Dots
  points.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = lineColor;
    ctx.fill();
  });

  // X labels
  ctx.fillStyle = textColor;
  ctx.font = "10px sans-serif";
  ctx.textAlign = "center";
  days.forEach((d, i) => {
    ctx.fillText(d.label, points[i].x, H - 4);
  });
}

// --- Render ---
async function render() {
  applyTheme();
  const bounties = await fetchBounties();
  const stats = computeStats(bounties);

  let totalEarned = 0;
  let totalPending = 0;
  let totalBounties = 0;

  Object.values(stats).forEach((s) => {
    totalEarned += s.earned;
    totalPending += s.pending;
    totalBounties += s.completed + s.pending + s.claimed;
  });

  document.getElementById("totalEarned").textContent = "$" + totalEarned.toFixed(2);
  document.getElementById("totalPending").textContent = totalPending;
  document.getElementById("totalBounties").textContent = totalBounties;

  const list = document.getElementById("walletList");
  list.innerHTML = wallets
    .map((w) => {
      const s = stats[w] || { earned: 0, completed: 0, pending: 0, claimed: 0 };
      return (
        '<div class="wallet-item"><div><div class="addr">' +
        w.slice(0, 6) + "..." + w.slice(-4) +
        '</div><div class="info">' + s.completed + " completed, " + s.pending + " pending, " + s.claimed + " claimed" +
        '</div></div><div style="display:flex;align-items:center;gap:8px"><span class="earned">$' +
        s.earned.toFixed(2) +
        '</span><button class="remove" data-w="' + w + '">&times;</button></div></div>'
      );
    })
    .join("");

  list.querySelectorAll(".remove").forEach((btn) => {
    btn.addEventListener("click", () => {
      wallets = wallets.filter((w) => w !== btn.dataset.w);
      save();
      render();
    });
  });

  drawChart(bounties);
  document.getElementById("status").textContent = "Last updated: " + new Date().toLocaleTimeString();
}

// --- Init ---
load(() => {
  render();
});

document.getElementById("addBtn").addEventListener("click", () => {
  const input = document.getElementById("addrIn");
  const addr = input.value.trim();
  if (!/^0x[a-fA-F0-9]{40}$/i.test(addr)) {
    document.getElementById("status").textContent = "Invalid address";
    return;
  }
  if (wallets.some((w) => w.toLowerCase() === addr.toLowerCase())) {
    document.getElementById("status").textContent = "Already tracking";
    return;
  }
  wallets.push(addr);
  save();
  input.value = "";
  render();
});

document.getElementById("themeBtn").addEventListener("click", () => {
  darkMode = !darkMode;
  save();
  applyTheme();
  fetchBounties().then((b) => drawChart(b));
});

document.getElementById("addrIn").addEventListener("keydown", (e) => {
  if (e.key === "Enter") document.getElementById("addBtn").click();
});
