// Tiny hash router: #/path/:param?key=value

const routes = [];
let notFound = null;
let beforeEach = null;
let current = null;

export function route(pattern, handler, opts = {}) {
  const keys = [];
  const re = new RegExp(
    "^" + pattern.replace(/\//g, "\\/").replace(/:(\w+)/g, (_, k) => { keys.push(k); return "([^/]+)"; }) + "$"
  );
  routes.push({ pattern, re, keys, handler, opts });
}

export function setNotFound(handler) {
  notFound = handler;
}

/** Guard runs before each route; return a hash string to redirect, or nothing to continue. */
export function setGuard(fn) {
  beforeEach = fn;
}

export function parseHash(hash = location.hash) {
  const raw = hash.replace(/^#/, "") || "/";
  const [path, qs = ""] = raw.split("?");
  const query = Object.fromEntries(new URLSearchParams(qs));
  return { path: path || "/", query };
}

export function navigate(hash, { replace = false } = {}) {
  const target = hash.startsWith("#") ? hash : "#" + hash;
  if (location.hash === target) {
    resolve();
  } else if (replace) {
    history.replaceState(null, "", target);
    resolve();
  } else {
    location.hash = target;
  }
}

let leaveCheck = null;
/** A page can register a function that returns a message when leaving would lose work. */
export function setLeaveCheck(fn) {
  leaveCheck = fn;
}

let lastHash = location.hash;

export async function resolve() {
  if (leaveCheck && location.hash !== lastHash) {
    const msg = leaveCheck();
    if (msg && !window.confirm(msg)) {
      history.replaceState(null, "", lastHash);
      return;
    }
  }
  leaveCheck = null;
  lastHash = location.hash;

  const { path, query } = parseHash();
  let match = null;
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) {
      const params = {};
      r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      match = { r, params };
      break;
    }
  }
  if (beforeEach) {
    const redirect = await beforeEach({ path, query, opts: match?.r.opts || {} });
    if (redirect && redirect !== location.hash) {
      history.replaceState(null, "", redirect);
      lastHash = redirect;
      return resolve();
    }
  }
  if (current?.cleanup) {
    try { current.cleanup(); } catch { /* ignore */ }
  }
  const handler = match ? match.r.handler : notFound;
  current = { path, cleanup: null };
  if (handler) {
    const cleanup = await handler({ params: match?.params || {}, query, path });
    if (typeof cleanup === "function" && current.path === path) current.cleanup = cleanup;
  }
}

export function startRouter() {
  window.addEventListener("hashchange", resolve);
  resolve();
}
