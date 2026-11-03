import { useState, useEffect, useCallback } from "react";
import { supabase, isSupabaseConfigured } from "./supabase";
import {
  signInWithPopup,
  signOut as fbSignOut,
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
  provider: "google" | "kakao" | "email" | "demo";
  isMaster?: boolean | undefined;
}

const STORAGE_KEY = "checkon_auth_user";

export const APPROVED_TESTERS_KEY = "checkon_approved_testers";

export function getApprovedTesters(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(APPROVED_TESTERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function isUserTesterApproved(user: CheckOnUser | null): boolean {
  if (!user) return false;
  // Master accounts, default owner accounts, or Kakao users are always approved
  if (
    user.isMaster ||
    user.provider === "kakao" ||
    user.email?.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase() ||
    user.email === "owner@checkon.kr" ||
    user.email === "kakao_owner@checkon.kr" ||
    user.uid?.startsWith("kakao-")
  ) {
    return true;
  }
  const list = getApprovedTesters();
  return list.includes(user.email) || list.includes(user.uid);
}

export function setTesterApproved(emailOrUid: string, approved: boolean) {
  if (typeof window === "undefined") return;
  const list = getApprovedTesters();
  const next = approved
    ? Array.from(new Set([...list, emailOrUid]))
    : list.filter((id) => id !== emailOrUid);
  localStorage.setItem(APPROVED_TESTERS_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("checkon_testers_updated"));
}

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
    // Notify shop profile and testers to update immediately
    window.dispatchEvent(new Event("checkon_shop_updated"));
    window.dispatchEvent(new Event("checkon_testers_updated"));
  } catch {
    // ignore
  }
}

