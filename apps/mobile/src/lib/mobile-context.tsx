import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import {
  DEMO_USER,
  DemoHealthRepository,
  FirebaseHealthRepository,
  createDemoSeedState,
  type DemoStoreState,
  type Family,
  type FamilyRole,
  type HealthDataRepository,
  type HealthProfile
} from "@saude-familiar/core";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User
} from "firebase/auth";
import { getMobileFirebase, isMobileFirebaseConfigured } from "./firebase-mobile";
import {
  createInitialSyncState,
  deriveSyncStatus,
  parseOfflineSnapshot,
  serializeOfflineSnapshot,
  type MobileSyncState,
  type OfflineSnapshotCache
} from "./sync-store";
import { getThemeColors, type ThemeColors, type ThemeMode } from "./theme";

export interface MobileSessionUser {
  uid: string;
  displayName: string;
  email: string;
  isDemo: boolean;
}

interface MobileAppContextValue {
  user: MobileSessionUser | null;
  loading: boolean;
  isDemo: boolean;
  firebaseReady: boolean;
  theme: ThemeMode;
  colors: ThemeColors;
  toggleTheme: () => void;
  syncState: MobileSyncState;
  triggerSync: () => Promise<void>;
  repository: HealthDataRepository;
  families: Family[];
  activeFamily: Family | null;
  activeRole: FamilyRole | null;
  canEdit: boolean;
  profiles: HealthProfile[];
  activeProfile: HealthProfile | null;
  selectFamily: (familyId: string) => void;
  selectProfile: (profileId: string) => void;
  refreshData: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  enterDemoMode: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const MobileAppContext = createContext<MobileAppContextValue | null>(null);

const THEME_STORAGE_KEY = "sf_mobile_theme";
const DEMO_ACTIVE_KEY = "sf_mobile_demo_active";
const DEMO_STORE_KEY = "sf_mobile_demo_store_v2";
const OFFLINE_SNAPSHOT_KEY = "sf_mobile_offline_snapshot_v1";

export function MobileAppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [user, setUser] = useState<MobileSessionUser | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [pendingWritesCount, setPendingWritesCount] = useState(0);
  const [lastError, setLastError] = useState<string | null>(null);

