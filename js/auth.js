// Email and password sign in for the single seller account.

import { getFirebase } from "./firebase.js";

let currentUser = null;
let resolved = false;
const waiters = [];
const listeners = [];

/** Start listening to auth changes. Call once at startup. */
export async function initAuth() {
  const { auth, au } = await getFirebase();
  au.onAuthStateChanged(auth, (user) => {
    currentUser = user;
    if (!resolved) {
      resolved = true;
      waiters.splice(0).forEach((fn) => fn(user));
    }
    listeners.forEach((fn) => fn(user));
  });
}

/** Resolves with the user (or null) once Firebase has restored the session. */
export function authReady() {
  if (resolved) return Promise.resolve(currentUser);
  return new Promise((res) => waiters.push(res));
}

export function getUser() {
  return currentUser;
}

export function onUserChange(fn) {
  listeners.push(fn);
}

export async function signIn(email, password) {
  const { auth, au } = await getFirebase();
  return au.signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function signOutUser() {
  const { auth, au } = await getFirebase();
  return au.signOut(auth);
}

export async function sendReset(email) {
  const { auth, au } = await getFirebase();
  return au.sendPasswordResetEmail(auth, email.trim());
}

/** Turn Firebase auth error codes into plain sentences. */
export function authErrorMessage(err) {
  const code = err?.code || "";
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-login-credentials"].includes(code)) {
    return "That email and password do not match. Check both and try again.";
  }
  if (code === "auth/invalid-email") return "That email address does not look right.";
  if (code === "auth/too-many-requests") return "Too many attempts. Wait a few minutes, or reset your password.";
  if (code === "auth/network-request-failed") return "No connection to Firebase. Check your internet and try again.";
  if (code === "auth/unauthorized-domain") return "This web address is not allowed to sign in yet. Add it under Firebase Authentication > Settings > Authorized domains.";
  if (code === "auth/user-disabled") return "This account has been disabled in the Firebase console.";
  if (code === "auth/missing-email") return "Type your email address first.";
  return "Sign in failed. " + (err?.message || "Please try again.");
}
