// invoices collection and the counters/invoices sequence.

import { getFirebase } from "./firebase.js";
import { computeTotals, formatInvoiceNumber, STATUSES } from "./utils.js";

/**
 * Issue the next invoice number inside a transaction, so two saves can never get the same number.
 * counters/invoices holds { year, seq }. A new calendar year starts again at 0001.
 */
export async function nextInvoiceNumber(issueDate) {
  const { db, fs } = await getFirebase();
  const year = parseInt(String(issueDate || "").slice(0, 4), 10) || new Date().getFullYear();
  const ref = fs.doc(db, "counters", "invoices");
  return fs.runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.exists() ? snap.data() : {};
    const seq = data.year === year ? (data.seq || 0) + 1 : 1;
    tx.set(ref, { year, seq, updatedAt: fs.serverTimestamp() });
    return formatInvoiceNumber(year, seq);
  });
}

/** Normalise form data into the stored shape, with totals recomputed to the currency's decimals. */
export function buildInvoiceRecord(data, { digits = 2 } = {}) {
  const t = computeTotals({ items: data.items, discount: data.discount, taxRate: data.taxRate, digits });
  return {
    invoiceNumber: data.invoiceNumber || "",
    issueDate: data.issueDate || "",
    validUntil: data.validUntil || "",
    status: STATUSES.includes(data.status) ? data.status : "draft",
    customer: {
      name: data.customer?.name?.trim() || "",
      address: data.customer?.address?.trim() || "",
      city: data.customer?.city?.trim() || "",
      phone: data.customer?.phone?.trim() || "",
      email: data.customer?.email?.trim() || "",
      idNumber: data.customer?.idNumber?.trim() || "",
    },
    vehicle: {
      make: data.vehicle?.make?.trim() || "",
      model: data.vehicle?.model?.trim() || "",
      year: data.vehicle?.year ? parseInt(data.vehicle.year, 10) || "" : "",
      variant: data.vehicle?.variant?.trim() || "",
      colour: data.vehicle?.colour?.trim() || "",
      chassis: data.vehicle?.chassis?.trim() || "",
      engineNumber: data.vehicle?.engineNumber?.trim() || "",
      engineCapacity: data.vehicle?.engineCapacity ? parseInt(data.vehicle.engineCapacity, 10) || "" : "",
      fuelType: data.vehicle?.fuelType || "",
      transmission: data.vehicle?.transmission || "",
      mileage: data.vehicle?.mileage ? parseInt(String(data.vehicle.mileage).replace(/,/g, ""), 10) || "" : "",
      registrationNumber: data.vehicle?.registrationNumber?.trim() || "",
      condition: data.vehicle?.condition === "new" ? "new" : "used",
    },
    items: t.items.map((it) => ({
      description: String(it.description || "").trim(),
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      amount: it.amount,
    })),
    firstItemAuto: !!data.firstItemAuto,
    discount: t.discount,
    taxRate: t.taxRate,
    subtotal: t.subtotal,
    tax: t.tax,
    total: t.total,
    paymentTerms: data.paymentTerms || "",
    comments: data.comments || "",
    // Lowercase copies for searching.
    search: [data.invoiceNumber, data.customer?.name, data.vehicle?.chassis].filter(Boolean).join(" ").toLowerCase(),
  };
}

export async function listInvoices() {
  const { db, fs } = await getFirebase();
  const q = fs.query(fs.collection(db, "invoices"), fs.orderBy("createdAt", "desc"), fs.limit(1000));
  const snap = await fs.getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getInvoice(id) {
  const { db, fs } = await getFirebase();
  const snap = await fs.getDoc(fs.doc(db, "invoices", id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

/** Create or update. New invoices get a number from the counter. Returns the saved id and number. */
export async function saveInvoice(id, data, { digits = 2 } = {}) {
  const { db, fs } = await getFirebase();
  if (id) {
    const record = buildInvoiceRecord(data, { digits });
    await fs.updateDoc(fs.doc(db, "invoices", id), { ...record, updatedAt: fs.serverTimestamp() });
    return { id, invoiceNumber: record.invoiceNumber };
  }
  const invoiceNumber = await nextInvoiceNumber(data.issueDate);
  const record = buildInvoiceRecord({ ...data, invoiceNumber }, { digits });
  const ref = await fs.addDoc(fs.collection(db, "invoices"), {
    ...record,
    createdAt: fs.serverTimestamp(),
    updatedAt: fs.serverTimestamp(),
  });
  return { id: ref.id, invoiceNumber };
}

export async function setStatus(id, status) {
  if (!STATUSES.includes(status)) throw new Error("Unknown status");
  const { db, fs } = await getFirebase();
  await fs.updateDoc(fs.doc(db, "invoices", id), { status, updatedAt: fs.serverTimestamp() });
}
