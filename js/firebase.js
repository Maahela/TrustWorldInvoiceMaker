// Firebase setup. The SDK is loaded from the official gstatic CDN only when the config is filled in,
// so the "not configured" screen and the sample preview work without any network calls to Firebase.

import { firebaseConfig } from "../firebase-config.js";

export const SDK_VERSION = "13.5.0";
const CDN = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;

/** True when every config value has been replaced with a real one. */
export function isConfigured() {
  const required = ["apiKey", "authDomain", "projectId", "appId"];
  return required.every((k) => {
    const v = firebaseConfig?.[k];
    return typeof v === "string" && v.trim() !== "" && !v.includes("PASTE_");
  });
}

let ready = null;

/**
 * Load the SDK and initialise the app once. Resolves to { app, auth, db, fs, au }
 * where fs and au are the Firestore and Auth module namespaces.
 */
export function getFirebase() {
  if (!ready) {
    ready = (async () => {
      const [appMod, au, fs] = await Promise.all([
        import(`${CDN}/firebase-app.js`),
        import(`${CDN}/firebase-auth.js`),
        import(`${CDN}/firebase-firestore.js`),
      ]);
      const app = appMod.initializeApp(firebaseConfig);
      const auth = au.getAuth(app);
      await au.setPersistence(auth, au.browserLocalPersistence);
      const db = fs.getFirestore(app);
      return { app, auth, db, fs, au };
    })();
  }
  return ready;
}
