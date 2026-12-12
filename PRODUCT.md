# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML, CSS and vanilla ES modules, no build step, hosted on GitHub Pages. Firebase (Firestore and Auth, Spark plan) is the only backend. Pinned by the owner's brief.

## Users

One person: a used car seller (working name TrustWorld, inferred from the project folder) who prepares pro forma invoices for buyers. Typical scene (inferred): at a desk or showroom counter, often with the buyer waiting, typing in vehicle and customer details, then printing or saving a PDF to hand over or send.

## Product Purpose

Turn a car sale into a correct, professional pro forma invoice in a few minutes, keep every invoice in one place, and make past invoices easy to find, reopen, duplicate and reprint. Success: the printed A4 document looks trustworthy to the buyer and their bank or finance company, and the numbers are always right.

## Positioning

A tool shaped around one car sale at a time: the vehicle's identity (make, model, year, chassis) generates the main line item, so the invoice and the car never disagree.

## Operating Context

Desktop or laptop browser, sometimes a tablet. The printed A4 page is the real output; the app screens are working surfaces. Buyers may take the PDF to a bank or leasing company (inferred).

## Capabilities and Constraints

- Sequential numbers PF-YYYY-0001, resetting yearly.
- Statuses: draft, sent, accepted, cancelled.
- Single user, email and password login, no sign up.
- No em dashes or en dashes anywhere.
- Currency, tax rate, validity days, payment terms and footer note come from settings.
- Inferred: likely Sri Lankan market (NIC field, SWIFT, vehicles like Toyota Aqua); currency is configurable, not assumed.

## Brand Commitments

None supplied yet. Logo is uploaded by the seller in Settings.

## Evidence on Hand

No real invoices, logo or business details provided. Sample data in the dev preview route is synthetic and labeled.

## Product Principles

1. The printed document is the product; the app serves it.
2. Numbers must be right: totals computed one way, rounded to 2 decimals, shown with the configured currency.
3. Fast for repeat work: duplicate and edit beats starting over.
4. Calm and trustworthy, never flashy.
