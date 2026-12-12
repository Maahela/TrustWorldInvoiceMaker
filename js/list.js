// Invoices list: newest first, search, status filter, row actions.

import { esc, formatMoney, formatDate, STATUSES, statusLabel } from "./utils.js";
import { mount, icon, stampHTML, errorBlock, dataErrorMessage, setActiveNav, toast } from "./ui.js";
import { listInvoices, setStatus } from "./invoices.js";
import { loadSettings } from "./settings.js";

const state = { q: "", status: "all" };

function vehicleName(v = {}) {
  return [v.make, v.model, v.year, v.variant].filter(Boolean).join(" ");
}

function matches(inv, q) {
  if (!q) return true;
  const hay = [inv.invoiceNumber, inv.customer?.name, inv.vehicle?.chassis].filter(Boolean).join(" ").toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}

function rowHTML(inv, sym) {
  const id = encodeURIComponent(inv.id);
  return `
<tr data-id="${esc(inv.id)}">
  <td class="col-status" data-label="Status">${stampHTML(inv.status)}</td>
  <td class="col-num" data-label="Invoice no."><a class="row-link num" href="#/invoices/${id}">${esc(inv.invoiceNumber || "Unnumbered")}</a></td>
  <td class="col-date" data-label="Issued">${esc(formatDate(inv.issueDate))}</td>
  <td class="col-cust" data-label="Customer">${esc(inv.customer?.name || "")}</td>
  <td class="col-veh" data-label="Vehicle">
    <span class="veh-name">${esc(vehicleName(inv.vehicle))}</span>
    ${inv.vehicle?.chassis ? `<span class="veh-chassis num">${esc(inv.vehicle.chassis)}</span>` : ""}
  </td>
  <td class="col-total num" data-label="Total">${esc(formatMoney(inv.total || 0, sym))}</td>
  <td class="col-actions" data-label="Actions">
    <div class="row-actions">
      <a class="btn btn--small btn--ghost" href="#/invoices/${id}/edit">${icon("edit")}Edit</a>
      <a class="btn btn--small btn--ghost" href="#/invoices/new?from=${id}">${icon("copy")}Duplicate</a>
      <a class="btn btn--small btn--ghost" href="#/invoices/${id}?print=1">${icon("print")}Print</a>
      <label class="visually-hidden" for="st-${esc(inv.id)}">Status of ${esc(inv.invoiceNumber || "invoice")}</label>
      <select class="input input--small" id="st-${esc(inv.id)}" data-status-for="${esc(inv.id)}">
        ${STATUSES.map((s) => `<option value="${s}"${s === inv.status ? " selected" : ""}>${statusLabel(s)}</option>`).join("")}
      </select>
    </div>
  </td>
</tr>`;
}

