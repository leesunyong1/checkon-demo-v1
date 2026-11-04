"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AuthButton, KakaoAuthButton } from "@/AuthButton";
import { useAuth } from "@/lib/auth-store";
import { ChevronDown, ChevronUp, ShieldCheck, AlertCircle } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/admin";
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "login";

  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const oauthErr = searchParams.get("oauth_error") || searchParams.get("error_description");
    if (oauthErr) {
      if (oauthErr.includes("exchange external code")) {
        setErrorMessage(
          "구글 로그인 인증 실패: Supabase 대시보드에 등록된 Google OAuth Client Secret(비밀번호)이 일치하지 않거나 만료되었습니다. Supabase 대시보드 설정을 확인해 주세요.",
        );
      } else {
        setErrorMessage(`소셜 로그인 오류: ${decodeURIComponent(oauthErr)}`);
      }
    }
  }, [searchParams]);

  // Login form state
  const [loginEmail, setLoginEmail] = useState("owner@checkon.kr");
  const [loginPassword, setLoginPassword] = useState("demo1234");

  // Signup form state
  const [signupId, setSignupId] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupPasswordConfirm, setSignupPasswordConfirm] = useState("");

  // Agreements state
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [agreeMarketing, setAgreeMarketing] = useState(false);
  const [showTermsDetail, setShowTermsDetail] = useState(false);
  const [showPrivacyDetail, setShowPrivacyDetail] = useState(false);

  const { loginWithEmail, signUpWithEmail } = useAuth();

  const handleAllAgree = (checked: boolean) => {
    setAgreeTerms(checked);
    setAgreePrivacy(checked);
    setAgreeMarketing(checked);
  };

  const isAllAgreed = agreeTerms && agreePrivacy && agreeMarketing;

  // Handle standard email login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSubmitting(true);
    try {
      await loginWithEmail({ email: loginEmail, password: loginPassword });
      router.push(redirectTarget);
    } catch (err: unknown) {
      console.error("Login error:", err);
      const errorObj = err as { code?: string; message?: string };
      if (
        errorObj.code === "auth/invalid-credential" ||
        errorObj.code === "auth/wrong-password" ||
        errorObj.code === "auth/user-not-found"
      ) {
        setErrorMessage("이메일 또는 비밀번호가 올바르지 않습니다.");
      } else {
        setErrorMessage("로그인 처리 중 오류가 발생했습니다. 다시 시도해 주세요.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Handle simple email signup
  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!signupId.trim()) {
      setErrorMessage("아이디 또는 사업자명을 입력해주세요.");
      return;
    }
    if (!signupEmail.trim() || !signupEmail.includes("@")) {
      setErrorMessage("유효한 이메일 주소를 입력해주세요.");
      return;
    }
    if (signupPassword.length < 6) {
      setErrorMessage("비밀번호는 최소 6자 이상이어야 합니다.");
      return;
    }
    if (signupPassword !== signupPasswordConfirm) {
      setErrorMessage("비밀번호와 비밀번호 확인이 일치하지 않습니다.");
      return;
    }
    if (!agreeTerms || !agreePrivacy) {
      setErrorMessage("필수 이용약관 및 개인정보 처리방침에 동의해 주세요.");
      return;
    }

    setSubmitting(true);
    try {
      await signUpWithEmail({
        username: signupId.trim(),
        email: signupEmail.trim(),
        password: signupPassword,
      });
      router.push(redirectTarget);
    } catch (err: unknown) {
      console.error("Signup error:", err);
      const errorObj = err as { code?: string; message?: string };
      if (errorObj.code === "auth/email-already-in-use") {
        setErrorMessage("이미 등록된 이메일 주소입니다. 로그인해 주세요.");
      } else if (errorObj.code === "auth/weak-password") {
        setErrorMessage("비밀번호 보안 수준이 낮습니다. 6자 이상 영문/숫자를 조합해주세요.");
      } else {
        setErrorMessage("회원가입 처리 중 오류가 발생했습니다. 다시 시도해 주세요.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isRedirected = Boolean(searchParams.get("redirect"));
  const redirectVal = searchParams.get("redirect") || "";

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 transition-colors">
      <header className="border-b border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215]">
        <div className="mx-auto flex h-18 max-w-5xl items-center justify-between px-5 sm:px-8">
          <Link href="/">
            <Logo size="md" />
          </Link>
          <div className="flex items-center gap-4">
            <ThemeToggle size="sm" />
            <Link
              href="/"
              className="text-xs sm:text-sm font-medium text-[#6B7280] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white transition-colors"
            >
              고객용 사이트 돌아가기
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8 sm:py-16">
        <div className="w-full max-w-md rounded-3xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-6 sm:p-9 shadow-sm transition-all duration-300">
          {/* Optional notice if redirected from protected routes */}
          {isRedirected && (
            <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/40 p-3.5 text-xs text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand mt-0.5" />
              <div className="leading-relaxed">
                {redirectVal.includes("experience")
                  ? "파트너 예약 프로그램 체험을 위해 로그인이 필요합니다."
                  : redirectVal.includes("register-shop")
                    ? "체크온 매장 등록 온보딩을 위해 사업자 로그인이 필요합니다."
                    : "관리자 페이지는 회원 전용 공간입니다. 로그인 또는 회원가입 후 이용해주세요."}
              </div>
            </div>
          )}

          {/* Top Mode Badge */}
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-600/20">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
            {mode === "login" ? "사업자 로그인" : "체크온 간단 회원가입"}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-white mt-3">
            {mode === "login" ? "원장님, 다시 오셨네요." : "체크온 시작하기"}
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#6B7280] dark:text-zinc-400">
            {mode === "login"
              ? "오늘의 예약과 실시간 조율 현황을 바로 확인하세요."
              : "기본 정보 입력으로 1분 만에 가입하고 예약 관리를 시작하세요."}
          </p>

          {/* Error Message Alert */}
          {errorMessage && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-600 dark:text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* MODE: LOGIN FORM */}
          {mode === "login" ? (
            <form className="mt-6 space-y-4" onSubmit={handleLoginSubmit}>
              <label className="block">
                <span className="text-xs font-semibold text-[#374151] dark:text-zinc-300">
                  이메일 아이디
                </span>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="이메일 입력 (예: owner@checkon.kr)"
                  required
                  className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800/80 px-4 text-sm font-medium text-[#111111] dark:text-zinc-100 outline-none focus:border-[#111111] dark:focus:border-emerald-500 focus:ring-1 focus:ring-[#111111] dark:focus:ring-emerald-500"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#374151] dark:text-zinc-300">
                  비밀번호
                </span>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="비밀번호 입력"
                  required
                  className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800/80 px-4 text-sm font-medium text-[#111111] dark:text-zinc-100 outline-none focus:border-[#111111] dark:focus:border-emerald-500 focus:ring-1 focus:ring-[#111111] dark:focus:ring-emerald-500"
                />
              </label>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-12 w-full rounded-full bg-[#111111] dark:bg-white text-sm font-semibold text-white dark:text-zinc-900 transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] hover:bg-black dark:hover:bg-zinc-200 shadow-sm hover:shadow-md cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? "로그인 중..."
                    : redirectVal.includes("register-shop")
                      ? "로그인하고 매장 등록하기"
                      : "관리자 페이지 로그인"}
                </button>
              </div>
            </form>
          ) : (
            /* MODE: SIGNUP FORM */
            <form className="mt-6 space-y-3.5" onSubmit={handleSignupSubmit}>
              <label className="block">
                <span className="text-xs font-semibold text-[#374151] dark:text-zinc-300">
                  아이디 (사업자명 / 닉네임) <span className="text-brand">*</span>
                </span>
                <input
                  type="text"
                  value={signupId}
                  onChange={(e) => setSignupId(e.target.value)}
                  placeholder="예: 모모네일 신사본점"
                  required
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800/80 px-3.5 text-sm font-medium text-[#111111] dark:text-zinc-100 outline-none focus:border-[#111111] dark:focus:border-emerald-500 focus:ring-1 focus:ring-[#111111] dark:focus:ring-emerald-500"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#374151] dark:text-zinc-300">
                  이메일 주소 <span className="text-brand">*</span>
                </span>
                <input
                  type="email"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  placeholder="예: owner@checkon.kr"
                  required
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800/80 px-3.5 text-sm font-medium text-[#111111] dark:text-zinc-100 outline-none focus:border-[#111111] dark:focus:border-emerald-500 focus:ring-1 focus:ring-[#111111] dark:focus:ring-emerald-500"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-semibold text-[#374151] dark:text-zinc-300">
                    비밀번호 <span className="text-brand">*</span>
                  </span>
                  <input
                    type="password"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="6자 이상"
                    required
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800/80 px-3.5 text-sm font-medium text-[#111111] dark:text-zinc-100 outline-none focus:border-[#111111] dark:focus:border-emerald-500 focus:ring-1 focus:ring-[#111111] dark:focus:ring-emerald-500"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#374151] dark:text-zinc-300">
                    비밀번호 확인 <span className="text-brand">*</span>
                  </span>
                  <input
                    type="password"
                    value={signupPasswordConfirm}
                    onChange={(e) => setSignupPasswordConfirm(e.target.value)}
                    placeholder="비밀번호 재입력"
                    required
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800/80 px-3.5 text-sm font-medium text-[#111111] dark:text-zinc-100 outline-none focus:border-[#111111] dark:focus:border-emerald-500 focus:ring-1 focus:ring-[#111111] dark:focus:ring-emerald-500"
                  />
                </label>
              </div>

              {/* Terms & Privacy Agreement Section */}
              <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-[#F9FAFB] dark:bg-zinc-900/60 p-3.5 text-xs space-y-2 mt-2">
                {/* 전체 동의 */}
                <label className="flex items-center gap-2 font-semibold text-[#111111] dark:text-zinc-100 cursor-pointer border-b border-border/60 pb-2">
                  <input
                    type="checkbox"
                    checked={isAllAgreed}
                    onChange={(e) => handleAllAgree(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand accent-[#10B981]"
                  />
                  <span>약관 전체 동의하기</span>
                </label>

                {/* 필수 1: 이용약관 */}
                <div className="flex items-center justify-between text-body">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-gray-300 text-brand focus:ring-brand accent-[#10B981]"
                    />
                    <span>
                      <strong className="text-brand">[필수]</strong> 체크온 서비스 이용약관 동의
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowTermsDetail(!showTermsDetail)}
                    className="text-[0.6875rem] text-subtle hover:text-foreground flex items-center gap-0.5 cursor-pointer"
                  >
                    <span>내용보기</span>
                    {showTermsDetail ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                </div>
                {showTermsDetail && (
                  <div className="rounded-lg bg-white dark:bg-zinc-800 p-2.5 text-[0.6875rem] text-subtle leading-relaxed border border-border">
                    본 약관은 CheckOn이 제공하는 고객 응대 및 실시간 예약 관리 소프트웨어의 이용과
                    관련하여 회사와 이용자 간의 권리, 의무 및 책임사항을 규정함을 목적으로 합니다.
                  </div>
                )}

                {/* 필수 2: 개인정보 처리방침 */}
                <div className="flex items-center justify-between text-body">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreePrivacy}
                      onChange={(e) => setAgreePrivacy(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-gray-300 text-brand focus:ring-brand accent-[#10B981]"
                    />
                    <span>
                      <strong className="text-brand">[필수]</strong> 개인정보 수집 및 이용 동의
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPrivacyDetail(!showPrivacyDetail)}
                    className="text-[0.6875rem] text-subtle hover:text-foreground flex items-center gap-0.5 cursor-pointer"
                  >
                    <span>내용보기</span>
                    {showPrivacyDetail ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                </div>
                {showPrivacyDetail && (
                  <div className="rounded-lg bg-white dark:bg-zinc-800 p-2.5 text-[0.6875rem] text-subtle leading-relaxed border border-border">
                    수집항목: 이메일, 사업자 아이디, 비밀번호 / 수집목적: 회원 식별, 서비스 제공 및
                    예약 데이터 관리 / 보유기간: 회원 탈퇴 시까지.
                  </div>
                )}

                {/* 선택 3: 마케팅 */}
                <div className="flex items-center justify-between text-body">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreeMarketing}
                      onChange={(e) => setAgreeMarketing(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-gray-300 text-brand focus:ring-brand accent-[#10B981]"
                    />
                    <span className="text-subtle">[선택] 신규 기능 및 혜택 알림 수신 동의</span>
                  </label>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-12 w-full rounded-full bg-brand text-sm font-semibold text-brand-foreground transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] hover:bg-emerald-600 shadow-sm hover:shadow-md cursor-pointer disabled:opacity-60"
                >
                  {submitting ? "가입 처리 중..." : "회원가입 완료하고 시작하기"}
                </button>
              </div>
            </form>
          )}

          {/* Divider */}
          <div className="relative my-5 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5E7EB] dark:border-zinc-800" />
            </div>
            <span className="relative bg-white dark:bg-[#121215] px-3 text-xs text-[#9CA3AF] dark:text-zinc-500 font-medium">
              또는 소셜 계정으로 {mode === "login" ? "간편 로그인" : "간편 가입"}
            </span>
          </div>

          {/* Social Auth Buttons (Kakao & Google) */}
          <div className="space-y-2.5">
            <KakaoAuthButton redirectTo={redirectTarget} mode={mode} />
            <AuthButton redirectTo={redirectTarget} />
          </div>

          {/* Toggle between Login and Signup */}
          <div className="mt-6 border-t border-border/80 pt-4 text-center text-xs text-[#6B7280] dark:text-zinc-400">
            {mode === "login" ? (
              <p>
                체크온이 처음이신가요?
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setErrorMessage("");
                  }}
                  className="ml-1.5 font-bold text-brand hover:underline cursor-pointer"
                >
                  간단 회원가입 →
                </button>
              </p>
            ) : (
              <p>
                이미 체크온 계정이 있으신가요?
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setErrorMessage("");
                  }}
                  className="ml-1.5 font-bold text-brand hover:underline cursor-pointer"
                >
                  로그인하기 →
                </button>
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] dark:bg-[#09090b]">
          <span className="h-8 w-8 animate-spin rounded-full border-3 border-[#10B981] border-t-transparent" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
