const regions = ["North America", "Europe", "Asia Pacific", "Latin America", "Middle East & Africa"];
const channels = ["Direct", "Organic", "Paid Search", "Social", "Referral"];
const regionColors = ["#5875ef", "#7e64dc", "#4db19a", "#f0ad62", "#9aa5b5"];
const channelColors = ["#5875ef", "#7d91f4", "#91a1f5", "#b0bbf7", "#ccd3f8"];
const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

const random = seededRandom(2026);
const records = Array.from({ length: 10000 }, (_, i) => {
  const regionIndex = Math.floor(random() * regions.length);
  const channelIndex = Math.floor(random() * channels.length);
  const month = Math.floor(random() * 12);
  const base = 700 + random() * 1800;
  const converted = random() > 0.68;
  return {
    id: i + 1,
    region: regions[regionIndex],
    channel: channels[channelIndex],
    month,
    revenue: converted ? base * (1 + regionIndex * 0.07) : 0,
    orderValue: converted ? 90 + random() * 280 : 0,
    customers: converted ? 1 : 0,
    converted
  };
});

const state = { region: "All", channel: "All", period: 12 };

function filteredRecords() {
  return records.filter(r =>
    (state.region === "All" || r.region === state.region) &&
    (state.channel === "All" || r.channel === state.channel) &&
    r.month >= 12 - state.period
  );
}

