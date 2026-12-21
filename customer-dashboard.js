const state = { customers: [], segment: "All", country: "All", search: "" };
const segmentColors = { New: "#8b83f6", Returning: "#4b8ff5", VIP: "#39b98a" };
const channelColors = ["#7068e8", "#4b8ff5", "#30ad88", "#efa94d", "#d279c5", "#93a0b2"];
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const number = new Intl.NumberFormat("en-US");

function filteredCustomers() {
  return state.customers.filter(customer =>
    (state.segment === "All" || customer.segment === state.segment) &&
    (state.country === "All" || customer.country === state.country) &&
    (!state.search || `${customer.first_name} ${customer.last_name} ${customer.email} ${customer.city}`.toLowerCase().includes(state.search))
  );
}

function renderKpis(customers) {
  const count = customers.length;
  const value = customers.reduce((sum, customer) => sum + customer.lifetime_value, 0);
  const repeat = count ? customers.filter(customer => customer.orders_count > 1).length / count * 100 : 0;
  const satisfaction = count ? customers.reduce((sum, customer) => sum + customer.satisfaction_score, 0) / count : 0;
  document.getElementById("customersKpi").textContent = number.format(count);
  document.getElementById("ltvKpi").textContent = money.format(value);
  document.getElementById("repeatKpi").textContent = `${repeat.toFixed(1)}%`;
  document.getElementById("satisfactionKpi").textContent = satisfaction ? `${satisfaction.toFixed(2)} / 5` : "—";
  document.getElementById("segmentTotal").textContent = number.format(count);
  document.getElementById("tableSummary").textContent = `${number.format(count)} customers match your filters`;
}

function renderSegments(customers) {
  const counts = ["New", "Returning", "VIP"].map(segment => ({
    segment,
    count: customers.filter(customer => customer.segment === segment).length
  }));
  let offset = 0;
  const arcs = counts.map(({ segment, count }) => {
    const percent = customers.length ? count / customers.length * 100 : 0;
    const arc = `${segmentColors[segment]} ${offset}% ${offset + percent}%`;
    offset += percent;
    return arc;
  });
  document.getElementById("segmentDonut").style.background =
    customers.length ? `conic-gradient(${arcs.join(",")})` : "#e9edf4";
  document.getElementById("segmentLegend").innerHTML = counts.map(({ segment, count }) => {
    const percent = customers.length ? count / customers.length * 100 : 0;
    return `<div class="legend-row"><i style="background:${segmentColors[segment]}"></i><span>${segment}</span><strong>${percent.toFixed(1)}%</strong></div>`;
  }).join("");
}

function renderSignups(customers) {
  const now = new Date("2026-12-15T12:00:00");
  const months = [];
  for (let offset = 5; offset >= 0; offset--) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    months.push({
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleString("en-US", { month: "short" })
    });
  }
  const values = months.map(month => customers.filter(customer => customer.signup_date.startsWith(month.key)).length);
  const max = Math.max(...values, 1);
  document.getElementById("signupChart").innerHTML = months.map((month, index) =>
    `<div class="signup-column"><strong>${number.format(values[index])}</strong><div class="signup-track"><i style="height:${Math.max(values[index] / max * 100, 2)}%"></i></div><span>${month.label}</span></div>`
  ).join("");
}

function renderChannels(customers) {
  const channels = [...new Set(state.customers.map(customer => customer.acquisition_channel))];
  const values = channels.map(channel => ({
    channel,
    count: customers.filter(customer => customer.acquisition_channel === channel).length
  }));
  const max = Math.max(...values.map(item => item.count), 1);
  document.getElementById("channelChart").innerHTML = values.map(({ channel, count }, index) => {
    const pct = customers.length ? count / customers.length * 100 : 0;
    return `<div class="bar-row"><span>${channel}</span><div class="bar-track"><i style="width:${count / max * 100}%;background:${channelColors[index]}"></i></div><strong>${pct.toFixed(1)}%</strong></div>`;
  }).join("");
}

