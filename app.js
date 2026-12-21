const categories = ["Electronics", "Apparel", "Home & Living", "Beauty", "Sports"];
const channels = ["Online store", "Marketplace", "Retail", "Social"];
const statuses = ["Completed", "Processing", "Shipped", "Cancelled", "Refunded"];
const statusColors = ["#635bdb", "#5d86e6", "#46b296", "#d66b6b", "#de9f43"];
const customerNames = ["Olivia Martin", "Noah Williams", "Emma Johnson", "Liam Smith", "Ava Brown", "Ethan Davis", "Mia Wilson", "Lucas Moore"];

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

const random = seededRandom(51873);
const records = Array.from({ length: 10000 }, (_, i) => {
  const category = categories[Math.floor(random() * categories.length)];
  const channel = channels[Math.floor(random() * channels.length)];
  const roll = random();
  const status = roll < 0.62 ? "Completed" : roll < 0.78 ? "Shipped" : roll < 0.88 ? "Processing" : roll < 0.95 ? "Cancelled" : "Refunded";
  const day = Math.floor(random() * 30);
  const categoryBase = [280, 145, 210, 120, 190][categories.indexOf(category)];
  const total = Math.round((categoryBase + random() * 340) * (channel === "Marketplace" ? 1.08 : 1));
  return {
    id: `ORD-${String(10001 + i).padStart(6, "0")}`,
    customer: customerNames[Math.floor(random() * customerNames.length)],
    category,
    channel,
    status,
    day,
    total,
    repeat: random() > 0.58
  };
});

const state = { days: 30, channel: "All", status: "All", search: "" };

function filteredRecords() {
  return records.filter(r =>
    r.day < state.days &&
    (state.channel === "All" || r.channel === state.channel) &&
    (state.status === "All" || r.status === state.status) &&
    (!state.search || `${r.id} ${r.customer} ${r.category}`.toLowerCase().includes(state.search))
  );
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}
function formatNumber(value) { return new Intl.NumberFormat("en-US").format(Math.round(value)); }

function aggregate(items, key, valueKey) {
  const result = {};
  items.forEach(r => { result[r[key]] = (result[r[key]] || 0) + r[valueKey]; });
  return result;
}

function renderKPIs(items) {
  const completed = items.filter(r => r.status === "Completed" || r.status === "Shipped");
  const revenue = completed.reduce((sum, r) => sum + r.total, 0);
  const aov = completed.length ? revenue / completed.length : 0;
  const repeat = items.length ? items.filter(r => r.repeat).length / items.length * 100 : 0;

  document.getElementById("revenueKpi").textContent = formatMoney(revenue);
  document.getElementById("ordersKpi").textContent = formatNumber(items.length);
  document.getElementById("aovKpi").textContent = formatMoney(aov);
  document.getElementById("repeatKpi").textContent = repeat.toFixed(1) + "%";
  document.getElementById("orderNavCount").textContent = formatNumber(items.length);
  document.getElementById("revenueChange").textContent = "+12.4%";
  document.getElementById("ordersChange").textContent = "+8.7%";
  document.getElementById("aovChange").textContent = "-2.1%";
  document.getElementById("repeatChange").textContent = "+4.3%";
}

