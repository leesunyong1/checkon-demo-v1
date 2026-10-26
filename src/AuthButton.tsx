"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-store";

export function AuthButton({
  className = "",
  redirectTo,
  onSuccess,
}: {
  className?: string;
  redirectTo?: string;
  onSuccess?: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const router = useRouter();
  const { loginWithGoogle } = useAuth();

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      const user = await loginWithGoogle();

      if (user) {
        if (onSuccess) {
          onSuccess();
        } else {
          router.push(redirectTo || "/admin");
        }
      }
    } catch (err: unknown) {
      console.error("Google login error:", err);
      const errorObj = err as { code?: string; message?: string };
      if (errorObj.code === "auth/popup-closed-by-user") {
        return;
      }
      if (errorObj.code === "auth/unauthorized-domain") {
        setErrorMsg("인증 설정(승인된 도메인)에 현재 도메인이 등록되어 있지 않습니다.");
      } else {
        setErrorMsg("로그인 중 문제가 발생했습니다. 다시 시도해주세요.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        className={`flex h-12 w-full items-center justify-center gap-3 rounded-full border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 px-4 text-sm font-semibold text-[#111111] dark:text-white transition-all duration-200 ease-out hover:bg-zinc-50 dark:hover:bg-zinc-700/80 hover:border-zinc-300 dark:hover:border-zinc-600 shadow-2xs hover:shadow-xs active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${className}`}
      >
        {loading ? (
          <div className="flex items-center gap-2 text-xs text-[#6B7280] dark:text-zinc-400">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#10B981] border-t-transparent" />
            <span>Google 로그인 중...</span>
          </div>
        ) : (
          <>
            {/* Google SVG Icon */}
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Google 계정으로 로그인</span>
          </>
        )}
      </button>

      {errorMsg && <p className="mt-2 text-center text-xs text-red-500 break-keep">{errorMsg}</p>}
    </div>
  );
}

export function KakaoAuthButton({
  className = "",
  redirectTo,
  onSuccess,
  mode = "login",
}: {
  className?: string;
  redirectTo?: string;
  onSuccess?: () => void;
  mode?: "login" | "signup";
}) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const router = useRouter();
  const { loginWithKakao } = useAuth();

  const handleKakaoLogin = async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      const user = await loginWithKakao();

      if (user) {
        toast.success("카카오 계정으로 간편 로그인되었습니다.");
        if (onSuccess) {
          onSuccess();
        } else {
          router.push(redirectTo || "/admin");
        }
        setLoading(false);
      }
      // user가 null이면 카카오 공식 로그인 페이지로 브라우저 이동 중이므로 로딩 스피너 유지
    } catch (err: unknown) {
      console.error("Kakao login error:", err);
      setErrorMsg("카카오 로그인 중 문제가 발생했습니다. 다시 시도해주세요.");
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={handleKakaoLogin}
        disabled={loading}
        className={`flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[#FEE500] hover:bg-[#FADA0A] text-[#191919] px-4 text-sm font-semibold transition-all duration-200 ease-out shadow-2xs hover:shadow-xs active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${className}`}
      >
        {loading ? (
          <div className="flex items-center gap-2 text-xs text-[#191919]/70">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#191919] border-t-transparent" />
            <span>카카오 로그인 중...</span>
          </div>
        ) : (
          <>
            {/* Kakao Official Speech Bubble Icon */}
            <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" fill="#000000">
              <path d="M12 3c-5.52 0-10 3.48-10 7.78 0 2.76 1.83 5.17 4.59 6.55-.2.74-.73 2.68-.84 3.11-.13.52.19.51.4.37.28-.19 3.86-2.62 4.49-3.06.45.06.9.1 1.36.1 5.52 0 10-3.48 10-7.78S17.52 3 12 3z" />
            </svg>
            <span>카카오 계정으로 {mode === "signup" ? "간편 가입" : "시작하기"}</span>
          </>
        )}
      </button>

      {errorMsg && <p className="mt-2 text-center text-xs text-red-500 break-keep">{errorMsg}</p>}
    </div>
  );
}

export default AuthButton;
