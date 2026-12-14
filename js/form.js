// Invoice form: create, edit and duplicate. Live totals, auto first line, validation.

import {
  esc, moneyFormat, computeTotals, todayISO, addDaysISO, vehicleDescription, STATUSES, statusLabel,
} from "./utils.js";
import { mount, icon, stampHTML, errorBlock, dataErrorMessage, setActiveNav, toast } from "./ui.js";
import { getInvoice, saveInvoice } from "./invoices.js";
import { loadSettings, isSettingsMissing } from "./settings.js";
import { navigate, setLeaveCheck } from "./router.js";

const FUELS = ["Petrol", "Diesel", "Hybrid", "Plug-in hybrid", "Electric", "Other"];
const TRANSMISSIONS = ["Automatic", "Manual", "CVT", "Semi automatic"];
const QUICK_ITEMS = ["Registration and transfer fees", "Insurance", "Accessories"];

function blankItem(description = "") {
  return { description, quantity: 1, unitPrice: "" };
}

function field({ name, label, value = "", type = "text", required = false, wide = false, attrs = "", hint = "", num = false }) {
  const id = "f-" + name.replace(/\./g, "-");
  return `
<div class="cell${wide ? " cell--wide" : ""}">
  <label class="cell__label" for="${id}">${esc(label)}${required ? ' <span class="req" aria-hidden="true">*</span>' : ""}</label>
  <input class="cell__input${num ? " num" : ""}" id="${id}" name="${name}" type="${type}" value="${esc(value)}"${required ? " required aria-required=\"true\"" : ""} ${attrs}>
  ${hint ? `<span class="cell__hint">${esc(hint)}</span>` : ""}
  <span class="cell__error" id="${id}-err" hidden></span>
</div>`;
}

function textarea({ name, label, value = "", wide = true, rows = 3 }) {
  const id = "f-" + name.replace(/\./g, "-");
  return `
<div class="cell${wide ? " cell--wide" : ""}">
  <label class="cell__label" for="${id}">${esc(label)}</label>
  <textarea class="cell__input cell__input--area" id="${id}" name="${name}" rows="${rows}">${esc(value)}</textarea>
</div>`;
}

function datalist(id, options) {
  return `<datalist id="${id}">${options.map((o) => `<option value="${esc(o)}"></option>`).join("")}</datalist>`;
}