  const [families, setFamilies] = useState<Family[]>([]);
  const [activeFamilyId, setActiveFamilyId] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<HealthProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);

  const demoRepo = useMemo(
    () =>
      new DemoHealthRepository(createDemoSeedState(), {
        onStateChange: (nextState) => {
          void AsyncStorage.setItem(DEMO_STORE_KEY, JSON.stringify(nextState));
        }
      }),
    []
  );

  const fb = useMemo(() => getMobileFirebase(), []);
  const firebaseReady = isMobileFirebaseConfigured();

  const repository: HealthDataRepository = useMemo(() => {
    if (user && !user.isDemo && fb) {
      return new FirebaseHealthRepository(fb.db, fb.storage);
    }
    return demoRepo;
  }, [user, fb, demoRepo]);

  useEffect(() => {
    void AsyncStorage.getItem(THEME_STORAGE_KEY).then((saved) => {
      if (saved === "dark" || saved === "light") setTheme(saved);
    });

    const unsubNet = NetInfo.addEventListener((state) => {
      setIsConnected(Boolean(state.isConnected ?? true));
    });
    return () => unsubNet();
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === "light" ? "dark" : "light";
      void AsyncStorage.setItem(THEME_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const loadFamiliesAndProfiles = useCallback(
    async (session: MobileSessionUser, repo: HealthDataRepository) => {
      setIsSyncing(true);
      setLastError(null);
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
        const chosenFamilyId =
          activeFamilyId && userFamilies.some((f) => f.id === activeFamilyId)
            ? activeFamilyId
            : userFamilies[0].id;
        setActiveFamilyId(chosenFamilyId);

        const famProfiles = await repo.listProfiles(chosenFamilyId);
        setProfiles(famProfiles);
        const chosenProfileId =
          activeProfileId && famProfiles.some((p) => p.id === activeProfileId)
            ? activeProfileId
            : (famProfiles[0]?.id ?? null);
        setActiveProfileId(chosenProfileId);
        const nowIso = new Date().toISOString();
        setLastSyncedAt(nowIso);
        setPendingWritesCount(0);

        if (!session.isDemo) {
          const chosenFamily = userFamilies.find((f) => f.id === chosenFamilyId) ?? userFamilies[0];
          const [professionals, labs] = await Promise.all([
            repo.listProfessionals(chosenFamilyId),
            repo.listLabs(chosenFamilyId)
          ]);
          const snapshot: OfflineSnapshotCache = {
            familyId: chosenFamilyId,
            savedAt: nowIso,
            family: chosenFamily,
            profiles: famProfiles,
            professionals,
            labs,
            byProfile: {}
          };
          void AsyncStorage.setItem(OFFLINE_SNAPSHOT_KEY, serializeOfflineSnapshot(snapshot));
        }
      } catch (err) {
        if (!session.isDemo) {
          const cached = parseOfflineSnapshot(await AsyncStorage.getItem(OFFLINE_SNAPSHOT_KEY));
          if (cached) {
            setFamilies([cached.family]);
            setActiveFamilyId(cached.familyId);
            setProfiles(cached.profiles);
            setActiveProfileId((prev) =>
              prev && cached.profiles.some((p) => p.id === prev)
                ? prev
                : (cached.profiles[0]?.id ?? null)
            );
            setLastSyncedAt(cached.savedAt);
          }
        }
        setLastError(err instanceof Error ? err.message : "Falha na sincronização.");
      } finally {
        setIsSyncing(false);
      }
    },
    [activeFamilyId, activeProfileId]
  );

  useEffect(() => {
    let unsubAuth: (() => void) | undefined;

    async function bootstrap() {
      const savedDemoStore = await AsyncStorage.getItem(DEMO_STORE_KEY);
      if (savedDemoStore) {
        try {
          demoRepo.hydrateState(JSON.parse(savedDemoStore) as DemoStoreState);
        } catch {
          // Keep clean seed
        }
      }

      const demoActive = await AsyncStorage.getItem(DEMO_ACTIVE_KEY);
      if (demoActive === "true") {
        const session: MobileSessionUser = { ...DEMO_USER, isDemo: true };
        setUser(session);
        await loadFamiliesAndProfiles(session, demoRepo);
        setLoading(false);
        return;
      }

      if (!fb) {
        setLoading(false);
        return;
      }

      unsubAuth = onAuthStateChanged(fb.auth, async (fbUser) => {
        setFirebaseUser(fbUser);
        if (fbUser) {
          const session: MobileSessionUser = {
            uid: fbUser.uid,
            displayName: fbUser.displayName || fbUser.email?.split("@")[0] || "Usuário",
            email: fbUser.email || "",
            isDemo: false
          };
          setUser(session);
          const repo = new FirebaseHealthRepository(fb.db, fb.storage);
          await loadFamiliesAndProfiles(session, repo);
        } else {
          setUser(null);
          setFamilies([]);
          setProfiles([]);
        }
        setLoading(false);
      });
    }

    void bootstrap();
    return () => {
      if (unsubAuth) unsubAuth();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fb]);

  const refreshData = useCallback(async () => {
    if (!user) return;
    await loadFamiliesAndProfiles(user, repository);
  }, [user, repository, loadFamiliesAndProfiles]);

  const triggerSync = useCallback(async () => {
    await refreshData();
  }, [refreshData]);

  const selectFamily = useCallback(
    (familyId: string) => {
      setActiveFamilyId(familyId);
      void repository.listProfiles(familyId).then((famProfiles) => {
        setProfiles(famProfiles);
        setActiveProfileId(famProfiles[0]?.id ?? null);
      });
    },
    [repository]
  );

  const selectProfile = useCallback((profileId: string) => {
    setActiveProfileId(profileId);
  }, []);

  const enterDemoMode = useCallback(async () => {
    await AsyncStorage.setItem(DEMO_ACTIVE_KEY, "true");
    const session: MobileSessionUser = { ...DEMO_USER, isDemo: true };
    setUser(session);
    await loadFamiliesAndProfiles(session, demoRepo);
  }, [demoRepo, loadFamiliesAndProfiles]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!fb) throw new Error("Firebase não configurado neste ambiente.");
      await AsyncStorage.removeItem(DEMO_ACTIVE_KEY);
      await signInWithEmailAndPassword(fb.auth, email, password);
    },
    [fb]
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      if (!fb) throw new Error("Firebase não configurado neste ambiente.");
      await AsyncStorage.removeItem(DEMO_ACTIVE_KEY);
      const cred = await createUserWithEmailAndPassword(fb.auth, email, password);
      await updateProfile(cred.user, { displayName: name });
    },
    [fb]
  );

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(DEMO_ACTIVE_KEY);
    if (fb && firebaseUser) {
      await signOut(fb.auth);
    }
    setUser(null);
    setFamilies([]);
    setProfiles([]);
    setActiveFamilyId(null);
    setActiveProfileId(null);
  }, [fb, firebaseUser]);

  const getIdToken = useCallback(async () => {
    if (!firebaseUser) return null;
    return firebaseUser.getIdToken();
  }, [firebaseUser]);

  const isDemo = Boolean(user?.isDemo);
  const syncState: MobileSyncState = useMemo(() => {
    const base = createInitialSyncState(isDemo);
    return {
      ...base,
      status: deriveSyncStatus({ isDemo, isConnected, isSyncing, pendingWritesCount }),
      isConnected,
      lastSyncedAt,
      pendingWritesCount,
      lastError
    };
  }, [isDemo, isConnected, isSyncing, lastSyncedAt, pendingWritesCount, lastError]);

  const activeFamily = useMemo(
    () => families.find((f) => f.id === activeFamilyId) ?? families[0] ?? null,
    [families, activeFamilyId]
  );

  const activeRole: FamilyRole | null = useMemo(() => {
    if (!user || !activeFamily) return null;
    return activeFamily.members[user.uid]?.role ?? null;
  }, [user, activeFamily]);

  const canEdit = activeRole === "admin" || activeRole === "editor";

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? null,
    [profiles, activeProfileId]
  );

  const colors = useMemo(() => getThemeColors(theme), [theme]);

  return (
    <MobileAppContext.Provider
      value={{
        user,
        loading,
        isDemo,
        firebaseReady,
        theme,
        colors,
        toggleTheme,
        syncState,
        triggerSync,
        repository,
        families,
        activeFamily,
        activeRole,
        canEdit,
        profiles,
        activeProfile,
        selectFamily,
        selectProfile,
        refreshData,
        getIdToken,
        enterDemoMode,
        signInWithEmail,
        signUpWithEmail,
        logout
      }}
    >
      {children}
    </MobileAppContext.Provider>
  );
}

export function useMobileApp(): MobileAppContextValue {
  const ctx = useContext(MobileAppContext);
  if (!ctx) throw new Error("useMobileApp deve ser usado dentro de MobileAppProvider.");
  return ctx;
}
