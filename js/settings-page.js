// Settings screen: edit settings/business, including the logo.

import { esc } from "./utils.js";
import { mount, icon, errorBlock, dataErrorMessage, setActiveNav, toast } from "./ui.js";
import { loadSettings, saveSettings, resizeLogo } from "./settings.js";
import { setLeaveCheck } from "./router.js";

function cell({ name, label, value = "", type = "text", wide = false, hint = "", attrs = "" }) {
  const id = "s-" + name.replace(/\./g, "-");
  return `
<div class="cell${wide ? " cell--wide" : ""}">
  <label class="cell__label" for="${id}">${esc(label)}</label>
  <input class="cell__input" id="${id}" name="${name}" type="${type}" value="${esc(value)}" ${attrs}>
  ${hint ? `<span class="cell__hint">${esc(hint)}</span>` : ""}
</div>`;
}

function area({ name, label, value = "", rows = 3, hint = "" }) {
  const id = "s-" + name.replace(/\./g, "-");
  return `
<div class="cell cell--wide">
  <label class="cell__label" for="${id}">${esc(label)}</label>
  <textarea class="cell__input cell__input--area" id="${id}" name="${name}" rows="${rows}">${esc(value)}</textarea>
  ${hint ? `<span class="cell__hint">${esc(hint)}</span>` : ""}
</div>`;
}