function formHTML(d, { isNew, fmt, settingsMissing = false }) {
  const sym = fmt.symbol;
  const c = d.customer;
  const v = d.vehicle;
  const thisYear = new Date().getFullYear();
  return `
<form class="inv-form" id="inv-form" novalidate>
  <div class="page-head">
    <div class="page-head__title">
      <a class="btn btn--ghost btn--small" href="#/invoices">${icon("back")}Invoices</a>
      <h1 class="page-title">${isNew ? "New invoice" : `Edit <span class="num">${esc(d.invoiceNumber)}</span>`}</h1>
      ${isNew ? "" : stampHTML(d.status)}
    </div>
    ${isNew ? `<p class="page-sub">The invoice number is issued when you first save.</p>` : ""}
  </div>

  ${settingsMissing ? `
  <div class="notice" id="settings-missing">
    <p class="notice__title">Your business details are not set up yet</p>
    <p>Without them this invoice prints with no company name, bank account or logo, and amounts use ${esc(sym || "the default currency")}. Fill in Settings once and every invoice picks them up.</p>
    <a class="btn btn--secondary btn--small" href="#/settings">${icon("open")}Open Settings</a>
  </div>` : ""}

  <div class="form-errors" id="form-errors" tabindex="-1" hidden></div>

  <fieldset class="sheet-section">
    <legend class="sheet-section__title">Invoice</legend>
    <div class="grid grid--4">
      ${field({ name: "issueDate", label: "Issue date", type: "date", value: d.issueDate, required: true })}
      ${field({ name: "validUntil", label: "Valid until", type: "date", value: d.validUntil, required: true })}
      <div class="cell">
        <label class="cell__label" for="f-status">Status</label>
        <select class="cell__input" id="f-status" name="status">
          ${STATUSES.map((s) => `<option value="${s}"${s === d.status ? " selected" : ""}>${statusLabel(s)}</option>`).join("")}
        </select>
      </div>
      <div class="cell cell--static">
        <span class="cell__label">Invoice no.</span>
        <span class="cell__value num">${esc(d.invoiceNumber || "Issued on save")}</span>
      </div>
    </div>
  </fieldset>

  <fieldset class="sheet-section">
    <legend class="sheet-section__title">Customer</legend>
    <div class="grid grid--4">
      ${field({ name: "customer.name", label: "Name", value: c.name, required: true, wide: true, attrs: 'autocomplete="off"' })}
      ${field({ name: "customer.phone", label: "Phone", type: "tel", value: c.phone, attrs: 'autocomplete="off"' })}
      ${field({ name: "customer.email", label: "Email", type: "email", value: c.email, attrs: 'autocomplete="off"' })}
      ${field({ name: "customer.address", label: "Address", value: c.address, wide: true, attrs: 'autocomplete="off"' })}
      ${field({ name: "customer.city", label: "City", value: c.city, attrs: 'autocomplete="off"' })}
      ${field({ name: "customer.idNumber", label: "NIC / ID number", value: c.idNumber, attrs: 'autocomplete="off"', hint: "Optional" })}
    </div>
  </fieldset>

  <fieldset class="sheet-section">
    <legend class="sheet-section__title">Vehicle</legend>
    <div class="grid grid--4">
      ${field({ name: "vehicle.make", label: "Make", value: v.make, required: true, attrs: 'autocomplete="off" data-veh' })}
      ${field({ name: "vehicle.model", label: "Model", value: v.model, required: true, attrs: 'autocomplete="off" data-veh' })}
      ${field({ name: "vehicle.year", label: "Year", type: "number", value: v.year, required: true, attrs: `min="1950" max="${thisYear + 1}" step="1" inputmode="numeric" data-veh` })}
      ${field({ name: "vehicle.variant", label: "Variant / grade", value: v.variant, attrs: 'autocomplete="off" data-veh' })}
      ${field({ name: "vehicle.chassis", label: "Chassis / VIN", value: v.chassis, required: true, wide: true, attrs: 'autocomplete="off" spellcheck="false" data-veh', num: true })}
      ${field({ name: "vehicle.engineNumber", label: "Engine no.", value: v.engineNumber, attrs: 'autocomplete="off" spellcheck="false"' })}
      ${field({ name: "vehicle.engineCapacity", label: "Engine capacity (cc)", type: "number", value: v.engineCapacity, attrs: 'min="0" step="1" inputmode="numeric"' })}
      ${field({ name: "vehicle.colour", label: "Colour", value: v.colour, attrs: 'autocomplete="off"' })}
      ${field({ name: "vehicle.fuelType", label: "Fuel type", value: v.fuelType, attrs: 'list="dl-fuel" autocomplete="off"' })}
      ${field({ name: "vehicle.transmission", label: "Transmission", value: v.transmission, attrs: 'list="dl-trans" autocomplete="off"' })}
      ${field({ name: "vehicle.mileage", label: "Mileage (km)", type: "number", value: v.mileage, attrs: 'min="0" step="1" inputmode="numeric"' })}
      ${field({ name: "vehicle.registrationNumber", label: "Registration no.", value: v.registrationNumber, wide: true, attrs: 'autocomplete="off"', hint: "Optional" })}
      <div class="cell cell--wide">
        <span class="cell__label" id="cond-label">Condition</span>
        <div class="choice" role="radiogroup" aria-labelledby="cond-label">
          <label class="choice__opt"><input type="radio" name="vehicle.condition" value="used"${v.condition !== "new" ? " checked" : ""}> Used</label>
          <label class="choice__opt"><input type="radio" name="vehicle.condition" value="new"${v.condition === "new" ? " checked" : ""}> New</label>
        </div>
      </div>
    </div>
    ${datalist("dl-fuel", FUELS)}${datalist("dl-trans", TRANSMISSIONS)}
  </fieldset>

  <fieldset class="sheet-section">
    <legend class="sheet-section__title">Line items</legend>
    <div class="items-wrap">
      <table class="items-table">
        <thead>
          <tr>
            <th scope="col" class="it-desc">Description</th>
            <th scope="col" class="it-qty">Qty</th>
            <th scope="col" class="it-price">Unit price (${esc(sym)})</th>
            <th scope="col" class="it-amt">Amount</th>
            <th scope="col" class="it-rm"><span class="visually-hidden">Remove</span></th>
          </tr>
        </thead>
        <tbody id="items-body"></tbody>
      </table>
    </div>
    <div class="items-add">
      <button type="button" class="btn btn--secondary btn--small" data-add-item="">${icon("plus")}Add line</button>
      ${QUICK_ITEMS.map((q) => `<button type="button" class="btn btn--ghost btn--small" data-add-item="${esc(q)}">${icon("plus")}${esc(q)}</button>`).join("")}
    </div>
    <span class="cell__error items-error" id="items-err" hidden></span>
  </fieldset>

  <div class="form-split">
    <fieldset class="sheet-section">
      <legend class="sheet-section__title">Terms</legend>
      <div class="grid grid--1">
        ${textarea({ name: "paymentTerms", label: "Payment terms", value: d.paymentTerms, rows: 3 })}
        ${textarea({ name: "comments", label: "Comments", value: d.comments, rows: 3 })}
      </div>
    </fieldset>

    <fieldset class="sheet-section">
      <legend class="sheet-section__title">Totals</legend>
      <div class="grid grid--2">
        ${field({ name: "discount", label: `Discount (${sym})`, type: "number", value: d.discount || "", attrs: `min="0" step="${fmt.step}" inputmode="${fmt.inputmode}" placeholder="${fmt.placeholder}"`, num: true })}
        ${field({ name: "taxRate", label: "Tax rate (%)", type: "number", value: d.taxRate ?? "", attrs: 'min="0" max="100" step="0.01" inputmode="decimal"', num: true })}
      </div>
      <dl class="totals" id="totals" aria-live="polite"></dl>
    </fieldset>
  </div>

  <div class="form-actions">
    <a class="btn btn--ghost" href="#/invoices">Cancel</a>
    <span class="form-actions__spacer"></span>
    <span class="form-actions__total" id="sticky-total"></span>
    <button type="submit" class="btn btn--secondary" data-mode="draft">Save as draft</button>
    <button type="submit" class="btn btn--primary" data-mode="view">${icon("check")}Save and view</button>
  </div>
</form>`;
}