function renderCountries(customers) {
  const countries = [...new Set(state.customers.map(customer => customer.country))];
  const values = countries.map(country => ({
    country,
    count: customers.filter(customer => customer.country === country).length
  })).sort((a, b) => b.count - a.count);
  const max = Math.max(...values.map(item => item.count), 1);
  document.getElementById("countryChart").innerHTML = values.map(({ country, count }, index) => {
    const pct = customers.length ? count / customers.length * 100 : 0;
    return `<div class="bar-row"><span>${country}</span><div class="bar-track"><i style="width:${count / max * 100}%;background:${channelColors[index]}"></i></div><strong>${pct.toFixed(1)}%</strong></div>`;
  }).join("");
}

function renderTable(customers) {
  const recent = [...customers].sort((a, b) => b.last_purchase_date.localeCompare(a.last_purchase_date)).slice(0, 10);
  const rows = recent.map(customer => `
    <tr>
      <td><div class="customer-cell"><span class="customer-avatar">${customer.first_name[0]}${customer.last_name[0]}</span><span><strong>${customer.first_name} ${customer.last_name}</strong><small>${customer.email}</small></span></div></td>
      <td>${customer.city}, ${customer.country}</td>
      <td><span class="segment-pill segment-${customer.segment.toLowerCase()}">${customer.segment}</span></td>
      <td>${number.format(customer.orders_count)}</td>
      <td class="value-cell">${money.format(customer.lifetime_value)}</td>
      <td>${customer.last_purchase_date}</td>
      <td><span class="rating">★ ${customer.satisfaction_score.toFixed(1)}</span></td>
    </tr>`).join("");
  document.getElementById("customerRows").innerHTML = rows ||
    '<tr><td colspan="7" class="empty-state">No customers match these filters.</td></tr>';
}

function render() {
  const customers = filteredCustomers();
  renderKpis(customers);
  renderSegments(customers);
  renderSignups(customers);
  renderChannels(customers);
  renderCountries(customers);
  renderTable(customers);
}

function exportFiltered() {
  const rows = filteredCustomers();
  const headers = Object.keys(state.customers[0] || {});
  const quote = value => `"${String(value).replaceAll('"', '""')}"`;
  const csv = [headers.join(","), ...rows.map(customer => headers.map(header => quote(customer[header])).join(","))].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "customers_filtered.csv";
  link.click();
  URL.revokeObjectURL(url);
}

async function loadCustomers() {
  const response = await fetch("customers_10000.csv");
  if (!response.ok) throw new Error(`Dataset request failed (${response.status})`);
  const lines = (await response.text()).trim().split(/\r?\n/);
  const headers = lines.shift().split(",");
  state.customers = lines.map(line => {
    const fields = line.split(",");
    const customer = Object.fromEntries(headers.map((header, index) => [header, fields[index]]));
    customer.age = Number(customer.age);
    customer.orders_count = Number(customer.orders_count);
    customer.lifetime_value = Number(customer.lifetime_value);
    customer.satisfaction_score = Number(customer.satisfaction_score);
    return customer;
  });
  const countries = [...new Set(state.customers.map(customer => customer.country))].sort();
  document.getElementById("countryFilter").insertAdjacentHTML("beforeend", countries.map(country => `<option>${country}</option>`).join(""));
  document.getElementById("dataStatus").textContent = `${number.format(state.customers.length)} fictional customer records loaded · deterministic sample data`;
  render();
}

document.getElementById("segmentFilter").addEventListener("change", event => { state.segment = event.target.value; render(); });
document.getElementById("countryFilter").addEventListener("change", event => { state.country = event.target.value; render(); });
document.getElementById("searchInput").addEventListener("input", event => { state.search = event.target.value.trim().toLowerCase(); render(); });
document.getElementById("resetFilters").addEventListener("click", () => {
  state.segment = "All";
  state.country = "All";
  state.search = "";
  document.getElementById("segmentFilter").value = "All";
  document.getElementById("countryFilter").value = "All";
  document.getElementById("searchInput").value = "";
  render();
});
document.getElementById("exportButton").addEventListener("click", exportFiltered);

loadCustomers().catch(error => {
  document.getElementById("dataStatus").textContent = "Could not load the customer dataset.";
  document.getElementById("customerRows").innerHTML =
    `<tr><td colspan="7" class="empty-state">${error.message}. Run a local web server and open this dashboard over HTTP.</td></tr>`;
});
