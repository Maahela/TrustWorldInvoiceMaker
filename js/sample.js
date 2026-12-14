// Synthetic sample data for the dev only #/preview-sample route. Never written to Firestore.

import { withDefaults } from "./settings.js";
import { todayISO, addDaysISO, vehicleDescription } from "./utils.js";

export function sampleSettings() {
  return withDefaults({
    companyName: "TrustWorld Auto Traders",
    addressLines: "No. 12, Example Road\nSample Town",
    city: "Colombo",
    country: "Sri Lanka",
    phone: "+94 11 000 0000",
    fax: "+94 11 000 0001",
    email: "sales@example.com",
    website: "www.example.com",
    registrationNumber: "PV 00000",
    taxId: "",
    bank: {
      bankName: "Example Bank PLC",
      branch: "City Branch",
      accountName: "TrustWorld Auto Traders",
      accountNumber: "0000 1234 5678",
      swift: "EXAMLKLX",
    },
    currencyCode: "USD",
    currencySymbol: "$",
    defaultTaxRate: 0,
    defaultValidityDays: 14,
    footerNote: "Sample document generated from made up data for layout checking.",
  });
}

export function sampleInvoice() {
  const issue = todayISO();
  const vehicle = {
    make: "Toyota",
    model: "Aqua",
    year: 2018,
    variant: "G",
    colour: "Pearl White",
    chassis: "NHP10-1234567",
    engineNumber: "1NZ-X123456",
    engineCapacity: 1500,
    fuelType: "Hybrid",
    transmission: "Automatic",
    mileage: 48250,
    registrationNumber: "",
    condition: "used",
  };
  return {
    id: "sample",
    invoiceNumber: "PF-2026-0007",
    issueDate: issue,
    validUntil: addDaysISO(issue, 14),
    status: "draft",
    customer: {
      name: "A. B. Sample Customer",
      address: "45 Placeholder Lane",
      city: "Kandy",
      phone: "+94 77 000 0000",
      email: "customer@example.com",
      idNumber: "000000000V",
    },
    vehicle,
    items: [
      { description: vehicleDescription(vehicle), quantity: 1, unitPrice: 14250 },
      { description: "Registration and transfer fees", quantity: 1, unitPrice: 385.5 },
      { description: "Comprehensive insurance, first year", quantity: 1, unitPrice: 612.75 },
      { description: "Floor mats and boot liner", quantity: 2, unitPrice: 24.99 },
    ],
    discount: 250,
    taxRate: 8,
    paymentTerms: "50% deposit to reserve the vehicle.\nBalance due before delivery. Bank transfer or bank draft only.",
    comments: "Vehicle inspected and serviced. Spare key included.",
  };
}
