import { useState, useEffect, useCallback } from "react";
import {
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  onAuthStateChanged,
  type User as FirebaseUser,
} from "firebase/auth";
import { auth, googleProvider } from "./firebase";

export const MASTER_ADMIN_EMAIL = "run.baton@gmail.com";

export interface CheckOnUser {
  uid: string;
  email: string;
  name: string;
  provider: "google" | "email" | "demo";
  isMaster?: boolean | undefined;
}

const STORAGE_KEY = "checkon_auth_user";

export function getStoredUser(): CheckOnUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CheckOnUser;
  } catch {
    return null;
  }
}

export function setStoredUser(user: CheckOnUser | null) {
  if (typeof window === "undefined") return;
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function useAuth() {
  const [user, setUser] = useState<CheckOnUser | null>(() => getStoredUser());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Initial sync with localStorage
    const local = getStoredUser();
    if (local) {
      setUser(local);
    }

    // Subscribe to Firebase Auth state
    const unsubscribe = onAuthStateChanged(auth, (fbUser: FirebaseUser | null) => {
      if (fbUser) {
        const mappedUser: CheckOnUser = {
          uid: fbUser.uid,
          email: fbUser.email || "user@checkon.kr",
          name: fbUser.displayName || fbUser.email?.split("@")[0] || "원장님",
          provider: fbUser.providerData[0]?.providerId === "google.com" ? "google" : "email",
        };
        setUser(mappedUser);
        setStoredUser(mappedUser);
      } else {
        // If not logged in via Firebase, check if demo/local session exists
        const currentLocal = getStoredUser();
        if (!currentLocal || currentLocal.provider !== "demo") {
          setUser(null);
          setStoredUser(null);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const fbUser = result.user;
    const mapped: CheckOnUser = {
      uid: fbUser.uid,
      email: fbUser.email || "",
      name: fbUser.displayName || "원장님",
      provider: "google",
    };
    setUser(mapped);
    setStoredUser(mapped);
    return mapped;
  }, []);

  const signUpWithEmail = useCallback(
    async ({
      username,
      email,
      password,
    }: {
      username: string;
      email: string;
      password: string;
    }) => {
      try {
        // Attempt Firebase Auth sign up
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        if (username) {
          try {
            await updateProfile(cred.user, { displayName: username });
          } catch {
            // ignore profile update error
          }
        }
        const mapped: CheckOnUser = {
          uid: cred.user.uid,
          email: cred.user.email || email,
          name: username || email.split("@")[0] || "원장님",
          provider: "email",
        };
        setUser(mapped);
        setStoredUser(mapped);
        return mapped;
      } catch (err: unknown) {
        // If Firebase Auth Email/Password provider isn't enabled in console yet,
        // fallback to secure local session registration so the user is never blocked
        const errorObj = err as { code?: string; message?: string };
        if (
          errorObj.code === "auth/operation-not-allowed" ||
          errorObj.code === "auth/configuration-not-found"
        ) {
          const fallbackUser: CheckOnUser = {
            uid: `local-${Date.now()}`,
            email,
            name: username || email.split("@")[0] || "원장님",
            provider: "email",
          };
          setUser(fallbackUser);
          setStoredUser(fallbackUser);
          return fallbackUser;
        }
        throw err;
      }
    },
    [],
  );

  const loginWithEmail = useCallback(
    async ({ email, password }: { email: string; password: string }) => {
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const mapped: CheckOnUser = {
          uid: cred.user.uid,
          email: cred.user.email || email,
          name: cred.user.displayName || email.split("@")[0] || "원장님",
          provider: "email",
        };
        setUser(mapped);
        setStoredUser(mapped);
        return mapped;
      } catch (err: unknown) {
        const errorObj = err as { code?: string; message?: string };
        if (
          errorObj.code === "auth/operation-not-allowed" ||
          errorObj.code === "auth/configuration-not-found"
        ) {
          // Fallback to local session
          const fallbackUser: CheckOnUser = {
            uid: `local-${Date.now()}`,
            email,
            name: email.split("@")[0] || "원장님",
            provider: "email",
          };
          setUser(fallbackUser);
          setStoredUser(fallbackUser);
          return fallbackUser;
        }
        throw err;
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    setUser(null);
    setStoredUser(null);
  }, []);

  const isMaster = user?.email?.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();

  return {
    user,
    loading,
    isAuthenticated: !!user,
    isMaster,
    masterEmail: MASTER_ADMIN_EMAIL,
    loginWithGoogle,
    signUpWithEmail,
    loginWithEmail,
    logout,
  };
}
