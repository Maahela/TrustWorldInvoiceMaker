// Entry point: decides between the not configured screen, login and the signed in app.

import { isConfigured } from "./firebase.js";
import { route, setGuard, setNotFound, startRouter, navigate } from "./router.js";
import { mount, showHeader, icon, toast } from "./ui.js";
import { esc } from "./utils.js";

const DEV_HOSTS = ["localhost", "127.0.0.1", "[::1]", ""];
const isDev = DEV_HOSTS.includes(location.hostname);

/** Dev only: renders a sample invoice from hardcoded data. Never touches Firebase. */
async function showSample() {
  if (!isDev) {
    mount(`<div class="notice"><p class="notice__title">Not available here</p><p>The sample preview only runs on a local computer.</p></div>`, { title: "Not available" });
    return;
  }
  const [{ viewPageHTML, wirePrint, fitSheet }, { sampleInvoice, sampleSettings }] = await Promise.all([
    import("./view.js"),
    import("./sample.js"),
  ]);
  showHeader(false);
  mount(viewPageHTML(sampleInvoice(), sampleSettings(), { sample: true }), { title: "Sample invoice" });
  wirePrint();
  fitSheet();
}

function showNotConfigured() {
  showHeader(false);
  mount(`
<section class="setup">
  <div class="setup__card">
    <h1 class="setup__title">Firebase not configured yet</h1>
    <p>The app is installed, but it does not know which Firebase project to use. This takes about fifteen minutes, once.</p>
    <ol class="setup__steps">
      <li><span>Create a Firebase project and turn on <strong>Email/Password</strong> sign in.</span></li>
      <li><span>Create your seller account and copy its <strong>User UID</strong>.</span></li>
      <li><span>Create the Firestore database and paste <code>firestore.rules</code> with your UID.</span></li>
      <li><span>Copy the web app config into <code>firebase-config.js</code> and reload this page.</span></li>
    </ol>
    <p>Every step, with where to click, is in <code>README.md</code> in this folder.</p>
    ${isDev ? `<p class="setup__dev"><a class="btn btn--secondary" href="#/preview-sample">${icon("open")}Preview a sample invoice</a></p>` : ""}
  </div>
</section>`, { title: "Setup needed" });
}

function showLogin(signIn, sendReset, authErrorMessage) {
  showHeader(false);
  const el = mount(`
<section class="login">
  <form class="login__card" id="login-form" novalidate>
    <h1 class="login__title">Pro forma invoices</h1>
    <p class="login__sub">Sign in to continue.</p>
    <div class="login__fields">
      <div class="cell">
        <label class="cell__label" for="login-email">Email</label>
        <input class="cell__input" id="login-email" type="email" autocomplete="username" required>
      </div>
      <div class="cell">
        <label class="cell__label" for="login-pass">Password</label>
        <input class="cell__input" id="login-pass" type="password" autocomplete="current-password" required>
      </div>
    </div>
    <p class="login__error" id="login-error" role="alert" hidden></p>
    <button type="submit" class="btn btn--primary btn--block btn--large">Sign in</button>
    <button type="button" class="linkbtn login__forgot" id="forgot">Forgot password?</button>
  </form>
</section>`, { title: "Sign in" });
  const form = el.querySelector("#login-form");
  const errEl = el.querySelector("#login-error");
  const email = el.querySelector("#login-email");
  const pass = el.querySelector("#login-pass");
  email.focus();
  const showErr = (msg) => {
    errEl.textContent = msg;
    errEl.hidden = !msg;
  };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    showErr("");
    if (!email.value.trim() || !pass.value) {
      showErr("Enter your email and password.");
      (email.value.trim() ? pass : email).focus();
      return;
    }
    const btn = form.querySelector("button[type='submit']");
    btn.disabled = true;
    btn.classList.add("is-loading");
    try {
      await signIn(email.value, pass.value);
      // onUserChange redirects.
    } catch (err) {
      showErr(authErrorMessage(err));
      btn.disabled = false;
      btn.classList.remove("is-loading");
    }
  });
  el.querySelector("#forgot").addEventListener("click", async () => {
    showErr("");
    if (!email.value.trim()) {
      showErr("Type your email address above, then press Forgot password again.");
      email.focus();
      return;
    }
    try {
      await sendReset(email.value);
      toast("Password reset email sent. Check your inbox.");
    } catch (err) {
      showErr(authErrorMessage(err));
    }
  });
}

async function boot() {
  route("/preview-sample", showSample, { public: true });

  if (!isConfigured()) {
    setNotFound(showNotConfigured);
    startRouter();
    return;
  }

  let auth;
  try {
    auth = await import("./auth.js");
    await auth.initAuth();
  } catch (err) {
    showHeader(false);
    mount(`<div class="notice notice--error" role="alert"><p class="notice__title">Could not load Firebase</p><p>${esc(err?.message || err)}</p><p>Check your internet connection, then reload. If it keeps happening, check the values in firebase-config.js.</p></div>`, { title: "Error" });
    return;
  }

  const [{ showList }, { showForm }, { showInvoiceView }, { showSettings }] = await Promise.all([
    import("./list.js"),
    import("./form.js"),
    import("./view.js"),
    import("./settings-page.js"),
  ]);

  route("/login", () => showLogin(auth.signIn, auth.sendReset, auth.authErrorMessage), { public: true, loginPage: true });
  route("/invoices", showList);
  route("/invoices/new", showForm);
  route("/invoices/:id", showInvoiceView);
  route("/invoices/:id/edit", showForm);
  route("/settings", showSettings);
  setNotFound(() => navigate("#/invoices", { replace: true }));

  // Only same app paths are allowed as a return target after sign in.
  const safeNext = (next) => (next && next.startsWith("/") && !next.startsWith("/login") ? next : "/invoices");

  setGuard(async ({ path, query, opts }) => {
    const user = auth.getUser();
    if (opts.public && !opts.loginPage) return null;
    if (!user && !opts.loginPage) {
      const qs = new URLSearchParams(query).toString();
      const target = path + (qs ? "?" + qs : "");
      return "#/login" + (path && path !== "/" ? `?next=${encodeURIComponent(target)}` : "");
    }
    if (user && opts.loginPage) return "#" + safeNext(query.next);
    showHeader(!!user);
    return null;
  });

  document.getElementById("sign-out").addEventListener("click", () => auth.signOutUser());

  function showUser(user) {
    document.getElementById("app-user").textContent = user?.email || "";
    if (!user) return;
    import("./settings.js")
      .then(({ loadSettings }) => loadSettings())
      .then((s) => { if (s.companyName) document.getElementById("app-brand").textContent = s.companyName; })
      .catch(() => { /* the page itself reports data errors */ });
  }

  // Wait for Firebase to restore any saved session, so the first route decision is made once, by the guard.
  const initialUser = await auth.authReady();
  let knownUid = initialUser?.uid ?? null;
  showUser(initialUser);

  // Later changes (sign in, sign out, session expiry) re-route.
  auth.onUserChange((user) => {
    const uid = user?.uid ?? null;
    if (uid === knownUid) return;
    knownUid = uid;
    showUser(user);
    if (!user) {
      import("./settings.js").then(({ clearSettingsCache }) => clearSettingsCache());
      document.getElementById("app-brand").textContent = "Pro Forma";
      navigate("#/login", { replace: true });
    } else {
      const next = new URLSearchParams(location.hash.split("?")[1] || "").get("next");
      navigate("#" + safeNext(next), { replace: true });
    }
  });

  if (!location.hash || location.hash === "#" || location.hash === "#/") history.replaceState(null, "", "#/invoices");
  startRouter();
}

boot();
