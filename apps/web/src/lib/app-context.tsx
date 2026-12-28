"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  DEMO_USER,
  DemoHealthRepository,
  FirebaseHealthRepository,
  type Family,
  type HealthDataRepository,
  type HealthProfile
} from "@saude-familiar/core";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User
} from "firebase/auth";
import { getFirebaseClient, isFirebaseConfigured } from "./firebase-client";

export interface SessionUser {
  uid: string;
  displayName: string;
  email: string;
  isDemo: boolean;
}

interface AppContextValue {
  user: SessionUser | null;
  loading: boolean;
  initError: string | null;
  isDemo: boolean;
  isOffline: boolean;
  firebaseReady: boolean;
  theme: "light" | "dark";
  toggleTheme: () => void;
  repository: HealthDataRepository;
  families: Family[];
  activeFamily: Family | null;
  defaultFamilyId: string | null;
  setDefaultFamily: (familyId: string) => Promise<void>;
  profiles: HealthProfile[];
  activeProfile: HealthProfile | null;
  selectFamily: (familyId: string) => void;
  selectProfile: (profileId: string) => void;
  refreshData: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  enterDemoMode: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  deleteAccount: (confirmation: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const THEME_KEY = "saude_familiar_v2_theme";
const DEMO_FLAG_KEY = "saude_familiar_v2_demo_active";
const DEFAULT_FAMILY_KEY = "saude_familiar_v2_default_family";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  const [families, setFamilies] = useState<Family[]>([]);
  const [activeFamilyId, setActiveFamilyId] = useState<string | null>(null);
  const [defaultFamilyId, setDefaultFamilyIdState] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<HealthProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const authFlowLockRef = useRef(false);
  const activeFamilyIdRef = useRef<string | null>(null);
  const activeProfileIdRef = useRef<string | null>(null);
  const familySwitchSeqRef = useRef(0);

  activeFamilyIdRef.current = activeFamilyId;
  activeProfileIdRef.current = activeProfileId;

  const demoRepo = useMemo(() => new DemoHealthRepository(), []);
  const firebaseClient = useMemo(() => getFirebaseClient(), []);
  const firebaseReady = isFirebaseConfigured();

  const repository: HealthDataRepository = useMemo(() => {
    if (user && !user.isDemo && firebaseClient) {
      return new FirebaseHealthRepository(firebaseClient.db, firebaseClient.storage);
    }
    return demoRepo;
  }, [user, firebaseClient, demoRepo]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedTheme = window.localStorage.getItem(THEME_KEY);
    const nextTheme = savedTheme === "dark" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");

    const updateOnline = () => setIsOffline(!navigator.onLine);
    updateOnline();
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      if (typeof window !== "undefined") {
        window.localStorage.setItem(THEME_KEY, next);
        document.documentElement.classList.toggle("dark", next === "dark");
      }
      return next;
    });
  }, []);

  const loadFamiliesAndProfiles = useCallback(
    async (session: SessionUser, repo: HealthDataRepository) => {
      setInitError(null);
      try {
        let userFamilies = await repo.listUserFamilies(session.uid);
        if (userFamilies.length === 0) {
          const created = await repo.createFamily({
            name: `Família de ${session.displayName.split(" ")[0]}`,
            createdBy: session.uid,
            displayName: session.displayName,
            email: session.email
          });
          userFamilies = [created];
        }
        setFamilies(userFamilies);
        const remoteDefaultId = await repo.getDefaultFamilyId(session.uid).catch(() => null);
        const localDefaultId =
          typeof window !== "undefined" ? window.localStorage.getItem(DEFAULT_FAMILY_KEY) : null;
        const resolvedDefault =
          (remoteDefaultId && userFamilies.some((f) => f.id === remoteDefaultId)
            ? remoteDefaultId
            : null) ??
          (localDefaultId && userFamilies.some((f) => f.id === localDefaultId)
            ? localDefaultId
            : null);
        setDefaultFamilyIdState(resolvedDefault);

        const currentFamId = activeFamilyIdRef.current;
        const chosenFamilyId =
          (currentFamId && userFamilies.some((f) => f.id === currentFamId)
            ? currentFamId
            : null) ??
          resolvedDefault ??
          userFamilies[0].id;
        activeFamilyIdRef.current = chosenFamilyId;
        setActiveFamilyId(chosenFamilyId);

        const famProfiles = await repo.listProfiles(chosenFamilyId);
        setProfiles(famProfiles);
        const currentProfId = activeProfileIdRef.current;
        const chosenProfileId =
          currentProfId && famProfiles.some((p) => p.id === currentProfId)
            ? currentProfId
            : (famProfiles[0]?.id ?? null);
        activeProfileIdRef.current = chosenProfileId;
        setActiveProfileId(chosenProfileId);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Não foi possível carregar os dados do seu núcleo familiar.";
        setInitError(msg);
        console.error("[SaudeFamiliar] Erro ao carregar núcleo familiar:", err);
      }
    },
    []
  );

  useEffect(() => {
    if (typeof window !== "undefined" && window.localStorage.getItem(DEMO_FLAG_KEY) === "true") {
      const demoSession: SessionUser = { ...DEMO_USER, isDemo: true };
      setUser(demoSession);
      void loadFamiliesAndProfiles(demoSession, demoRepo).finally(() => setLoading(false));
      return;
    }

    if (!firebaseClient) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(firebaseClient.auth, async (fbUser) => {
      try {
        setFirebaseUser(fbUser);
        if (authFlowLockRef.current) {
          return;
        }
        if (fbUser) {
          const session: SessionUser = {
            uid: fbUser.uid,
            displayName: fbUser.displayName?.trim() || fbUser.email?.split("@")[0] || "Usuário",
            email: fbUser.email || "",
            isDemo: false
          };
          setUser(session);
          const repo = new FirebaseHealthRepository(firebaseClient.db, firebaseClient.storage);
          await loadFamiliesAndProfiles(session, repo);
        } else {
          setUser(null);
          setFamilies([]);
          setProfiles([]);
          setInitError(null);
        }
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseClient]);

  const refreshData = useCallback(async () => {
    if (!user) return;
    await loadFamiliesAndProfiles(user, repository);
  }, [user, repository, loadFamiliesAndProfiles]);

  const selectFamily = useCallback(
    (familyId: string) => {
      const seq = ++familySwitchSeqRef.current;
      activeFamilyIdRef.current = familyId;
      activeProfileIdRef.current = null;
      setActiveFamilyId(familyId);
      setProfiles([]);
      setActiveProfileId(null);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(DEFAULT_FAMILY_KEY, familyId);
      }
      void repository.listProfiles(familyId).then((famProfiles) => {
        if (familySwitchSeqRef.current !== seq) return;
        setProfiles(famProfiles);
        const firstId = famProfiles[0]?.id ?? null;
        activeProfileIdRef.current = firstId;
        setActiveProfileId(firstId);
      });
    },
    [repository]
  );

  const setDefaultFamily = useCallback(
    async (familyId: string) => {
      if (!user) return;
      setDefaultFamilyIdState(familyId);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(DEFAULT_FAMILY_KEY, familyId);
      }
      await repository.setDefaultFamilyId(user.uid, familyId);
      selectFamily(familyId);
    },
    [user, repository, selectFamily]
  );

  const selectProfile = useCallback((profileId: string) => {
    activeProfileIdRef.current = profileId;
    setActiveProfileId(profileId);
  }, []);

  const enterDemoMode = useCallback(async () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DEMO_FLAG_KEY, "true");
    }
    const demoSession: SessionUser = { ...DEMO_USER, isDemo: true };
    setUser(demoSession);
    await loadFamiliesAndProfiles(demoSession, demoRepo);
  }, [demoRepo, loadFamiliesAndProfiles]);

  const signInWithGoogle = useCallback(async () => {
    if (!firebaseClient) throw new Error("Firebase não configurado neste ambiente.");
    if (typeof window !== "undefined") window.localStorage.removeItem(DEMO_FLAG_KEY);
    authFlowLockRef.current = true;
    try {
      const cred = await signInWithPopup(firebaseClient.auth, firebaseClient.googleProvider);
      setFirebaseUser(cred.user);
      const session: SessionUser = {
        uid: cred.user.uid,
        displayName: cred.user.displayName?.trim() || cred.user.email?.split("@")[0] || "Usuário",
        email: cred.user.email || "",
        isDemo: false
      };
      setUser(session);
      setLoading(false);
      const repo = new FirebaseHealthRepository(firebaseClient.db, firebaseClient.storage);
      await loadFamiliesAndProfiles(session, repo);
    } finally {
      authFlowLockRef.current = false;
    }
  }, [firebaseClient, loadFamiliesAndProfiles]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!firebaseClient) throw new Error("Firebase não configurado neste ambiente.");
      if (typeof window !== "undefined") window.localStorage.removeItem(DEMO_FLAG_KEY);
      authFlowLockRef.current = true;
      try {
        const cred = await signInWithEmailAndPassword(firebaseClient.auth, email.trim(), password);
        setFirebaseUser(cred.user);
        const session: SessionUser = {
          uid: cred.user.uid,
          displayName: cred.user.displayName?.trim() || cred.user.email?.split("@")[0] || "Usuário",
          email: cred.user.email || email.trim(),
          isDemo: false
        };
        setUser(session);
        setLoading(false);
        const repo = new FirebaseHealthRepository(firebaseClient.db, firebaseClient.storage);
        await loadFamiliesAndProfiles(session, repo);
      } finally {
        authFlowLockRef.current = false;
      }
    },
    [firebaseClient, loadFamiliesAndProfiles]
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      if (!firebaseClient) throw new Error("Firebase não configurado neste ambiente.");
      if (typeof window !== "undefined") window.localStorage.removeItem(DEMO_FLAG_KEY);
      const trimmedName = name.trim() || email.trim().split("@")[0] || "Usuário";
      authFlowLockRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(
          firebaseClient.auth,
          email.trim(),
          password
        );
        await updateProfile(cred.user, { displayName: trimmedName });
        setFirebaseUser(cred.user);
        const session: SessionUser = {
          uid: cred.user.uid,
          displayName: trimmedName,
          email: cred.user.email || email.trim(),
          isDemo: false
        };
        setUser(session);
        setLoading(false);
        const repo = new FirebaseHealthRepository(firebaseClient.db, firebaseClient.storage);
        await loadFamiliesAndProfiles(session, repo);
      } finally {
        authFlowLockRef.current = false;
      }
    },
    [firebaseClient, loadFamiliesAndProfiles]
  );

  const resetPassword = useCallback(
    async (email: string) => {
      if (!firebaseClient) throw new Error("Firebase não configurado neste ambiente.");
      await sendPasswordResetEmail(firebaseClient.auth, email.trim());
    },
    [firebaseClient]
  );

  const deleteAccount = useCallback(
    async (confirmation: string) => {
      if (user?.isDemo) {
        if (typeof window !== "undefined") {
          window.localStorage.removeItem(DEMO_FLAG_KEY);
          window.localStorage.removeItem("saude_familiar_v2_demo_store");
        }
        demoRepo.reset();
        setUser(null);
        setFamilies([]);
        setProfiles([]);
        setActiveFamilyId(null);
        setActiveProfileId(null);
        return;
      }
      if (!firebaseClient || !firebaseUser) {
        throw new Error("Sessão autenticada não encontrada.");
      }
      const token = await firebaseUser.getIdToken();
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ confirmation })
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Não foi possível excluir a conta.");
      }
      await signOut(firebaseClient.auth).catch(() => undefined);
      setUser(null);
      setFirebaseUser(null);
      setFamilies([]);
      setProfiles([]);
      setActiveFamilyId(null);
      setActiveProfileId(null);
    },
    [user, demoRepo, firebaseClient, firebaseUser]
  );

  const logout = useCallback(async () => {
    if (typeof window !== "undefined") window.localStorage.removeItem(DEMO_FLAG_KEY);
    if (firebaseClient && firebaseUser) {
      await signOut(firebaseClient.auth);
    }
    setUser(null);
    setFamilies([]);
    setProfiles([]);
    setActiveFamilyId(null);
    setActiveProfileId(null);
  }, [firebaseClient, firebaseUser]);

  const getIdToken = useCallback(async () => {
    if (!firebaseUser) return null;
    return firebaseUser.getIdToken();
  }, [firebaseUser]);

  const activeFamily = useMemo(
    () => families.find((f) => f.id === activeFamilyId) ?? families[0] ?? null,
    [families, activeFamilyId]
  );

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? null,
    [profiles, activeProfileId]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        loading,
        initError,
        isDemo: Boolean(user?.isDemo),
        isOffline,
        firebaseReady,
        theme,
        toggleTheme,
        repository,
        families,
        activeFamily,
        defaultFamilyId,
        setDefaultFamily,
        profiles,
        activeProfile,
        selectFamily,
        selectProfile,
        refreshData,
        getIdToken,
        enterDemoMode,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        deleteAccount,
        logout
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp deve ser usado dentro de AppProvider.");
  return ctx;
}