function itemRowHTML(it, i, auto, fmt) {
  const amt = fmt.round((parseFloat(it.quantity) || 0) * fmt.round(it.unitPrice));
  return `
<tr data-i="${i}">
  <td class="it-desc">
    <label class="visually-hidden" for="it-d-${i}">Line ${i + 1} description</label>
    <textarea class="cell__input cell__input--line" id="it-d-${i}" data-k="description" rows="1">${esc(it.description)}</textarea>
    ${i === 0 ? `<span class="auto-note" id="auto-note">${auto
      ? "Filled from vehicle details"
      : `Edited by hand. <button type="button" class="linkbtn" id="relink">Use vehicle details again</button>`}</span>` : ""}
  </td>
  <td class="it-qty" data-label="Qty">
    <label class="visually-hidden" for="it-q-${i}">Line ${i + 1} quantity</label>
    <input class="cell__input num" id="it-q-${i}" data-k="quantity" type="number" min="0" step="any" inputmode="decimal" value="${esc(it.quantity)}">
  </td>
  <td class="it-price" data-label="Unit price">
    <label class="visually-hidden" for="it-p-${i}">Line ${i + 1} unit price</label>
    <input class="cell__input num" id="it-p-${i}" data-k="unitPrice" type="number" min="0" step="${fmt.step}" inputmode="${fmt.inputmode}" value="${esc(it.unitPrice)}" placeholder="${fmt.placeholder}">
  </td>
  <td class="it-amt num" data-amt data-label="Amount">${esc(fmt.money(amt))}</td>
  <td class="it-rm">
    <button type="button" class="icon-btn" data-remove="${i}" aria-label="Remove line ${i + 1}" title="Remove line">${icon("trash")}</button>
  </td>
</tr>`;
}

/** Collect plain fields into a nested object. */
function readFields(form) {
  const out = { customer: {}, vehicle: {} };
  for (const el of form.querySelectorAll("[name]")) {
    if (el.type === "radio" && !el.checked) continue;
    const parts = el.name.split(".");
    if (parts.length === 2) out[parts[0]][parts[1]] = el.value;
    else out[el.name] = el.value;
  }
  return out;
}