function renderSalesChart(items) {
  const svg = document.getElementById("salesChart");
  const width = 720, height = 212, left = 42, right = 12, top = 12, bottom = 28;
  const buckets = 10;
  const bucketSize = state.days / buckets;
  const daily = [];
  for (let i = 0; i < buckets; i++) {
    const min = i * bucketSize;
    const bucketItems = items.filter(r => r.day >= min && r.day < min + bucketSize);
    daily.push({
      revenue: bucketItems.filter(r => r.status === "Completed" || r.status === "Shipped").reduce((sum, r) => sum + r.total, 0),
      orders: bucketItems.length
    });
  }
  const chartW = width - left - right, chartH = height - top - bottom;
  const maxRevenue = Math.max(...daily.map(d => d.revenue), 1);
  const maxOrders = Math.max(...daily.map(d => d.orders), 1);
  const x = i => left + i * chartW / (buckets - 1);
  const yRevenue = v => top + chartH - v / maxRevenue * chartH;
  const yOrders = v => top + chartH - v / maxOrders * chartH;
  let markup = "";
  for (let i = 0; i <= 4; i++) {
    const gy = top + i * chartH / 4;
    const val = maxRevenue * (1 - i / 4);
    markup += `<line x1="${left}" y1="${gy}" x2="${width-right}" y2="${gy}" stroke="#edf0f4" stroke-width="1"/>`;
    markup += `<text x="${left-8}" y="${gy+3}" text-anchor="end" font-size="8" fill="#a1a7b1">${formatMoney(val).replace("$","$")}</text>`;
  }
  markup += `<line x1="${left}" y1="${top+chartH}" x2="${width-right}" y2="${top+chartH}" stroke="#e6e9ef"/>`;
  for (let i = 0; i < buckets; i += 2) {
    markup += `<text x="${x(i)}" y="${height-8}" text-anchor="middle" font-size="8" fill="#9da4ae">${Math.max(1, state.days - i * bucketSize)}d ago</text>`;
  }
  const revenuePoints = daily.map((d,i) => `${x(i)},${yRevenue(d.revenue)}`).join(" ");
  const orderPoints = daily.map((d,i) => `${x(i)},${yOrders(d.orders)}`).join(" ");
  markup += `<defs><linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#635bdb" stop-opacity=".16"/><stop offset="1" stop-color="#635bdb" stop-opacity="0"/></linearGradient></defs>`;
  markup += `<polygon points="${left},${top+chartH} ${revenuePoints} ${x(buckets-1)},${top+chartH}" fill="url(#salesFill)"/>`;
  markup += `<polyline points="${revenuePoints}" fill="none" stroke="#635bdb" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  markup += `<polyline points="${orderPoints}" fill="none" stroke="#5d86e6" stroke-width="1.7" stroke-dasharray="4 4" stroke-linecap="round" stroke-linejoin="round"/>`;
  daily.forEach((d,i) => { markup += `<circle cx="${x(i)}" cy="${yRevenue(d.revenue)}" r="2.5" fill="#fff" stroke="#635bdb" stroke-width="1.5"/>`; });
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.innerHTML = markup;
}

function renderStatus(items) {
  const totals = aggregate(items, "status", "id" ? "total" : "total");
  const counts = {};
  statuses.forEach(status => { counts[status] = items.filter(r => r.status === status).length; });
  const total = items.length;
  document.getElementById("donutTotal").textContent = formatNumber(total);
  let cursor = 0;
  const segments = statuses.map((status, i) => {
    const portion = total ? counts[status] / total * 100 : 0;
    const segment = `${statusColors[i]} ${cursor}% ${cursor + portion}%`;
    cursor += portion;
    return segment;
  });
  document.getElementById("statusDonut").style.background = `conic-gradient(${segments.join(",")})`;
  document.getElementById("statusList").innerHTML = statuses.map((status, i) => {
    const portion = total ? counts[status] / total * 100 : 0;
    return `<div class="status-row"><i style="background:${statusColors[i]}"></i><span>${status}</span><strong>${portion.toFixed(1)}%</strong></div>`;
  }).join("");
}

function renderCategories(items) {
  const totals = {};
  categories.forEach(category => { totals[category] = items.filter(r => r.category === category && (r.status === "Completed" || r.status === "Shipped")).reduce((sum,r) => sum+r.total, 0); });
  const max = Math.max(...Object.values(totals), 1);
  const grand = Object.values(totals).reduce((a,b) => a+b, 0);
  const colors = ["#635bdb", "#5d86e6", "#46b296", "#de9f43", "#bc77be"];
  document.getElementById("categoryList").innerHTML = categories.map((category,i) => {
    const value = totals[category];
    return `<div class="category-row"><span>${category}</span><div class="category-track"><div class="category-fill" style="width:${value/max*100}%;background:${colors[i]}"></div></div><strong>${grand ? (value/grand*100).toFixed(1) : 0}%</strong></div>`;
  }).join("");
}

function renderChannels(items) {
  const totals = {};
  channels.forEach(channel => { totals[channel] = items.filter(r => r.channel === channel && (r.status === "Completed" || r.status === "Shipped")).reduce((sum,r) => sum+r.total, 0); });
  const max = Math.max(...Object.values(totals), 1);
  const grand = Object.values(totals).reduce((a,b) => a+b, 0);
  const colors = ["#635bdb", "#7188e5", "#91a5ed", "#bdc6f4"];
  document.getElementById("channelBars").innerHTML = channels.map((channel,i) => {
    const value = totals[channel];
    return `<div class="channel-row"><span>${channel}</span><div class="channel-track"><div class="channel-fill" style="width:${value/max*100}%;background:${colors[i]}"></div></div><strong>${grand ? (value/grand*100).toFixed(1) : 0}%</strong></div>`;
  }).join("");
}

function renderTable(items) {
  const rows = [...items].sort((a,b) => a.day-b.day).slice(0, 6);
  document.getElementById("ordersTable").innerHTML = rows.map(r => {
    const date = r.day === 0 ? "Today" : `${r.day}d ago`;
    return `<tr>
      <td>#${r.id.replace("ORD-","")}</td>
      <td>${r.customer}</td>
      <td>${r.category}</td>
      <td>${r.channel}</td>
      <td>${date}</td>
      <td>${formatMoney(r.total)}</td>
      <td><span class="status-pill status-${r.status.toLowerCase()}">${r.status}</span></td>
    </tr>`;
  }).join("");
}

function render() {
  const items = filteredRecords();
  renderKPIs(items);
  renderSalesChart(items);
  renderStatus(items);
  renderCategories(items);
  renderChannels(items);
  renderTable(items);
}

document.getElementById("dateFilter").addEventListener("change", e => { state.days = Number(e.target.value); render(); });
document.getElementById("channelFilter").addEventListener("change", e => { state.channel = e.target.value; render(); });
document.getElementById("statusFilter").addEventListener("change", e => { state.status = e.target.value; render(); });
document.getElementById("searchInput").addEventListener("input", e => { state.search = e.target.value.trim().toLowerCase(); render(); });
document.getElementById("resetFilters").addEventListener("click", () => {
  state.days = 30; state.channel = "All"; state.status = "All"; state.search = "";
  document.getElementById("dateFilter").value = "30";
  document.getElementById("channelFilter").value = "All";
  document.getElementById("statusFilter").value = "All";
  document.getElementById("searchInput").value = "";
  render();
});
document.getElementById("themeButton").addEventListener("click", () => document.body.classList.toggle("dark"));
document.getElementById("exportButton").addEventListener("click", () => {
  const items = filteredRecords();
  const headers = ["id","customer","category","channel","status","day","total","repeat"];
  const csv = [headers.join(","), ...items.map(r => headers.map(h => `"${String(r[h]).replaceAll('"','""')}"`).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "shoplytics-orders.csv";
  link.click();
  URL.revokeObjectURL(link.href);
});

render();
