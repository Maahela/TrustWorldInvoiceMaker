// Pure helpers: money, totals, dates, text. No DOM or Firebase here, so Node can test this file.

// ---------- Money ----------

/** Convert any input to integer cents. Invalid or empty input becomes 0. */
export function toCents(value) {
  const n = typeof value === "number" ? value : parseFloat(String(value ?? "").replace(/,/g, ""));
  if (!Number.isFinite(n)) return 0;
  return roundHalf(n * 100);
}

/** Round to an integer, half away from zero, after removing float noise (1.005 * 100 = 100.49999... becomes 100.5). */
export function roundHalf(x) {
  const clean = Number(Math.abs(x).toPrecision(15));
  const r = Math.round(clean);
  return x < 0 ? -r : r;
}

/** Round a number to 2 decimals, half away from zero. */
export function round2(value) {
  return toCents(value) / 100;
}

/** Parse a quantity. Empty or invalid becomes 0; up to 3 decimals kept. */
export function toQty(value) {
  const n = typeof value === "number" ? value : parseFloat(String(value ?? "").replace(/,/g, ""));
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 1000) / 1000;
}

/**
 * Compute every money figure on an invoice.
 * Rules: each line amount = qty x unit price, rounded to 2 decimals.
 * Subtotal = sum of line amounts. Discount is capped between 0 and the subtotal.
 * Tax = (subtotal minus discount) x rate %, rounded to 2 decimals. Total = taxable + tax.
 * All sums use integer cents so floating point never leaks into the result.
 */
export function computeTotals({ items = [], discount = 0, taxRate = 0 } = {}) {
  const lines = items.map((it) => {
    const quantity = toQty(it.quantity);
    const unitPrice = round2(it.unitPrice);
    const amountCents = roundHalf(quantity * toCents(unitPrice));
    return { ...it, quantity, unitPrice, amount: amountCents / 100, _cents: amountCents };
  });
  const subtotalCents = lines.reduce((sum, l) => sum + l._cents, 0);
  const discountCents = Math.min(Math.max(toCents(discount), 0), Math.max(subtotalCents, 0));
  const taxableCents = subtotalCents - discountCents;
  const rate = Number.isFinite(parseFloat(taxRate)) ? Math.max(parseFloat(taxRate), 0) : 0;
  const taxCents = roundHalf(taxableCents * rate / 100);
  const totalCents = taxableCents + taxCents;
  return {
    items: lines.map(({ _cents, ...rest }) => rest),
    subtotal: subtotalCents / 100,
    discount: discountCents / 100,
    taxable: taxableCents / 100,
    taxRate: rate,
    tax: taxCents / 100,
    total: totalCents / 100,
  };
}

const numberFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Format a number with thousands separators and 2 decimals, prefixed by the currency symbol. */
export function formatMoney(value, symbol = "") {
  const n = round2(value);
  const body = numberFormat.format(Math.abs(n));
  const sign = n < 0 ? "-" : "";
  const sym = (symbol || "").trim();
  if (!sym) return sign + body;
  // Single character symbols sit tight ($1,000.00); word symbols get a space (Rs 1,000.00).
  return sign + (sym.length === 1 ? sym + body : sym + " " + body);
}

/** Plain number with separators, no symbol. */
export function formatNumber(value) {
  return numberFormat.format(round2(value));
}

/** Quantity without trailing zeros. */
export function formatQty(value) {
  const n = toQty(value);
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(n);
}

// ---------- Dates (stored as YYYY-MM-DD strings in local time) ----------

export function todayISO(now = new Date()) {
  return toISODate(now);
}

export function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseISODate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDaysISO(iso, days) {
  const d = parseISODate(iso) || new Date();
  d.setDate(d.getDate() + (parseInt(days, 10) || 0));
  return toISODate(d);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 2026-12-12 becomes 12 Dec 2026. */
export function formatDate(iso) {
  const d = parseISODate(iso);
  if (!d) return "";
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Invoice number in the form PF-YYYY-0001. */
export function formatInvoiceNumber(year, seq) {
  return `PF-${year}-${String(seq).padStart(4, "0")}`;
}

// ---------- Text ----------

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escape text for safe insertion into HTML. */
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
}

/** Escape and keep line breaks. */
export function escLines(value) {
  return esc(value).replace(/\r?\n/g, "<br>");
}

/** Build the auto description for the first line item from vehicle fields. */
export function vehicleDescription(v = {}) {
  const name = [v.make, v.model, v.year, v.variant].map((s) => String(s ?? "").trim()).filter(Boolean).join(" ");
  const chassis = String(v.chassis ?? "").trim();
  if (!name && !chassis) return "";
  if (!chassis) return name;
  return name ? `${name}, Chassis ${chassis}` : `Chassis ${chassis}`;
}

export const STATUSES = ["draft", "sent", "accepted", "cancelled"];

export function statusLabel(s) {
  return { draft: "Draft", sent: "Sent", accepted: "Accepted", cancelled: "Cancelled" }[s] || "Draft";
}