function validate(data, fmt) {
  const errors = [];
  const req = [
    ["customer.name", data.customer.name, "Customer name is required."],
    ["vehicle.make", data.vehicle.make, "Vehicle make is required."],
    ["vehicle.model", data.vehicle.model, "Vehicle model is required."],
    ["vehicle.year", data.vehicle.year, "Vehicle year is required."],
    ["vehicle.chassis", data.vehicle.chassis, "Chassis or VIN number is required."],
    ["issueDate", data.issueDate, "Issue date is required."],
    ["validUntil", data.validUntil, "Valid until date is required."],
  ];
  for (const [name, val, msg] of req) if (!String(val ?? "").trim()) errors.push({ name, msg });
  const y = parseInt(data.vehicle.year, 10);
  const maxYear = new Date().getFullYear() + 1;
  if (data.vehicle.year && (!y || y < 1950 || y > maxYear)) errors.push({ name: "vehicle.year", msg: `Year must be between 1950 and ${maxYear}.` });
  if (data.issueDate && data.validUntil && data.validUntil < data.issueDate) errors.push({ name: "validUntil", msg: "Valid until cannot be before the issue date." });
  const priced = data.items.filter((it) => String(it.description).trim() && fmt.round(it.unitPrice) > 0 && parseFloat(it.quantity) > 0);
  if (priced.length === 0) errors.push({ name: "items", msg: "Add at least one line item with a description, quantity and price." });
  if (parseFloat(data.discount) < 0) errors.push({ name: "discount", msg: "Discount cannot be negative." });
  const tr = parseFloat(data.taxRate);
  if (data.taxRate !== "" && (tr < 0 || tr > 100)) errors.push({ name: "taxRate", msg: "Tax rate must be between 0 and 100." });
  return errors;
}