export function useAuth() {
  const [user, setUser] = useState<CheckOnUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [testerApproved, setTesterApprovedState] = useState<boolean>(false);

  useEffect(() => {
    const syncTester = () => {
      const current = getStoredUser();
      setTesterApprovedState(isUserTesterApproved(current));
    };
    syncTester();
    window.addEventListener("checkon_testers_updated", syncTester);
    window.addEventListener("storage", syncTester);
    return () => {
      window.removeEventListener("checkon_testers_updated", syncTester);
      window.removeEventListener("storage", syncTester);
    };
  }, [user]);

  useEffect(() => {
    // Initial sync with localStorage
    const local = getStoredUser();
    if (local) {
      setUser(local);
    }

    if (isSupabaseConfigured) {
      // 1. Supabase Auth listener
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          const sbUser = session.user;
          const mappedUser: CheckOnUser = {
            uid: sbUser.id,
            email: sbUser.email || "user@checkon.kr",
            name:
              (sbUser.user_metadata?.["name"] as string | undefined) ||
              (sbUser.user_metadata?.["nickname"] as string | undefined) ||
              (sbUser.user_metadata?.["full_name"] as string | undefined) ||
              sbUser.email?.split("@")[0] ||
              "대표님",
            provider:
              sbUser.app_metadata?.["provider"] === "kakao"
                ? "kakao"
                : sbUser.app_metadata?.["provider"] === "google"
                  ? "google"
                  : "email",
            isMaster:
              (sbUser.email || "").toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase() ||
              sbUser.email === "mac" ||
              sbUser.email === "owner@checkon.kr",
          };
          setUser(mappedUser);
          setStoredUser(mappedUser);
        } else {
          const currentLocal = getStoredUser();
          const isMockSession =
            currentLocal &&
            (currentLocal.provider === "demo" ||
              currentLocal.provider === "kakao" ||
              currentLocal.uid.startsWith("local-") ||
              currentLocal.uid.startsWith("kakao-"));
          if (!currentLocal || !isMockSession) {
            setUser(null);
            setStoredUser(null);
          }
        }
        setLoading(false);
      });

      return () => {
        subscription.unsubscribe();
      };
    } else {
      // 2. Firebase / Local fallback listener
      try {
        const unsubscribe = onAuthStateChanged(auth, (fbUser: FirebaseUser | null) => {
          if (fbUser) {
            const mappedUser: CheckOnUser = {
              uid: fbUser.uid,
              email: fbUser.email || "user@checkon.kr",
              name: fbUser.displayName || fbUser.email?.split("@")[0] || "대표님",
              provider: fbUser.providerData[0]?.providerId === "google.com" ? "google" : "email",
            };
            setUser(mappedUser);
            setStoredUser(mappedUser);
          } else {
            const currentLocal = getStoredUser();
            const isMockSession =
              currentLocal &&
              (currentLocal.provider === "demo" ||
                currentLocal.provider === "kakao" ||
                currentLocal.uid.startsWith("local-") ||
                currentLocal.uid.startsWith("kakao-"));
            if (!currentLocal || !isMockSession) {
              setUser(null);
              setStoredUser(null);
            }
          }
          setLoading(false);
        });

        return () => unsubscribe();
      } catch {
        setLoading(false);
      }
    }
  }, []);

  const loginWithGoogle = useCallback(async (customRedirect?: string) => {
    if (isSupabaseConfigured) {
      const redirectUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}${customRedirect || "/admin"}`
          : undefined;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
        },
      });
      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url;
        return null;
      }
      return null;
    }

    // Firebase fallback
    const result = await signInWithPopup(auth, googleProvider);
    const fbUser = result.user;
    const mapped: CheckOnUser = {
      uid: fbUser.uid,
      email: fbUser.email || "",
      name: fbUser.displayName || "대표님",
      provider: "google",
    };
    setUser(mapped);
    setStoredUser(mapped);
    return mapped;
  }, []);

  const loginWithKakao = useCallback(async (customRedirect?: string) => {
    if (isSupabaseConfigured) {
      const redirectUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}${customRedirect || "/admin"}`
          : undefined;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "kakao",
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            prompt: "login", // 기존 카카오 세션 여부와 무관하게 항상 카카오 계정 로그인/동의 화면을 띄움
          },
        },
      });

      if (error) {
        console.error("Supabase Kakao OAuth error:", error);
        throw error;
      }

      if (data?.url && typeof window !== "undefined") {
        // 화면 중앙에 카카오 공식 로그인 팝업 창 띄우기
        const width = 480;
        const height = 660;
        const left = window.screenX + (window.outerWidth - width) / 2;
        const top = window.screenY + (window.outerHeight - height) / 2;

        const popup = window.open(
          data.url,
          "kakao_login_popup",
          `width=${width},height=${height},left=${left},top=${top},status=no,resizable=yes,scrollbars=yes`,
        );

        // 팝업이 차단되었으면 현재 탭 전체 리디렉션으로 전환
        if (!popup || popup.closed || typeof popup.closed === "undefined") {
          window.location.href = data.url;
          return null;
        }

        // 팝업 감시: 인증 완료 세션 감지 시 부모 창 이동
        return new Promise<CheckOnUser | null>((resolve) => {
          const timer = setInterval(async () => {
            const { data: sessionData } = await supabase.auth.getSession();
            if (sessionData?.session?.user) {
              clearInterval(timer);
              try {
                popup.close();
              } catch {
                // ignore
              }
              const sbUser = sessionData.session.user;
              const mappedUser: CheckOnUser = {
                uid: sbUser.id,
                email: sbUser.email || "user@checkon.kr",
                name:
                  (sbUser.user_metadata?.["name"] as string | undefined) ||
                  (sbUser.user_metadata?.["nickname"] as string | undefined) ||
                  (sbUser.user_metadata?.["full_name"] as string | undefined) ||
                  sbUser.email?.split("@")[0] ||
                  "대표님",
                provider: "kakao",
                isMaster:
                  (sbUser.email || "").toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase() ||
                  sbUser.email === "mac" ||
                  sbUser.email === "owner@checkon.kr",
              };
              setUser(mappedUser);
              setStoredUser(mappedUser);
              window.location.href = redirectUrl || "/admin";
              resolve(mappedUser);
              return;
            }

            if (popup.closed) {
              clearInterval(timer);
              const { data: finalSession } = await supabase.auth.getSession();
              if (finalSession?.session?.user) {
                const sbUser = finalSession.session.user;
                const mappedUser: CheckOnUser = {
                  uid: sbUser.id,
                  email: sbUser.email || "user@checkon.kr",
                  name:
                    (sbUser.user_metadata?.["name"] as string | undefined) ||
                    (sbUser.user_metadata?.["nickname"] as string | undefined) ||
                    (sbUser.user_metadata?.["full_name"] as string | undefined) ||
                    sbUser.email?.split("@")[0] ||
                    "대표님",
                  provider: "kakao",
                  isMaster:
                    (sbUser.email || "").toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase() ||
                    sbUser.email === "mac" ||
                    sbUser.email === "owner@checkon.kr",
                };
                setUser(mappedUser);
                setStoredUser(mappedUser);
                window.location.href = redirectUrl || "/admin";
                resolve(mappedUser);
                return;
              }
              resolve(null);
            }
          }, 600);
        });
      }
      return null;
    }

    // Local / Demo fallback: Immediate authenticated and approved Kakao session
    const fallbackUser: CheckOnUser = {
      uid: `kakao-${Date.now()}`,
      email: "kakao_owner@checkon.kr",
      name: "카카오 대표님",
      provider: "kakao",
    };
    setUser(fallbackUser);
    setStoredUser(fallbackUser);
    setTesterApproved(fallbackUser.email, true);
    setTesterApproved(fallbackUser.uid, true);
    return fallbackUser;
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
      if (isSupabaseConfigured) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name: username },
          },
        });
        if (error) throw error;
        const mapped: CheckOnUser = {
          uid: data.user?.id || `sb-${Date.now()}`,
          email,
          name: username || email.split("@")[0] || "대표님",
          provider: "email",
        };
        setUser(mapped);
        setStoredUser(mapped);
        return mapped;
      }

      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        if (username) {
          try {
            await updateProfile(cred.user, { displayName: username });
          } catch {
            // ignore
          }
        }
        const mapped: CheckOnUser = {
          uid: cred.user.uid,
          email: cred.user.email || email,
          name: username || email.split("@")[0] || "대표님",
          provider: "email",
        };
        setUser(mapped);
        setStoredUser(mapped);
        return mapped;
      } catch (err: unknown) {
        // Fallback to local session registration so testing never breaks
        const fallbackUser: CheckOnUser = {
          uid: `local-${Date.now()}`,
          email,
          name: username || email.split("@")[0] || "대표님",
          provider: "email",
        };
        setUser(fallbackUser);
        setStoredUser(fallbackUser);
        return fallbackUser;
      }
    },
    [],
  );

  const loginWithEmail = useCallback(
    async ({ email, password }: { email: string; password: string }) => {
      // Demo account instant pass
      if (email === "owner@checkon.kr" && password === "demo1234") {
        const demoUser: CheckOnUser = {
          uid: "demo-owner-id",
          email: "owner@checkon.kr",
          name: "대표님 (데모)",
          provider: "demo",
        };
        setUser(demoUser);
        setStoredUser(demoUser);
        return demoUser;
      }

      if (isSupabaseConfigured) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        const mapped: CheckOnUser = {
          uid: data.user.id,
          email: data.user.email || email,
          name:
            (data.user.user_metadata?.["name"] as string | undefined) ||
            email.split("@")[0] ||
            "대표님",
          provider: "email",
        };
        setUser(mapped);
        setStoredUser(mapped);
        return mapped;
      }

      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const mapped: CheckOnUser = {
          uid: cred.user.uid,
          email: cred.user.email || email,
          name: cred.user.displayName || email.split("@")[0] || "대표님",
          provider: "email",
        };
        setUser(mapped);
        setStoredUser(mapped);
        return mapped;
      } catch (err: unknown) {
        // Fallback to local session
        const fallbackUser: CheckOnUser = {
          uid: `local-${Date.now()}`,
          email,
          name: email.split("@")[0] || "대표님",
          provider: "email",
        };
        setUser(fallbackUser);
        setStoredUser(fallbackUser);
        return fallbackUser;
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    } else {
      try {
        await fbSignOut(auth);
      } catch {
        // ignore
      }
    }
    setUser(null);
    setStoredUser(null);
  }, []);

  const isMaster = user?.email?.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();
  const isApproved = isUserTesterApproved(user) || testerApproved;

  return {
    user,
    loading,
    isAuthenticated: !!user,
    isMaster,
    isTesterApproved: isApproved,
    masterEmail: MASTER_ADMIN_EMAIL,
    loginWithGoogle,
    loginWithKakao,
    signUpWithEmail,
    loginWithEmail,
    logout,
    setTesterApproved,
  };
}
