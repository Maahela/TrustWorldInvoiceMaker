# Pro Forma Invoice Maker

A small web app for a used car seller: sign in, fill in a car sale, and print a clean A4 pro forma invoice or save it as a PDF. Every invoice is saved, so you can find, reopen, edit, duplicate and reprint it later.

It is plain HTML, CSS and JavaScript (no build step). It is hosted for free on **GitHub Pages**, and it uses **Firebase** (free Spark plan) to store the data and handle sign in.

**What you need:** a Google account (for Firebase), a GitHub account, and about 20 minutes.

---

## Contents

1. [Create the Firebase project](#1-create-the-firebase-project)
2. [Turn on Email/Password sign in](#2-turn-on-emailpassword-sign-in)
3. [Create the seller account](#3-create-the-seller-account)
4. [Find the account's User UID](#4-find-the-accounts-user-uid)
5. [Create the Firestore database (production mode)](#5-create-the-firestore-database-production-mode)
6. [Paste the security rules with your UID](#6-paste-the-security-rules-with-your-uid)
7. [Add the web app config to firebase-config.js](#7-add-the-web-app-config-to-firebase-configjs)
8. [Run it on your computer](#8-run-it-on-your-computer)
9. [Put it on GitHub Pages](#9-put-it-on-github-pages)
10. [Allow the GitHub Pages address to sign in](#10-allow-the-github-pages-address-to-sign-in)
11. [First use](#11-first-use)
12. [Troubleshooting](#troubleshooting)

---

## 1. Create the Firebase project

1. Go to **https://console.firebase.google.com** and sign in with your Google account.
2. Click **Create a project** (or **Add project**).
3. Type a name, for example `proforma-invoices`, and click **Continue**.
4. Google Analytics is not needed. Turn it off and click **Create project**.
5. Wait until it says the project is ready, then click **Continue**.

## 2. Turn on Email/Password sign in

1. In the left menu, open **Build > Authentication** (it may just say **Authentication**).
2. Click **Get started**.
3. Open the **Sign-in method** tab.
4. Click **Email/Password**, switch on the first toggle (**Email/Password**), leave "Email link" off, and click **Save**.

## 3. Create the seller account

The app has no sign up screen on purpose. You create the one account here.

1. Still in **Authentication**, open the **Users** tab.
2. Click **Add user**.
3. Enter the email address and a strong password the seller will use, then click **Add user**.

## 4. Find the account's User UID

1. In the **Users** list, find the account you just created.
2. The **User UID** column shows a long code such as `x7Gk2PqR9sTuVwXyZ0aBcDeFgH12`.
3. Hover over it and click the copy icon, or select and copy it. Keep it somewhere for step 6.

## 5. Create the Firestore database (production mode)

1. In the left menu, open **Build > Firestore Database**.
2. Click **Create database**.
3. Choose a **location** close to you (it cannot be changed later), then click **Next**.
4. Choose **Start in production mode** and click **Create**.

Production mode starts with everything locked. The next step opens it to your account only.

## 6. Paste the security rules with your UID

1. In **Firestore Database**, open the **Rules** tab.
2. Open the file **firestore.rules** from this folder in any text editor (Notepad is fine).
3. Find `OWNER_UID` and replace it with the User UID you copied in step 4. Keep the quotes. It should look like:

   ```
   return request.auth != null && request.auth.uid in ["x7Gk2PqR9sTuVwXyZ0aBcDeFgH12"];
   ```

   For a second seller account, add its UID inside the brackets: `["UID_ONE", "UID_TWO"]`.

4. Select everything in the file, copy it, and paste it into the Rules editor in the console, replacing what was there.
5. Click **Publish**.

These rules let only your account read or write. Anyone else, signed in or not, is refused.

## 7. Add the web app config to firebase-config.js

1. In the Firebase console, click the **gear icon** next to "Project Overview" and choose **Project settings**.
2. On the **General** tab, scroll to **Your apps** and click the **web icon** (it looks like `</>`).
3. Give it a nickname, for example `invoices web`. Leave "Firebase Hosting" unticked. Click **Register app**.
4. You will see a block of code with `const firebaseConfig = { ... }`. You only need the values inside it.
5. Open **firebase-config.js** from this folder and replace each `PASTE_...` text with the matching value from the console:

   ```js
   export const firebaseConfig = {
     apiKey: "AIza...your key...",
     authDomain: "your-project.firebaseapp.com",
     projectId: "your-project",
     storageBucket: "your-project.firebasestorage.app",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abc123...",
   };
   ```

6. Save the file.

These values are not secrets. They only name your project; the rules from step 6 protect your data. It is normal and safe for them to be on GitHub.

If you lose this screen later: **Project settings > General > Your apps > SDK setup and configuration > Config**.

## 8. Run it on your computer

The app uses JavaScript modules, so open it through a small local web server rather than double clicking `index.html`.

Pick **one** of these, run it in a terminal inside this folder, then open the address it prints:

- With Node.js installed: `npx serve .` then open **http://localhost:3000**
- With Python installed: `python -m http.server 8000` then open **http://localhost:8000**

Sign in with the email and password from step 3. `localhost` is allowed to sign in by default.

**Before Firebase is set up** you will see a "Firebase not configured yet" screen. That is expected. On your own computer it also offers **Preview a sample invoice** (address `#/preview-sample`): it shows the printed layout with made up data and never touches Firebase. This preview only works on `localhost`; it is hidden on the live site.

## 9. Put it on GitHub Pages

1. Create a new repository on GitHub, for example `proforma-invoices`. It can be public or private (private Pages needs a paid GitHub plan).
2. Upload or push the contents of this folder to it (the `index.html` file must be at the top level of the repository).
3. On GitHub, open the repository's **Settings > Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**, choose your main branch and the **/ (root)** folder, and click **Save**.
5. After a minute or two the page shows your address, something like `https://yourname.github.io/proforma-invoices/`.

All paths in the app are relative, so it works under that `/proforma-invoices/` sub folder.

## 10. Allow the GitHub Pages address to sign in

Firebase only allows sign in from addresses you approve.

1. In the Firebase console, open **Authentication > Settings > Authorized domains**.
2. Click **Add domain**.
3. Enter only the host part of your Pages address, for example `yourname.github.io` (no `https://`, no `/proforma-invoices/`).
4. Click **Add**.

Now open your GitHub Pages address and sign in.

## 11. First use

1. Open **Settings** first. Fill in your company details (fax is optional), bank details, currency (code and symbol, for example `USD` and `$`, or `LKR` and `Rs`), default tax rate, how many days a quote stays valid, default payment terms and a footer note. Upload your logo (it is shrunk to 300px wide automatically). Click **Save settings**.
2. Go to **Invoices > New invoice**. Fill in the customer and vehicle. The first line item writes itself from the vehicle (for example "Toyota Aqua 2018 G, Chassis NHP10-1234567"); type its price. Add lines for registration, insurance or accessories.
3. **Save as draft** keeps working on it. **Save and view** opens the printable invoice.
4. On the invoice, click **Print / Save as PDF**. In the print window choose **A4**, and pick **Save as PDF** as the printer to get a file. Keep "Background graphics" on so the coloured bars print.

Invoice numbers look like `PF-2026-0001` and are issued in order when an invoice is first saved. They start again at `0001` each new year.

---

## Troubleshooting

| What you see | What to do |
| --- | --- |
| "Firebase not configured yet" | A value in `firebase-config.js` still starts with `PASTE_`. Redo step 7. |
| "This web address is not allowed to sign in yet" | Add the domain in step 10. |
| "That email and password do not match" | Check the account in **Authentication > Users**. Use **Forgot password?** on the sign in screen to reset it. |
| "Firebase refused access" when loading invoices | The UID in the published rules does not match your account, or the rules were not published. Redo step 6. |
| "Firestore database not found" | Create the database (step 5). |
| Colours missing in the PDF | In the print window, turn on **Background graphics** (Chrome: More settings). |
| Changes on GitHub Pages do not show | Wait a minute, then hard refresh (Ctrl+F5). |

## Files

```
index.html            App shell
firebase-config.js    Your Firebase web config (step 7)
firestore.rules       Security rules to paste in the console (step 6)
css/app.css           App screens
css/invoice.css       The A4 invoice, on screen and in print
js/app.js             Start up: setup screen, sign in, routes
js/firebase.js        Loads the Firebase SDK from gstatic, only once configured
js/auth.js            Sign in, sign out, password reset
js/router.js          Hash routes (#/invoices, #/settings ...)
js/invoices.js        Invoices data and the yearly invoice number counter
js/settings.js        Business settings data and logo resizing
js/list.js            Invoices list: search, filter, actions
js/form.js            New and edit invoice form
js/view.js            Invoice view and the printable document
js/settings-page.js   Settings screen
js/ui.js              Shared page helpers, toasts, status stamps, icons
js/utils.js           Money, totals, dates
js/sample.js          Made up data for the local #/preview-sample page
assets/               Font files (Archivo) and the tab icon
PRODUCT.md, DESIGN.md Notes on the product and its visual design
```

## Data stored in Firestore

- `settings/business`: company details, bank details, currency, defaults, footer note, logo (as a small image string).
- `counters/invoices`: `{ year, seq }`, the last number issued. Updated in a transaction so two saves never get the same number.
- `invoices/{id}`: number, dates, status, customer, vehicle, line items, discount, tax rate, subtotal, tax, total, terms, comments, created and updated times.

Money is calculated in whole minor units (cents, or whole yen for JPY) and rounded to the currency's own decimal places, taken from the currency code in Settings: JPY shows no decimals, USD, LKR and SGD show 2. Each line is quantity times unit price, the discount comes off the subtotal (never below zero), and tax is charged on the amount after discount.
