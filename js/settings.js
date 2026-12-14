// settings/business document: load, cache, save. Plus client side logo resizing.

import { getFirebase } from "./firebase.js";

export const DEFAULT_SETTINGS = {
  companyName: "",
  addressLines: "",
  city: "",
  country: "",
  phone: "",
  fax: "",
  email: "",
  website: "",
  registrationNumber: "",
  taxId: "",
  bank: { bankName: "", branch: "", accountName: "", accountNumber: "", swift: "" },
  currencyCode: "USD",
  currencySymbol: "$",
  defaultTaxRate: 0,
  defaultValidityDays: 14,
  defaultPaymentTerms: "50% deposit to reserve the vehicle. Balance due before delivery.",
  footerNote: "",
  logo: "",
};

let cache = null;
// True when settings/business has never been saved (first run). Screens use it to prompt for Settings.
let missing = false;

export function isSettingsMissing() {
  return missing;
}

/** Merge stored data over defaults so missing fields never break rendering. */
export function withDefaults(data = {}) {
  return {
    ...DEFAULT_SETTINGS,
    ...data,
    bank: { ...DEFAULT_SETTINGS.bank, ...(data.bank || {}) },
  };
}

export async function loadSettings({ fresh = false } = {}) {
  if (cache && !fresh) return cache;
  const { db, fs } = await getFirebase();
  const snap = await fs.getDoc(fs.doc(db, "settings", "business"));
  missing = !snap.exists();
  cache = withDefaults(missing ? {} : snap.data());
  return cache;
}

export async function saveSettings(data) {
  const { db, fs } = await getFirebase();
  const clean = withDefaults(data);
  await fs.setDoc(fs.doc(db, "settings", "business"), { ...clean, updatedAt: fs.serverTimestamp() });
  cache = clean;
  missing = false;
  return clean;
}

export function clearSettingsCache() {
  cache = null;
  missing = false;
}

const MAX_WIDTH = 300;
const MAX_BYTES = 200 * 1024;

/**
 * Resize an image file to at most 300px wide and return a data URL under 200 KB.
 * Tries PNG first (keeps transparency), then WebP and JPEG at falling quality.
 */
export async function resizeLogo(file) {
  if (!file || !file.type.startsWith("image/")) throw new Error("Choose an image file (PNG, JPG, WebP or SVG).");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("That image could not be read. Try a PNG or JPG."));
      i.src = url;
    });
    const naturalW = img.naturalWidth || MAX_WIDTH;
    const naturalH = img.naturalHeight || MAX_WIDTH;
    const scale = Math.min(1, MAX_WIDTH / naturalW);
    const w = Math.max(1, Math.round(naturalW * scale));
    const h = Math.max(1, Math.round(naturalH * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);

    const bytes = (dataUrl) => Math.ceil((dataUrl.length - dataUrl.indexOf(",") - 1) * 3 / 4);
    let out = canvas.toDataURL("image/png");
    if (bytes(out) <= MAX_BYTES) return out;
    for (const q of [0.92, 0.8, 0.65, 0.5]) {
      out = canvas.toDataURL("image/webp", q);
      if (out.startsWith("data:image/webp") && bytes(out) <= MAX_BYTES) return out;
    }
    // JPEG has no transparency: paint white behind the logo first.
    const flat = document.createElement("canvas");
    flat.width = w;
    flat.height = h;
    const fctx = flat.getContext("2d");
    fctx.fillStyle = "#ffffff";
    fctx.fillRect(0, 0, w, h);
    fctx.drawImage(canvas, 0, 0);
    for (const q of [0.85, 0.7, 0.5, 0.35]) {
      out = flat.toDataURL("image/jpeg", q);
      if (bytes(out) <= MAX_BYTES) return out;
    }
    throw new Error("That logo is still over 200 KB after resizing. Try a simpler image.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
