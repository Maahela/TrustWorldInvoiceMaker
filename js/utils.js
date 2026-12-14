// Pure helpers: money, totals, dates, text. No DOM or Firebase here, so Node can test this file.

// ---------- Money ----------

/** Decimal places a currency uses (JPY 0, USD 2), from Intl. Unknown or blank codes fall back to 2. */
export function currencyDigits(code) {
  const c = String(code ?? "").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(c)) return 2;
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: c }).resolvedOptions().maximumFractionDigits;
  } catch {
    return 2;
  }
}

/** Convert any input to integer minor units (cents for 2 digits, yen for 0). Invalid or empty input becomes 0. */
export function toMinor(value, digits = 2) {
  const n = typeof value === "number" ? value : parseFloat(String(value ?? "").replace(/,/g, ""));
  if (!Number.isFinite(n)) return 0;
  return roundHalf(n * 10 ** digits);
}

/** Convert any input to integer cents. Invalid or empty input becomes 0. */
export function toCents(value) {
  return toMinor(value, 2);
}

/** Round to an integer, half away from zero, after removing float noise (1.005 * 100 = 100.49999... becomes 100.5). */
export function roundHalf(x) {
  const clean = Number(Math.abs(x).toPrecision(15));
  const r = Math.round(clean);
  return x < 0 ? -r : r;
}

/** Round a number to the given decimals (default 2), half away from zero. */
export function roundMoney(value, digits = 2) {
  return toMinor(value, digits) / 10 ** digits;
}

/** Round a number to 2 decimals, half away from zero. */
export function round2(value) {
  return roundMoney(value, 2);
}

/** Parse a quantity. Empty or invalid becomes 0; up to 3 decimals kept. */
export function toQty(value) {
  const n = typeof value === "number" ? value : parseFloat(String(value ?? "").replace(/,/g, ""));
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 1000) / 1000;
}

/**
 * Compute every money figure on an invoice.
 * Rules: each line amount = qty x unit price, rounded to the currency's decimals (digits).
 * Subtotal = sum of line amounts. Discount is capped between 0 and the subtotal.
 * Tax = (subtotal minus discount) x rate %, rounded to the currency's decimals. Total = taxable + tax.
 * All sums use integer minor units so floating point never leaks into the result.
 */
export function computeTotals({ items = [], discount = 0, taxRate = 0, digits = 2 } = {}) {
  const scale = 10 ** digits;
  const lines = items.map((it) => {
    const quantity = toQty(it.quantity);
    const unitPrice = roundMoney(it.unitPrice, digits);
    const amountMinor = roundHalf(quantity * toMinor(unitPrice, digits));
    return { ...it, quantity, unitPrice, amount: amountMinor / scale, _minor: amountMinor };
  });
  const subtotalMinor = lines.reduce((sum, l) => sum + l._minor, 0);
  const discountMinor = Math.min(Math.max(toMinor(discount, digits), 0), Math.max(subtotalMinor, 0));
  const taxableMinor = subtotalMinor - discountMinor;
  const rate = Number.isFinite(parseFloat(taxRate)) ? Math.max(parseFloat(taxRate), 0) : 0;
  const taxMinor = roundHalf(taxableMinor * rate / 100);
  const totalMinor = taxableMinor + taxMinor;
  return {
    items: lines.map(({ _minor, ...rest }) => rest),
    subtotal: subtotalMinor / scale,
    discount: discountMinor / scale,
    taxable: taxableMinor / scale,
    taxRate: rate,
    tax: taxMinor / scale,
    total: totalMinor / scale,
  };
}

const formatters = new Map();

/** Intl formatter for a currency code: grouping plus exactly that currency's decimals. Unknown codes use 2. */
function numberFormatFor(code) {
  if (!formatters.has(code)) {
    let f;
    try {
      f = new Intl.NumberFormat("en-US", { style: "currency", currency: code, currencyDisplay: "code" });
    } catch {
      f = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    formatters.set(code, f);
  }
  return formatters.get(code);
}

/** The digits of a formatted amount: no currency mark, no sign. */
function bodyOf(fmt, n) {
  return fmt.formatToParts(Math.abs(n))
    .filter((p) => p.type !== "currency" && p.type !== "literal")
    .map((p) => p.value)
    .join("");
}

/**
 * The one money formatter for list, form, view and print, built from settings.
 * Decimals follow the currency code (JPY 0, USD 2); the mark is the seller's symbol, or the code.
 */
export function moneyFormat(settings = {}) {
  const code = String(settings.currencyCode ?? "").trim().toUpperCase();
  const symbol = String(settings.currencySymbol || code || "").trim();
  const digits = currencyDigits(code);
  const fmt = numberFormatFor(code);
  const round = (v) => roundMoney(v, digits);
  /** Plain figure with separators, no symbol: 1,250,000 or 1,250.50. */
  const number = (v) => {
    const n = round(v);
    return (n < 0 ? "-" : "") + bodyOf(fmt, n);
  };
  /** Figure with the symbol. Single character symbols sit tight (¥1,250,000); word symbols get a space (Rs 1,000.00). */
  const money = (v) => {
    const n = round(v);
    const sign = n < 0 ? "-" : "";
    const body = bodyOf(fmt, n);
    if (!symbol) return sign + body;
    return sign + (symbol.length === 1 ? symbol + body : symbol + " " + body);
  };
  return {
    code,
    symbol,
    digits,
    round,
    number,
    money,
    /** Attributes for a money input: whole numbers only for 0 decimal currencies. */
    step: digits === 0 ? "1" : (1 / 10 ** digits).toFixed(digits),
    inputmode: digits === 0 ? "numeric" : "decimal",
    placeholder: (0).toFixed(digits),
  };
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