function formatMoney(value, compact = false) {
  if (compact && value >= 1000000) return "$" + (value / 1000000).toFixed(2) + "M";
  if (compact && value >= 1000) return "$" + (value / 1000).toFixed(1) + "K";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

function aggregateBy(items, key, valueKey) {
  const result = {};
  items.forEach(item => { result[item[key]] = (result[item[key]] || 0) + item[valueKey]; });
  return result;
}

function renderSpark(id, seed) {
  const local = seededRandom(seed);
  const container = document.getElementById(id);
  container.innerHTML = Array.from({ length: 12 }, () => `<i style="height:${8 + local() * 22}px"></i>`).join("");
}

function renderKPIs(items) {
  const revenue = items.reduce((sum, r) => sum + r.revenue, 0);
  const converted = items.filter(r => r.converted);
  const uniqueCustomers = converted.length * 3.7;
  const conversion = items.length ? converted.length / items.length * 100 : 0;
  const orderValue = converted.length ? converted.reduce((sum, r) => sum + r.orderValue, 0) / converted.length : 0;

  document.getElementById("revenueKpi").textContent = formatMoney(revenue, true);
  document.getElementById("customerKpi").textContent = formatNumber(uniqueCustomers);
  document.getElementById("conversionKpi").textContent = conversion.toFixed(1) + "%";
  document.getElementById("orderKpi").textContent = formatMoney(orderValue);
  document.getElementById("conversionProgress").style.width = Math.min(conversion * 3, 100) + "%";
  document.getElementById("orderProgress").style.width = Math.min(orderValue / 3.4, 100) + "%";
  renderSpark("revenueSpark", 42);
  renderSpark("customerSpark", 78);
}

function renderLineChart(items) {
  const svg = document.getElementById("lineChart");
  const width = 680, height = 220, left = 42, right = 12, top = 12, bottom = 28;
  const periodStart = 12 - state.period;
  const months = [];
  for (let m = periodStart; m < 12; m++) {
    const sum = items.filter(r => r.month === m).reduce((s, r) => s + r.revenue, 0);
    months.push({ month: m, revenue: sum });
  }
  const chartW = width - left - right, chartH = height - top - bottom;
  const max = Math.max(...months.map(d => d.revenue), 1) * 1.12;
  const x = i => left + (months.length === 1 ? chartW / 2 : i * chartW / (months.length - 1));
  const y = v => top + chartH - (v / max * chartH);
  const target = months.map(d => d.revenue * (0.82 + d.month * 0.018));

  let markup = "";
  for (let i = 0; i <= 4; i++) {
    const gy = top + i * chartH / 4;
    const val = max * (1 - i / 4);
    markup += `<line x1="${left}" y1="${gy}" x2="${width-right}" y2="${gy}" stroke="#edf0f4" stroke-width="1"/>`;
    markup += `<text x="${left-8}" y="${gy+3}" text-anchor="end" font-size="9" fill="#a1a8b4">${formatMoney(val, true)}</text>`;
  }
  markup += `<line x1="${left}" y1="${top+chartH}" x2="${width-right}" y2="${top+chartH}" stroke="#e6e9ef"/>`;
  months.forEach((d, i) => {
    markup += `<text x="${x(i)}" y="${height-8}" text-anchor="middle" font-size="9" fill="#9aa3b2">${monthNames[d.month]}</text>`;
  });

  const targetPoints = target.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  markup += `<polyline points="${targetPoints}" fill="none" stroke="#cbd1dc" stroke-width="2" stroke-dasharray="5 5"/>`;

  const points = months.map((d, i) => `${x(i)},${y(d.revenue)}`).join(" ");
  const area = `${left},${top+chartH} ${points} ${x(months.length-1)},${top+chartH}`;
  markup += `<defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5875ef" stop-opacity=".20"/><stop offset="1" stop-color="#5875ef" stop-opacity="0"/></linearGradient></defs>`;
  markup += `<polygon points="${area}" fill="url(#areaFill)"/>`;
  markup += `<polyline points="${points}" fill="none" stroke="#5875ef" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  months.forEach((d, i) => { markup += `<circle cx="${x(i)}" cy="${y(d.revenue)}" r="3" fill="#fff" stroke="#5875ef" stroke-width="2"/>`; });
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.innerHTML = markup;
}

function renderRegions(items) {
  const totals = aggregateBy(items, "region", "revenue");
  const grandTotal = Object.values(totals).reduce((a,b) => a+b, 0);
  document.getElementById("donutTotal").textContent = formatMoney(grandTotal, true);
  let cursor = 0;
  const segments = regions.map((region, i) => {
    const portion = grandTotal ? (totals[region] || 0) / grandTotal * 100 : 0;
    const segment = `${regionColors[i]} ${cursor}% ${cursor + portion}%`;
    cursor += portion;
    return segment;
  });
  document.getElementById("donutChart").style.background = `conic-gradient(${segments.join(",")})`;
  document.getElementById("regionList").innerHTML = regions.map((region, i) => {
    const portion = grandTotal ? (totals[region] || 0) / grandTotal * 100 : 0;
    return `<div class="region-row"><i style="background:${regionColors[i]}"></i><span>${region}</span><strong>${portion.toFixed(1)}%</strong></div>`;
  }).join("");
}

function renderChannels(items) {
  const totals = aggregateBy(items, "channel", "revenue");
  const max = Math.max(...Object.values(totals), 1);
  const grand = Object.values(totals).reduce((a,b) => a+b, 0);
  document.getElementById("channelBars").innerHTML = channels.map((channel, i) => {
    const value = totals[channel] || 0;
    const width = value / max * 100;
    return `<div class="channel-row"><span>${channel}</span><div class="channel-track"><div class="channel-fill" style="width:${width}%;background:${channelColors[i]}"></div></div><strong>${grand ? (value/grand*100).toFixed(1) : 0}%</strong></div>`;
  }).join("");
}

function renderBarChart(items) {
  const svg = document.getElementById("barChart");
  const width = 520, height = 195, left = 42, right = 10, top = 12, bottom = 28;
  const periodStart = 12 - state.period;
  const months = [];
  for (let m = periodStart; m < 12; m++) {
    const monthItems = items.filter(r => r.month === m);
    months.push({
      month: m,
      newCustomers: monthItems.filter(r => r.converted && r.id % 3 !== 0).length,
      returning: monthItems.filter(r => r.converted && r.id % 3 === 0).length
    });
  }
  const chartW = width-left-right, chartH = height-top-bottom;
  const max = Math.max(...months.map(d => d.newCustomers+d.returning), 1) * 1.15;
  const y = v => top + chartH - v/max*chartH;
  let markup = "";
  for (let i=0;i<=4;i++) {
    const gy=top+i*chartH/4, val=max*(1-i/4);
    markup += `<line x1="${left}" y1="${gy}" x2="${width-right}" y2="${gy}" stroke="#edf0f4"/>`;
    markup += `<text x="${left-8}" y="${gy+3}" text-anchor="end" font-size="9" fill="#a1a8b4">${Math.round(val)}</text>`;
  }
  const slot = chartW/months.length;
  months.forEach((d,i) => {
    const bw = Math.min(18, slot*.42);
    const x = left+i*slot+(slot-bw*2-3)/2;
    markup += `<rect x="${x}" y="${y(d.newCustomers)}" width="${bw}" height="${top+chartH-y(d.newCustomers)}" rx="3" fill="#5875ef"/>`;
    markup += `<rect x="${x+bw+3}" y="${y(d.returning)}" width="${bw}" height="${top+chartH-y(d.returning)}" rx="3" fill="#aab6f5"/>`;
    markup += `<text x="${x+bw+1}" y="${height-8}" text-anchor="middle" font-size="9" fill="#9aa3b2">${monthNames[d.month]}</text>`;
  });
  markup = `<text x="${left}" y="${top-2}" font-size="9" fill="#7d8798"></text>` + markup;
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.innerHTML = markup;
}

function render() {
  const items = filteredRecords();
  document.getElementById("recordCount").textContent = formatNumber(items.length);
  renderKPIs(items);
  renderLineChart(items);
  renderRegions(items);
  renderChannels(items);
  renderBarChart(items);
}

["regionFilter","channelFilter","periodFilter"].forEach(id => {
  document.getElementById(id).addEventListener("change", event => {
    if (id === "regionFilter") state.region = event.target.value;
    if (id === "channelFilter") state.channel = event.target.value;
    if (id === "periodFilter") state.period = Number(event.target.value);
    render();
  });
});

document.getElementById("themeButton").addEventListener("click", () => document.body.classList.toggle("dark"));

document.getElementById("exportButton").addEventListener("click", () => {
  const items = filteredRecords();
  const headers = ["id","region","channel","month","revenue","orderValue","converted"];
  const csv = [headers.join(","), ...items.map(r => headers.map(h => r[h]).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "pulse-analytics-report.csv";
  link.click();
  URL.revokeObjectURL(link.href);
});

render();