export async function showList() {
  setActiveNav("invoices");
  mount(`
<div class="page-head">
  <h1 class="page-title">Invoices</h1>
  <a class="btn btn--primary btn--large" href="#/invoices/new">${icon("plus")}New invoice</a>
</div>
<div class="table-skeleton" aria-hidden="true">${'<span class="skeleton skeleton--row"></span>'.repeat(6)}</div>`, { title: "Invoices", busy: true });

  let invoices, settings;
  try {
    [invoices, settings] = await Promise.all([listInvoices(), loadSettings()]);
  } catch (err) {
    mount(`<div class="page-head"><h1 class="page-title">Invoices</h1></div>${errorBlock("Could not load invoices.", dataErrorMessage(err))}`, { title: "Invoices" });
    return;
  }
  const sym = settings.currencySymbol || settings.currencyCode || "";

  const el = mount(`
<div class="page-head">
  <h1 class="page-title">Invoices</h1>
  <a class="btn btn--primary btn--large" href="#/invoices/new">${icon("plus")}New invoice</a>
</div>
<div class="filters" role="search">
  <label class="search">
    <span class="visually-hidden">Search invoices</span>
    ${icon("search")}
    <input class="input search__input" type="search" id="q" placeholder="Search customer, invoice no. or chassis" value="${esc(state.q)}" autocomplete="off">
  </label>
  <div class="segmented" role="group" aria-label="Filter by status" id="status-filter"></div>
</div>
<div class="table-wrap">
  <table class="data-table" id="inv-table">
    <thead>
      <tr>
        <th scope="col" class="col-status">Status</th>
        <th scope="col" class="col-num">Invoice no.</th>
        <th scope="col" class="col-date">Issued</th>
        <th scope="col" class="col-cust">Customer</th>
        <th scope="col" class="col-veh">Vehicle</th>
        <th scope="col" class="col-total">Total</th>
        <th scope="col" class="col-actions"><span class="visually-hidden">Actions</span></th>
      </tr>
    </thead>
    <tbody id="inv-body"></tbody>
  </table>
</div>
<div id="list-empty"></div>
<p class="list-count" id="list-count"></p>`, { title: "Invoices" });

  const body = el.querySelector("#inv-body");
  const table = el.querySelector("#inv-table");
  const empty = el.querySelector("#list-empty");
  const count = el.querySelector("#list-count");
  const filterEl = el.querySelector("#status-filter");

  function renderFilter() {
    const counts = { all: invoices.length };
    STATUSES.forEach((s) => (counts[s] = invoices.filter((i) => i.status === s).length));
    filterEl.innerHTML = ["all", ...STATUSES].map((s) => `
      <button type="button" class="segmented__btn" data-filter="${s}" aria-pressed="${state.status === s}">
        ${s === "all" ? "All" : statusLabel(s)} <span class="segmented__count num">${counts[s]}</span>
      </button>`).join("");
  }

  function render() {
    const rows = invoices.filter((i) => (state.status === "all" || i.status === state.status) && matches(i, state.q));
    body.innerHTML = rows.map((i) => rowHTML(i, sym)).join("");
    table.hidden = rows.length === 0;
    if (invoices.length === 0) {
      empty.innerHTML = `
        <div class="empty">
          <p class="empty__title">No invoices yet</p>
          <p>Start with <a href="#/settings">Settings</a> so your company details, bank account and currency appear on every invoice. Then create your first one: the vehicle details fill in the first line for you.</p>
          <a class="btn btn--primary" href="#/invoices/new">${icon("plus")}New invoice</a>
        </div>`;
    } else if (rows.length === 0) {
      empty.innerHTML = `
        <div class="empty">
          <p class="empty__title">Nothing matches</p>
          <p>No ${state.status === "all" ? "" : statusLabel(state.status).toLowerCase() + " "}invoices match "${esc(state.q)}". Try part of the customer name, the invoice number, or the chassis number.</p>
          <button type="button" class="btn btn--secondary" id="clear-filters">Clear search and filter</button>
        </div>`;
      empty.querySelector("#clear-filters").addEventListener("click", () => {
        state.q = "";
        state.status = "all";
        el.querySelector("#q").value = "";
        renderFilter();
        render();
      });
    } else {
      empty.innerHTML = "";
    }
    count.textContent = invoices.length ? `Showing ${rows.length} of ${invoices.length}` : "";
  }

  el.querySelector("#q").addEventListener("input", (e) => {
    state.q = e.target.value.trim();
    render();
  });
  filterEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    state.status = btn.dataset.filter;
    renderFilter();
    render();
  });
  body.addEventListener("change", async (e) => {
    const sel = e.target.closest("[data-status-for]");
    if (!sel) return;
    const inv = invoices.find((i) => i.id === sel.dataset.statusFor);
    const prev = inv.status;
    sel.disabled = true;
    try {
      await setStatus(inv.id, sel.value);
      inv.status = sel.value;
      sel.closest("tr").querySelector(".col-status").innerHTML = stampHTML(inv.status);
      renderFilter();
      toast(`${inv.invoiceNumber} marked as ${statusLabel(inv.status).toLowerCase()}.`);
    } catch (err) {
      sel.value = prev;
      toast(dataErrorMessage(err), { tone: "error", timeout: 6000 });
    } finally {
      sel.disabled = false;
    }
  });

  renderFilter();
  render();
}
