// Invoice view: renders the printable pro forma invoice from saved data.

import { esc, escLines, moneyFormat, formatDate, formatQty, computeTotals, STATUSES, statusLabel } from "./utils.js";
import { mount, icon, stampHTML, errorBlock, dataErrorMessage, setActiveNav, toast } from "./ui.js";
import { getInvoice, setStatus } from "./invoices.js";
import { loadSettings } from "./settings.js";

/** Build the A4 document HTML. Pure: takes an invoice and settings, returns a string. */
export function renderInvoiceDocument(inv, s) {
  // Recompute from items so the document always adds up, even for old records.
  const fmt = moneyFormat(s);
  const money = fmt.money;
  const t = computeTotals({ items: inv.items || [], discount: inv.discount, taxRate: inv.taxRate, digits: fmt.digits });
  const c = inv.customer || {};
  const v = inv.vehicle || {};
  const b = s.bank || {};

  const companyLines = [
    ...(s.addressLines || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean),
    [s.city, s.country].filter(Boolean).join(", "),
  ].filter(Boolean);
  // Phone and fax share one line, email and website the next; empty values drop out.
  const contactLines = [
    [s.phone && `Tel: ${s.phone}`, s.fax && `Fax: ${s.fax}`],
    [s.email, s.website],
  ].map((l) => l.filter(Boolean)).filter((l) => l.length);
  const regs = [
    s.registrationNumber && `Business Reg. No. ${s.registrationNumber}`,
    s.taxId && `Tax ID ${s.taxId}`,
  ].filter(Boolean);

  const vehicleRows = [
    ["Make", v.make],
    ["Model", v.model],
    ["Year", v.year],
    ["Variant / grade", v.variant],
    ["Colour", v.colour],
    ["Condition", v.condition ? (v.condition === "new" ? "New" : "Used") : ""],
    ["Engine no.", v.engineNumber],
    ["Engine capacity", v.engineCapacity ? `${formatQty(v.engineCapacity)} cc` : ""],
    ["Fuel", v.fuelType],
    ["Transmission", v.transmission],
    ["Mileage", v.mileage !== "" && v.mileage != null ? `${formatQty(v.mileage)} km` : ""],
    ["Registration no.", v.registrationNumber],
  ].filter(([, val]) => val !== "" && val != null);

  const customerLines = [
    c.address,
    c.city,
  ].filter(Boolean);
  const customerContact = [
    c.phone && `Tel ${c.phone}`,
    c.email,
    c.idNumber && `NIC / ID ${c.idNumber}`,
  ].filter(Boolean);

  const bankRows = [
    ["Bank", b.bankName],
    ["Branch", b.branch],
    ["Account name", b.accountName],
    ["Account no.", b.accountNumber],
    ["SWIFT", b.swift],
  ].filter(([, val]) => val);

  const validText = inv.validUntil ? formatDate(inv.validUntil) : "the date shown above";

  return `
<article class="inv" aria-label="Pro forma invoice ${esc(inv.invoiceNumber || "")}">
  ${inv.status === "cancelled" ? `<div class="inv__void" aria-hidden="true">Cancelled</div>` : ""}
  <header class="inv__head">
    <div class="inv__seller">
      ${s.logo ? `<img class="inv__logo" src="${esc(s.logo)}" alt="${esc(s.companyName || "Company")} logo">` : ""}
      <p class="inv__company">${esc(s.companyName || "Your company name")}</p>
      ${companyLines.map((l) => `<p>${esc(l)}</p>`).join("")}
      ${contactLines.map((l) => `<p>${l.map(esc).join("<span class=\"inv__sep\" aria-hidden=\"true\"> | </span>")}</p>`).join("")}
      ${regs.length ? `<p class="inv__regs">${regs.map(esc).join("<span class=\"inv__sep\" aria-hidden=\"true\"> | </span>")}</p>` : ""}
    </div>
    <h1 class="inv__title">Pro Forma<br>Invoice</h1>
  </header>

  <dl class="inv__bar">
    <div><dt>Invoice no.</dt><dd class="num">${esc(inv.invoiceNumber || "Not issued yet")}</dd></div>
    <div><dt>Issue date</dt><dd>${esc(formatDate(inv.issueDate))}</dd></div>
    <div><dt>Valid until</dt><dd>${esc(formatDate(inv.validUntil))}</dd></div>
    <div><dt>Currency</dt><dd>${esc(s.currencyCode || "")}</dd></div>
  </dl>

  <section class="inv__parties">
    <div class="inv__billto">
      <h2 class="inv__h">Bill to</h2>
      <p class="inv__cust">${esc(c.name || "")}</p>
      ${customerLines.map((l) => `<p>${escLines(l)}</p>`).join("")}
      ${customerContact.map((l) => `<p>${esc(l)}</p>`).join("")}
    </div>
    <div class="inv__vehicle">
      <h2 class="inv__h">Vehicle details</h2>
      <dl class="inv__vgrid">
        ${v.chassis ? `<div class="inv__vwide"><dt>Chassis / VIN</dt><dd class="inv__chassis">${esc(v.chassis)}</dd></div>` : ""}
        ${vehicleRows.map(([k, val], i) => `<div${vehicleRows.length % 2 && i === vehicleRows.length - 1 ? ' class="inv__vwide"' : ""}><dt>${esc(k)}</dt><dd>${esc(val)}</dd></div>`).join("")}
      </dl>
    </div>
  </section>

  <table class="inv__items">
    <thead>
      <tr>
        <th scope="col" class="col-desc">Description</th>
        <th scope="col" class="col-qty">Qty</th>
        <th scope="col" class="col-money">Unit price</th>
        <th scope="col" class="col-money">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${t.items.map((it) => `
      <tr>
        <td class="col-desc">${escLines(it.description)}</td>
        <td class="col-qty num">${esc(formatQty(it.quantity))}</td>
        <td class="col-money num">${esc(fmt.number(it.unitPrice))}</td>
        <td class="col-money num">${esc(fmt.number(it.amount))}</td>
      </tr>`).join("")}
    </tbody>
  </table>

  <section class="inv__bottom">
    <div class="inv__notes">
      ${inv.paymentTerms ? `<div class="inv__block"><h2 class="inv__h">Payment terms</h2><p>${escLines(inv.paymentTerms)}</p></div>` : ""}
      ${bankRows.length ? `<div class="inv__block"><h2 class="inv__h">Bank details</h2><dl class="inv__bank">${bankRows.map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${esc(val)}</dd></div>`).join("")}</dl></div>` : ""}
      ${inv.comments ? `<div class="inv__block"><h2 class="inv__h">Comments</h2><p>${escLines(inv.comments)}</p></div>` : ""}
    </div>
    <div class="inv__totals">
      <dl>
        <div><dt>Subtotal</dt><dd class="num">${esc(money(t.subtotal))}</dd></div>
        ${t.discount > 0 ? `<div><dt>Discount</dt><dd class="num">${esc(money(-t.discount))}</dd></div>` : ""}
        <div><dt>Tax${t.taxRate ? ` (${esc(formatQty(t.taxRate))}%)` : ""}</dt><dd class="num">${esc(money(t.tax))}</dd></div>
        <div class="inv__total"><dt>Total</dt><dd class="num">${esc(money(t.total))}</dd></div>
      </dl>
    </div>
  </section>

  <footer class="inv__foot">
    <p>This is a pro forma invoice and not a tax invoice. Prices valid until ${esc(validText)}.</p>
    ${s.footerNote ? `<p>${escLines(s.footerNote)}</p>` : ""}
  </footer>
</article>`;
}

/** Toolbar plus the A4 sheet. Sample mode hides every action that needs Firestore. */
export function viewPageHTML(inv, settings, { sample = false } = {}) {
  const statusSelect = sample ? "" : `
    <label class="field field--inline">
      <span class="field__label">Status</span>
      <select id="view-status" class="input">
        ${STATUSES.map((s) => `<option value="${s}"${s === inv.status ? " selected" : ""}>${statusLabel(s)}</option>`).join("")}
      </select>
    </label>`;
  return `
<div class="view-bar">
  <div class="view-bar__start">
    ${sample ? `<span class="tag">Sample data, not saved</span>` : `<a class="btn btn--ghost" href="#/invoices">${icon("back")}All invoices</a>`}
    ${sample ? "" : stampHTML(inv.status)}
  </div>
  <div class="view-bar__end">
    ${statusSelect}
    ${sample ? "" : `<a class="btn btn--ghost" href="#/invoices/new?from=${encodeURIComponent(inv.id)}">${icon("copy")}Duplicate</a>`}
    ${sample ? "" : `<a class="btn btn--secondary" href="#/invoices/${encodeURIComponent(inv.id)}/edit">${icon("edit")}Edit</a>`}
    <button type="button" class="btn btn--primary" id="print-btn">${icon("print")}Print / Save as PDF</button>
  </div>
</div>
<div class="sheet-wrap">
  <div class="sheet">${renderInvoiceDocument(inv, settings)}</div>
</div>`;
}

let fitHooked = false;

/**
 * On a narrow screen, scale the A4 preview down to the screen width so the whole page is visible
 * without sideways scrolling. Print ignores this (see invoice.css), so paper is unchanged.
 */
export function fitSheet() {
  const wrap = document.querySelector(".sheet-wrap");
  const sheet = wrap?.querySelector(".sheet");
  if (sheet) {
    sheet.style.zoom = "";
    const cs = getComputedStyle(wrap);
    const room = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const scale = room / sheet.offsetWidth;
    if (scale < 1) sheet.style.zoom = String(Math.floor(scale * 1000) / 1000);
  }
  if (!fitHooked) {
    fitHooked = true;
    window.addEventListener("resize", () => fitSheet());
  }
}

async function printWhenReady() {
  try { await document.fonts.ready; } catch { /* ignore */ }
  const imgs = [...document.querySelectorAll(".inv img")];
  await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))));
  window.print();
}

/** Suggested PDF file name, e.g. "PF-2026-0001 Jane Perera". Browsers use the page title for it. */
export function printFileName(inv) {
  return [inv.invoiceNumber || "Pro forma invoice", inv.customer?.name]
    .filter(Boolean)
    .join(" ")
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

let printTitle = "";
let savedTitle = "";
let printHooked = false;

/** Wire the print button. While printing (button or Ctrl+P) the title becomes fileName, then is restored. */
export function wirePrint(fileName = "") {
  document.getElementById("print-btn")?.addEventListener("click", printWhenReady);
  printTitle = fileName;
  if (printHooked) return;
  printHooked = true;
  window.addEventListener("beforeprint", () => {
    // Only on the invoice view screen; other screens keep their normal title.
    if (!printTitle || !document.getElementById("print-btn")) return;
    savedTitle = document.title;
    document.title = printTitle;
  });
  window.addEventListener("afterprint", () => {
    if (savedTitle) document.title = savedTitle;
    savedTitle = "";
  });
}

export async function showInvoiceView({ params, query }) {
  setActiveNav("invoices");
  mount(`<div class="view-bar"><span class="skeleton skeleton--btn"></span></div><div class="sheet-wrap"><div class="sheet sheet--loading"><span class="skeleton skeleton--block"></span></div></div>`, { title: "Invoice", busy: true });
  let inv, settings;
  try {
    [inv, settings] = await Promise.all([getInvoice(params.id), loadSettings()]);
  } catch (err) {
    mount(errorBlock("Could not load this invoice.", dataErrorMessage(err)), { title: "Invoice" });
    return;
  }
  if (!inv) {
    mount(`${errorBlock("Invoice not found.", "It may have been deleted, or the link is wrong.")}<p><a class="btn btn--secondary" href="#/invoices">Back to invoices</a></p>`, { title: "Not found" });
    return;
  }
  mount(viewPageHTML(inv, settings), { title: inv.invoiceNumber || "Invoice" });
  wirePrint(printFileName(inv));
  fitSheet();

  const sel = document.getElementById("view-status");
  sel?.addEventListener("change", async () => {
    const prev = inv.status;
    const next = sel.value;
    sel.disabled = true;
    try {
      await setStatus(inv.id, next);
    } catch (err) {
      sel.value = prev;
      sel.disabled = false;
      toast(dataErrorMessage(err), { tone: "error", timeout: 6000 });
      return;
    }
    sel.disabled = false;
    inv.status = next;
    toast(`${inv.invoiceNumber || "Invoice"} marked as ${statusLabel(next).toLowerCase()}.`);
    // The seller may have left this screen while the save was in flight: only redraw if it is still showing.
    if (!sel.isConnected) return;
    document.querySelector(".view-bar .stamp")?.replaceWith(Object.assign(document.createElement("span"), { innerHTML: stampHTML(next) }).firstChild);
    const sheet = document.querySelector(".sheet");
    if (sheet) sheet.innerHTML = renderInvoiceDocument(inv, settings);
  });

  if (query.print === "1") {
    history.replaceState(null, "", `#/invoices/${encodeURIComponent(inv.id)}`);
    printWhenReady();
  }
}