export async function showForm({ params, query }) {
  setActiveNav("invoices");
  const isNew = !params.id;
  mount(`<div class="page-head"><span class="skeleton skeleton--title"></span></div>${'<span class="skeleton skeleton--block"></span>'.repeat(3)}`, { title: isNew ? "New invoice" : "Edit invoice", busy: true });

  let settings, source = null;
  try {
    settings = await loadSettings();
    if (!isNew) source = await getInvoice(params.id);
    else if (query.from) source = await getInvoice(query.from);
  } catch (err) {
    mount(errorBlock("Could not open the form.", dataErrorMessage(err)), { title: "Invoice" });
    return;
  }
  if (!isNew && !source) {
    mount(`${errorBlock("Invoice not found.", "It may have been deleted, or the link is wrong.")}<p><a class="btn btn--secondary" href="#/invoices">Back to invoices</a></p>`, { title: "Not found" });
    return;
  }

  const fmt = moneyFormat(settings);
  const issue = todayISO();
  const fresh = {
    invoiceNumber: "",
    issueDate: issue,
    validUntil: addDaysISO(issue, settings.defaultValidityDays || 14),
    status: "draft",
    customer: { name: "", address: "", city: "", phone: "", email: "", idNumber: "" },
    vehicle: { make: "", model: "", year: "", variant: "", colour: "", chassis: "", engineNumber: "", engineCapacity: "", fuelType: "", transmission: "", mileage: "", registrationNumber: "", condition: "used" },
    items: [blankItem()],
    firstItemAuto: true,
    discount: "",
    taxRate: settings.defaultTaxRate ?? 0,
    paymentTerms: settings.defaultPaymentTerms || "",
    comments: "",
  };

  let d;
  if (isNew && source) {
    // Duplicate: copy customer, vehicle, items and terms. New number, new dates, back to draft.
    d = {
      ...fresh,
      customer: { ...fresh.customer, ...source.customer },
      vehicle: { ...fresh.vehicle, ...source.vehicle },
      items: (source.items || []).map((it) => ({ description: it.description, quantity: it.quantity, unitPrice: it.unitPrice })),
      firstItemAuto: !!source.firstItemAuto,
      discount: source.discount || "",
      taxRate: source.taxRate ?? fresh.taxRate,
      paymentTerms: source.paymentTerms ?? fresh.paymentTerms,
      comments: source.comments || "",
    };
    if (!d.items.length) d.items = [blankItem()];
  } else if (source) {
    d = {
      ...fresh,
      ...source,
      customer: { ...fresh.customer, ...source.customer },
      vehicle: { ...fresh.vehicle, ...source.vehicle },
      items: (source.items || []).map((it) => ({ description: it.description, quantity: it.quantity, unitPrice: it.unitPrice })),
      // Older records without the flag: auto only if the text still matches.
      firstItemAuto: source.firstItemAuto ?? (source.items?.[0]?.description === vehicleDescription(source.vehicle)),
    };
    if (!d.items.length) d.items = [blankItem()];
  } else {
    d = fresh;
  }

  const items = d.items.map((it) => ({ ...it }));
  let firstAuto = d.firstItemAuto;
  let dirty = false;
  let saving = false;

  const el = mount(formHTML(d, { isNew, fmt, settingsMissing: isSettingsMissing() }), {
    title: isNew ? (query.from ? "Duplicate invoice" : "New invoice") : `Edit ${d.invoiceNumber}`,
  });
  if (isNew && query.from && source) toast(`Copied from ${source.invoiceNumber}. Saving creates a new invoice.`);
  const form = el.querySelector("#inv-form");
  const body = form.querySelector("#items-body");
  const totalsEl = form.querySelector("#totals");
  const stickyTotal = form.querySelector("#sticky-total");

  function currentVehicle() {
    return readFields(form).vehicle;
  }

  function syncAuto() {
    if (!firstAuto || !items.length) return;
    const desc = vehicleDescription(currentVehicle());
    items[0].description = desc;
    const ta = body.querySelector("#it-d-0");
    if (ta && ta.value !== desc) {
      ta.value = desc;
      fit(ta);
    }
  }

  function fit(ta) {
    ta.style.height = "auto";
    ta.style.height = ta.scrollHeight + "px";
  }

  function renderItems() {
    body.innerHTML = items.map((it, i) => itemRowHTML(it, i, firstAuto, fmt)).join("");
    body.querySelectorAll("textarea").forEach(fit);
    // A single line cannot be removed: keep at least one row to type into.
    const rm = body.querySelectorAll("[data-remove]");
    if (rm.length === 1) rm[0].disabled = true;
  }

  function renderTotals() {
    const f = readFields(form);
    const t = computeTotals({ items, discount: f.discount, taxRate: f.taxRate, digits: fmt.digits });
    body.querySelectorAll("tr").forEach((tr, i) => {
      const cell = tr.querySelector("[data-amt]");
      if (cell && t.items[i]) cell.textContent = fmt.money(t.items[i].amount);
    });
    totalsEl.innerHTML = `
      <div><dt>Subtotal</dt><dd class="num">${esc(fmt.money(t.subtotal))}</dd></div>
      <div><dt>Discount</dt><dd class="num">${esc(fmt.money(t.discount ? -t.discount : 0))}</dd></div>
      <div><dt>Tax${t.taxRate ? ` (${t.taxRate}%)` : ""}</dt><dd class="num">${esc(fmt.money(t.tax))}</dd></div>
      <div class="totals__grand"><dt>Total</dt><dd class="num">${esc(fmt.money(t.total))}</dd></div>`;
    stickyTotal.innerHTML = `Total <strong class="num">${esc(fmt.money(t.total))}</strong>`;
  }

  function clearError(name) {
    const id = name === "items" ? "items-err" : "f-" + name.replace(/\./g, "-") + "-err";
    const err = form.querySelector("#" + CSS.escape(id));
    if (err) err.hidden = true;
    const input = name === "items" ? null : form.querySelector(`[name="${name}"]`);
    if (input) {
      input.removeAttribute("aria-invalid");
      input.closest(".cell")?.classList.remove("cell--error");
    }
  }

  function currentData() {
    const f = readFields(form);
    return { ...f, items };
  }

  function showErrors(errors, { focus = true } = {}) {
    form.querySelectorAll(".cell__error").forEach((e) => (e.hidden = true));
    form.querySelectorAll("[aria-invalid]").forEach((e) => e.removeAttribute("aria-invalid"));
    form.querySelectorAll(".cell--error").forEach((e) => e.classList.remove("cell--error"));
    const box = form.querySelector("#form-errors");
    if (!errors.length) {
      box.hidden = true;
      return;
    }
    for (const { name, msg } of errors) {
      if (name === "items") {
        const e = form.querySelector("#items-err");
        e.textContent = msg;
        e.hidden = false;
        continue;
      }
      const input = form.querySelector(`[name="${name}"]`);
      const e = form.querySelector("#" + CSS.escape("f-" + name.replace(/\./g, "-") + "-err"));
      if (input) {
        input.setAttribute("aria-invalid", "true");
        input.setAttribute("aria-describedby", e.id);
        input.closest(".cell")?.classList.add("cell--error");
      }
      if (e) {
        e.textContent = msg;
        e.hidden = false;
      }
    }
    box.innerHTML = `<p class="notice__title">Fix ${errors.length === 1 ? "this" : `these ${errors.length} things`} before saving</p><ul>${errors.map((x) => `<li>${esc(x.msg)}</li>`).join("")}</ul>`;
    box.hidden = false;
    if (!focus) return;
    const first = errors[0].name === "items" ? body.querySelector("[data-k='unitPrice']") : form.querySelector(`[name="${errors[0].name}"]`);
    (first || box).focus();
    first?.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  // ---- events ----
  form.addEventListener("input", (e) => {
    dirty = true;
    const t = e.target;
    if (t.name) clearError(t.name);
    if (t.matches("[data-veh]")) syncAuto();
    if (t.name === "issueDate" && isNew && t.value) {
      const vu = form.querySelector("[name='validUntil']");
      vu.value = addDaysISO(t.value, settings.defaultValidityDays || 14);
    }
    const row = t.closest("tr[data-i]");
    if (row && t.dataset.k) {
      const i = parseInt(row.dataset.i, 10);
      items[i][t.dataset.k] = t.value;
      if (t.dataset.k === "description") {
        fit(t);
        if (i === 0 && firstAuto) {
          firstAuto = false;
          const note = body.querySelector("#auto-note");
          if (note) note.innerHTML = `Edited by hand. <button type="button" class="linkbtn" id="relink">Use vehicle details again</button>`;
        }
      }
      clearError("items");
    }
    renderTotals();
    // After a failed save, keep the error list in step with what the user fixes.
    if (!form.querySelector("#form-errors").hidden) showErrors(validate(currentData(), fmt), { focus: false });
  });

  form.querySelector("[name='vehicle.chassis']").addEventListener("blur", (e) => {
    const up = e.target.value.toUpperCase().trim();
    if (up !== e.target.value) {
      e.target.value = up;
      syncAuto();
    }
  });

  form.addEventListener("click", (e) => {
    if (e.target.closest("#relink")) {
      firstAuto = true;
      dirty = true;
      renderItems();
      syncAuto();
      renderTotals();
      body.querySelector("#it-p-0")?.focus();
      return;
    }
    const add = e.target.closest("[data-add-item]");
    if (add) {
      items.push(blankItem(add.dataset.addItem));
      dirty = true;
      renderItems();
      renderTotals();
      const i = items.length - 1;
      body.querySelector(add.dataset.addItem ? `#it-p-${i}` : `#it-d-${i}`)?.focus();
      return;
    }
    const rm = e.target.closest("[data-remove]");
    if (rm && items.length > 1) {
      const i = parseInt(rm.dataset.remove, 10);
      items.splice(i, 1);
      if (i === 0) firstAuto = false;
      dirty = true;
      renderItems();
      renderTotals();
      body.querySelector(`#it-d-${Math.min(i, items.length - 1)}`)?.focus();
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (saving) return;
    const mode = e.submitter?.dataset.mode || "view";
    const f = readFields(form);
    const data = {
      ...f,
      invoiceNumber: d.invoiceNumber,
      status: mode === "draft" ? "draft" : f.status,
      items: items.filter((it) => String(it.description).trim() || fmt.round(it.unitPrice) > 0),
      firstItemAuto: firstAuto,
    };
    const errors = validate({ ...data, items }, fmt);
    if (errors.length) {
      showErrors(errors);
      return;
    }
    showErrors([]);
    saving = true;
    const buttons = form.querySelectorAll("button[type='submit']");
    buttons.forEach((b) => (b.disabled = true));
    e.submitter?.classList.add("is-loading");
    try {
      const res = await saveInvoice(isNew ? null : params.id, data, { digits: fmt.digits });
      dirty = false;
      toast(`${res.invoiceNumber} saved${mode === "draft" ? " as draft" : ""}.`);
      if (mode === "draft") navigate(`#/invoices/${encodeURIComponent(res.id)}/edit`, { replace: true });
      else navigate(`#/invoices/${encodeURIComponent(res.id)}`);
    } catch (err) {
      toast("Not saved. " + dataErrorMessage(err), { tone: "error", timeout: 7000 });
      buttons.forEach((b) => (b.disabled = false));
      e.submitter?.classList.remove("is-loading");
    } finally {
      saving = false;
    }
  });

  const beforeUnload = (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = "";
    }
  };
  window.addEventListener("beforeunload", beforeUnload);
  setLeaveCheck(() => (dirty ? "You have unsaved changes on this invoice. Leave without saving?" : null));

  renderItems();
  if (firstAuto) syncAuto();
  renderTotals();
  if (isNew) form.querySelector("[name='customer.name']").focus({ preventScroll: true });

  return () => window.removeEventListener("beforeunload", beforeUnload);
}