export async function showSettings() {
  setActiveNav("settings");
  mount(`<div class="page-head"><h1 class="page-title">Settings</h1></div>${'<span class="skeleton skeleton--block"></span>'.repeat(3)}`, { title: "Settings", busy: true });
  let s;
  try {
    s = await loadSettings({ fresh: true });
  } catch (err) {
    mount(`<div class="page-head"><h1 class="page-title">Settings</h1></div>${errorBlock("Could not load settings.", dataErrorMessage(err))}`, { title: "Settings" });
    return;
  }
  let logo = s.logo || "";
  let dirty = false;

  const el = mount(`
<form class="settings-form" id="settings-form" novalidate>
  <div class="page-head">
    <div class="page-head__title"><h1 class="page-title">Settings</h1></div>
    <p class="page-sub">These details print on every invoice. Changes apply to new and existing invoices when you view or print them.</p>
  </div>

  <fieldset class="sheet-section">
    <legend class="sheet-section__title">Company</legend>
    <div class="settings-company">
      <div class="logo-cell">
        <span class="cell__label" id="logo-label">Logo</span>
        <div class="logo-preview" id="logo-preview" aria-labelledby="logo-label"></div>
        <div class="logo-actions">
          <label class="btn btn--secondary btn--small file-btn">${icon("upload")}<span>Upload logo</span><input type="file" id="logo-file" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="visually-hidden"></label>
          <button type="button" class="btn btn--ghost btn--small" id="logo-remove">Remove</button>
        </div>
        <span class="cell__hint" id="logo-hint">Resized to 300px wide. PNG with a transparent background looks best.</span>
      </div>
      <div class="grid grid--2">
        ${cell({ name: "companyName", label: "Company name", value: s.companyName, wide: true })}
        ${area({ name: "addressLines", label: "Address", value: s.addressLines, rows: 2, hint: "One line per row." })}
        ${cell({ name: "city", label: "City", value: s.city })}
        ${cell({ name: "country", label: "Country", value: s.country })}
        ${cell({ name: "phone", label: "Phone", type: "tel", value: s.phone })}
        ${cell({ name: "fax", label: "Fax", type: "tel", value: s.fax, hint: "Optional" })}
        ${cell({ name: "email", label: "Email", type: "email", value: s.email })}
        ${cell({ name: "website", label: "Website", value: s.website })}
        ${cell({ name: "registrationNumber", label: "Business registration no.", value: s.registrationNumber })}
        ${cell({ name: "taxId", label: "Tax ID", value: s.taxId, hint: "Optional" })}
      </div>
    </div>
  </fieldset>

  <fieldset class="sheet-section">
    <legend class="sheet-section__title">Bank details</legend>
    <div class="grid grid--3">
      ${cell({ name: "bank.bankName", label: "Bank name", value: s.bank.bankName })}
      ${cell({ name: "bank.branch", label: "Branch", value: s.bank.branch })}
      ${cell({ name: "bank.swift", label: "SWIFT code", value: s.bank.swift, attrs: 'spellcheck="false"' })}
      ${cell({ name: "bank.accountName", label: "Account name", value: s.bank.accountName })}
      ${cell({ name: "bank.accountNumber", label: "Account number", value: s.bank.accountNumber, wide: true, attrs: 'spellcheck="false"' })}
    </div>
  </fieldset>

  <fieldset class="sheet-section">
    <legend class="sheet-section__title">Invoice defaults</legend>
    <div class="grid grid--4">
      ${cell({ name: "currencyCode", label: "Currency code", value: s.currencyCode, attrs: 'maxlength="3" spellcheck="false" placeholder="USD"', hint: "For example USD, LKR, EUR" })}
      ${cell({ name: "currencySymbol", label: "Currency symbol", value: s.currencySymbol, attrs: 'maxlength="4" placeholder="$"', hint: "For example $, Rs" })}
      ${cell({ name: "defaultTaxRate", label: "Default tax rate (%)", type: "number", value: s.defaultTaxRate, attrs: 'min="0" max="100" step="0.01" inputmode="decimal"' })}
      ${cell({ name: "defaultValidityDays", label: "Valid for (days)", type: "number", value: s.defaultValidityDays, attrs: 'min="1" max="365" step="1" inputmode="numeric"' })}
      ${area({ name: "defaultPaymentTerms", label: "Default payment terms", value: s.defaultPaymentTerms, rows: 3, hint: "Prefilled on new invoices. You can still change it per invoice." })}
      ${area({ name: "footerNote", label: "Footer note", value: s.footerNote, rows: 2, hint: "Printed at the bottom of every invoice." })}
    </div>
  </fieldset>

  <div class="form-actions">
    <span class="form-actions__spacer"></span>
    <button type="submit" class="btn btn--primary">${icon("check")}Save settings</button>
  </div>
</form>`, { title: "Settings" });

  const form = el.querySelector("#settings-form");
  const preview = el.querySelector("#logo-preview");
  const hint = el.querySelector("#logo-hint");
  const removeBtn = el.querySelector("#logo-remove");

  function renderLogo() {
    preview.innerHTML = logo
      ? `<img src="${esc(logo)}" alt="Current logo">`
      : `<span class="logo-preview__empty">No logo</span>`;
    removeBtn.hidden = !logo;
  }

  el.querySelector("#logo-file").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    hint.textContent = "Resizing";
    try {
      logo = await resizeLogo(file);
      const kb = Math.ceil((logo.length - logo.indexOf(",") - 1) * 3 / 4 / 1024);
      hint.textContent = `Ready: ${kb} KB. Save settings to keep it.`;
      dirty = true;
      renderLogo();
    } catch (err) {
      hint.textContent = err.message;
      toast(err.message, { tone: "error", timeout: 6000 });
    }
  });
  removeBtn.addEventListener("click", () => {
    logo = "";
    dirty = true;
    hint.textContent = "Logo removed. Save settings to confirm.";
    renderLogo();
  });
  form.addEventListener("input", () => (dirty = true));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = { bank: {} };
    for (const f of form.querySelectorAll("[name]")) {
      const [a, b] = f.name.split(".");
      if (b) data[a][b] = f.value.trim();
      else data[a] = f.value.trim();
    }
    data.currencyCode = data.currencyCode.toUpperCase();
    data.defaultTaxRate = Math.min(Math.max(parseFloat(data.defaultTaxRate) || 0, 0), 100);
    data.defaultValidityDays = Math.min(Math.max(parseInt(data.defaultValidityDays, 10) || 14, 1), 365);
    data.logo = logo;
    const btn = e.submitter;
    btn.disabled = true;
    btn.classList.add("is-loading");
    try {
      await saveSettings(data);
      dirty = false;
      toast("Settings saved.");
    } catch (err) {
      toast("Not saved. " + dataErrorMessage(err), { tone: "error", timeout: 7000 });
    } finally {
      btn.disabled = false;
      btn.classList.remove("is-loading");
    }
  });

  const beforeUnload = (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = "";
    }
  };
  window.addEventListener("beforeunload", beforeUnload);
  setLeaveCheck(() => (dirty ? "Your settings changes are not saved. Leave anyway?" : null));
  renderLogo();
  return () => window.removeEventListener("beforeunload", beforeUnload);
}
