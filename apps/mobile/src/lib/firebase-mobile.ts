import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, initializeAuth, type Auth, type Persistence } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID
};

export function isMobileFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.authDomain);
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

function resolveReactNativePersistence(): Persistence | undefined {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const authModule = require("firebase/auth") as {
      getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
    };
    if (typeof authModule.getReactNativePersistence === "function") {
      return authModule.getReactNativePersistence(AsyncStorage);
    }
  } catch {
    // Fallback to default in-memory auth persistence in non-RN environments
  }
  return undefined;
}

export function getMobileFirebase(): {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
} | null {
  if (!isMobileFirebaseConfigured()) return null;

  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }

  if (!cachedAuth) {
    const persistence = resolveReactNativePersistence();
    if (persistence) {
      try {
        cachedAuth = initializeAuth(cachedApp, { persistence });
      } catch {
        cachedAuth = getAuth(cachedApp);
      }
    } else {
      cachedAuth = getAuth(cachedApp);
    }
  }

  return {
    app: cachedApp,
    auth: cachedAuth,
    db: getFirestore(cachedApp),
    storage: getStorage(cachedApp)
  };
}
