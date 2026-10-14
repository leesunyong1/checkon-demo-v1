import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { addBetaApplicant } from "@/lib/beta-applicants";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Clock,
  HeartHandshake,
  ShieldCheck,
  AlertCircle,
  Store,
  MessageCircle,
} from "lucide-react";

export const Route = createFileRoute("/beta")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "1기 베타테스터 원장님 모집 — CheckOn" },
      {
        name: "description",
        content:
          "고객 응대와 예약 조율 시간을 줄이고 본업에 집중할 수 있도록 돕는 AI 서비스 CheckOn. 개발 초기 검증에 함께해주실 원장님을 모십니다.",
      },
      { property: "og:title", content: "1기 베타테스터 원장님 모집 — CheckOn" },
      {
        property: "og:description",
        content:
          "고객 응대와 예약 조율 시간을 줄이고 본업에 집중할 수 있도록 돕는 AI 서비스 CheckOn. 개발 초기 검증에 함께해주실 원장님을 모십니다.",
      },
    ],
  }),
  component: BetaPage,
});

const INDUSTRIES = ["네일", "속눈썹", "피부 / 에스테틱", "헤어", "왁싱", "바디케어 / PT", "기타"];

const BOOKING_METHODS = [
  "카카오톡 채널",
  "네이버 예약",
  "전화 / 문자",
  "인스타그램 DM",
  "수기 장부 / 메모장",
  "기타",
];

const COMMON_PAIN_POINTS = [
  "시술 중 카톡 문의 답변 지연",
  "잦은 일정 변경 및 당일 노쇼 조율",
  "시술 전 주의사항 / 위치 반복 안내",
  "영업시간 외(야간/휴일) 문의 대기",
  "예약금 확인 및 입금 대기 관리",
];

function BetaPage() {
  // Form states
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("네일");
  const [customIndustry, setCustomIndustry] = useState("");
  const [region, setRegion] = useState("");
  const [operationType, setOperationType] = useState<"1인 운영" | "직원과 함께 운영">("1인 운영");
  const [bookingMethods, setBookingMethods] = useState<string[]>(["카카오톡 채널"]);
  const [painPoint, setPainPoint] = useState("");
  const [contactMethod, setContactMethod] = useState<"카카오톡" | "문자" | "전화" | "이메일">(
    "카카오톡",
  );
  const [contactInfo, setContactInfo] = useState("");
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [showPrivacyDetail, setShowPrivacyDetail] = useState(false);

  // Submission status
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const toggleBookingMethod = (method: string) => {
    setBookingMethods((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method],
    );
  };

  const handleAddPainPointTag = (tag: string) => {
    if (!painPoint.includes(tag)) {
      setPainPoint((prev) => (prev ? `${prev}, ${tag}` : tag));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!name.trim()) {
      setErrorMessage("이름 또는 호칭을 입력해주세요.");
      return;
    }

    const finalIndustry = industry === "기타" ? customIndustry.trim() || "기타" : industry;
    if (!finalIndustry) {
      setErrorMessage("업종을 선택하거나 입력해주세요.");
      return;
    }

    if (!painPoint.trim()) {
      setErrorMessage("가장 번거로운 고객 응대 또는 예약 업무를 작성해주세요.");
      return;
    }

    if (!contactInfo.trim()) {
      setErrorMessage("원활한 연락을 위해 연락처를 입력해주세요.");
      return;
    }

    if (!privacyAgreed) {
      setErrorMessage("개인정보 수집 및 이용 동의가 필요합니다.");
      return;
    }

    setSubmitting(true);
    try {
      await addBetaApplicant({
        name: name.trim(),
        industry: finalIndustry,
        region: region.trim() || undefined,
        operationType,
        bookingMethods,
        painPoint: painPoint.trim(),
        contactMethod,
        contactInfo: contactInfo.trim(),
        privacyAgreed,
      });

      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error(err);
      setErrorMessage("신청서 접수 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 transition-colors">
      <SiteHeader />

      <main className="flex-1 px-4 py-12 sm:px-8 sm:py-16">
        <div className="mx-auto max-w-3xl">
          {/* Header Banner */}
          <div className="text-center space-y-4 mb-10 sm:mb-14">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-600/20">
              <Sparkles className="h-3.5 w-3.5 text-[#10B981]" />
              <span>사전 검증 1기 베타테스터 원장님 모집</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#111111] dark:text-white leading-[1.25] break-keep">
              고객 응대는 줄이고, <br className="hidden sm:inline" />
              시술에만 온전히 집중하세요.
            </h1>

            <p className="mx-auto max-w-2xl text-sm sm:text-base leading-relaxed text-[#6B7280] dark:text-zinc-400 break-keep">
              CheckOn은 시술 중 반복되는 고객 문의에 매달리지 않도록 돕는 AI 직원 서비스입니다.{" "}
              <strong className="text-[#111111] dark:text-zinc-200 font-semibold">
                현재 개발 초기 단계(알파 프로토타입)
              </strong>
              이며, 원장님들의 실제 매장 고민과 피드백을 반영해 가장 실용적인 서비스로 발전시키고자
              함께 검증해주실 1기 베타테스터 원장님을 모십니다.
            </p>
          </div>

          {/* Early Stage Notice & Beta Benefits */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-[#F9FAFB] dark:bg-zinc-900/60 p-5 space-y-2">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold text-sm">
                <Store className="h-4 w-4" />
                <span>솔직한 개발 단계 안내</span>
              </div>
              <p className="text-xs leading-relaxed text-[#6B7280] dark:text-zinc-400 break-keep">
                모든 기능이 완성된 상태가 아니며, 원장님의 매장 환경에 맞춰 필요한 기능을 확인하고
                검증하는 단계입니다.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-[#F9FAFB] dark:bg-zinc-900/60 p-5 space-y-2">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold text-sm">
                <HeartHandshake className="h-4 w-4" />
                <span>베타테스터 특별 혜택</span>
              </div>
              <p className="text-xs leading-relaxed text-[#6B7280] dark:text-zinc-400 break-keep">
                정식 출시 시 평생 할인/무료 이용 혜택 및 우리 샵 맞춤형 응대 시나리오 1:1 우선
                세팅을 지원해 드립니다.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-[#F9FAFB] dark:bg-zinc-900/60 p-5 space-y-2">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold text-sm">
                <Clock className="h-4 w-4" />
                <span>간단한 참여 방식</span>
              </div>
              <p className="text-xs leading-relaxed text-[#6B7280] dark:text-zinc-400 break-keep">
                1분 신청서 작성 후, 개별 연락을 통해 편하신 시간대에 프로토타입 체험 및 가벼운
                소통으로 진행됩니다.
              </p>
            </div>
          </div>

          {/* Submission Success State */}
          {submitted ? (
            <div className="rounded-3xl border border-[#10B981]/30 bg-emerald-50/50 dark:bg-emerald-950/20 p-8 sm:p-12 text-center space-y-5 animate-in fade-in duration-300">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#10B981] text-white shadow-md mx-auto">
                <Check className="h-8 w-8 stroke-[3]" />
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-white">
                  원장님의 신청이 안전하게 접수되었습니다!
                </h2>
                <p className="text-sm text-[#4B5563] dark:text-zinc-300 max-w-md mx-auto leading-relaxed break-keep">
                  귀한 시간 내어 신청해주셔서 진심으로 감사드립니다. 작성해주신 내용을 바탕으로
                  기재해주신 연락처({contactInfo})로 빠른 시일 내에 순차적으로 안내드리겠습니다.
                </p>
              </div>

              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName("");
                    setPainPoint("");
                    setContactInfo("");
                    setPrivacyAgreed(false);
                  }}
                  className="w-full sm:w-auto px-6 py-3 rounded-full border border-border bg-white dark:bg-zinc-800 text-xs font-semibold text-body hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
                >
                  추가 신청 또는 다시 작성
                </button>
                <Link
                  to="/"
                  className="w-full sm:w-auto px-6 py-3 rounded-full bg-[#111111] dark:bg-white text-xs font-semibold text-white dark:text-zinc-900 hover:bg-black dark:hover:bg-zinc-200 transition-colors"
                >
                  메인 화면으로 돌아가기
                </Link>
              </div>
            </div>
          ) : (
            /* Application Form Card */
            <div className="rounded-3xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-[#121215] p-6 sm:p-10 shadow-sm">
              <div className="border-b border-[#F3F4F6] dark:border-zinc-800 pb-5 mb-8">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111111] dark:text-white">
                  베타테스터 신청서
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#6B7280] dark:text-zinc-400">
                  원장님의 매장 상황을 가장 잘 반영하기 위해 필요한 최소한의 내용만 작성해주시면
                  됩니다.
                </p>
              </div>

              {errorMessage && (
                <div className="mb-6 flex items-center gap-2 rounded-xl bg-red-50 dark:bg-red-950/50 p-3.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 animate-in fade-in">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-7">
                {/* 1. 이름 또는 호칭 (필수) */}
                <div>
                  <label className="block">
                    <span className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-zinc-200 flex items-center gap-1.5">
                      이름 또는 호칭 <span className="text-brand font-bold">*</span>
                    </span>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="예: 김원장님, 이선용 원장, 퓨어네일 등"
                      className="mt-2 h-12 w-full rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800/80 px-4 text-sm font-medium text-[#111111] dark:text-zinc-100 outline-none focus:border-[#10B981] dark:focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                    />
                  </label>
                </div>

                {/* 2. 업종 (필수) */}
                <div>
                  <label className="block">
                    <span className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-zinc-200 flex items-center gap-1.5">
                      업종 <span className="text-brand font-bold">*</span>
                    </span>
                    <p className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400 mt-0.5">
                      해당하는 업종을 선택해주세요.
                    </p>
                  </label>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {INDUSTRIES.map((ind) => (
                      <button
                        type="button"
                        key={ind}
                        onClick={() => setIndustry(ind)}
                        className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer ${
                          industry === ind
                            ? "bg-[#111111] dark:bg-white text-white dark:text-zinc-900 shadow-xs scale-[1.02]"
                            : "bg-[#F3F4F6] dark:bg-zinc-800 text-[#4B5563] dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                        }`}
                      >
                        {ind}
                      </button>
                    ))}
                  </div>
                  {industry === "기타" && (
                    <input
                      type="text"
                      value={customIndustry}
                      onChange={(e) => setCustomIndustry(e.target.value)}
                      placeholder="직접 업종을 입력해주세요 (예: 반영구, 타투, 왁싱 등)"
                      className="mt-2.5 h-11 w-full rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800/80 px-4 text-xs sm:text-sm outline-none focus:border-[#10B981]"
                    />
                  )}
                </div>

                {/* 3. 지역 (선택) */}
                <div>
                  <label className="block">
                    <span className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-zinc-200">
                      지역 <span className="text-xs text-[#9CA3AF] font-normal">(선택)</span>
                    </span>
                    <input
                      type="text"
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      placeholder="예: 서울 마포구, 경기 수원시 팔달구 등"
                      className="mt-2 h-12 w-full rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800/80 px-4 text-sm font-medium text-[#111111] dark:text-zinc-100 outline-none focus:border-[#10B981] dark:focus:border-[#10B981]"
                    />
                  </label>
                </div>

                {/* 4. 사업장 운영 형태 (필수) */}
                <div>
                  <span className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-zinc-200 flex items-center gap-1.5">
                    사업장 운영 형태 <span className="text-brand font-bold">*</span>
                  </span>
                  <div className="mt-2.5 grid grid-cols-2 gap-3">
                    {(["1인 운영", "직원과 함께 운영"] as const).map((type) => (
                      <button
                        type="button"
                        key={type}
                        onClick={() => setOperationType(type)}
                        className={`h-12 rounded-xl border text-xs sm:text-sm font-semibold transition-all duration-150 cursor-pointer flex items-center justify-center gap-2 ${
                          operationType === type
                            ? "border-[#10B981] bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 ring-1 ring-[#10B981]"
                            : "border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[#4B5563] dark:text-zinc-400 hover:border-zinc-300"
                        }`}
                      >
                        {operationType === type && <Check className="h-4 w-4 text-[#10B981]" />}
                        <span>{type === "1인 운영" ? "1인 운영 (1인샵)" : "직원과 함께 운영"}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 5. 현재 예약 관리 방식 (선택) */}
                <div>
                  <span className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-zinc-200">
                    현재 주로 사용하는 예약 관리 방식{" "}
                    <span className="text-xs text-[#9CA3AF] font-normal">(복수 선택 가능)</span>
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {BOOKING_METHODS.map((method) => {
                      const isSelected = bookingMethods.includes(method);
                      return (
                        <button
                          type="button"
                          key={method}
                          onClick={() => toggleBookingMethod(method)}
                          className={`h-9 px-3.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer flex items-center gap-1.5 ${
                            isSelected
                              ? "bg-emerald-100/70 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                              : "bg-[#F3F4F6] dark:bg-zinc-800 text-[#4B5563] dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                          }`}
                        >
                          {isSelected && <Check className="h-3.5 w-3.5 text-[#10B981]" />}
                          <span>{method}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6. 가장 번거로운 고객 응대 또는 예약 업무 (필수) */}
                <div>
                  <label className="block">
                    <span className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-zinc-200 flex items-center gap-1.5">
                      가장 번거로운 고객 응대 또는 예약 업무{" "}
                      <span className="text-brand font-bold">*</span>
                    </span>
                    <p className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400 mt-0.5">
                      자주 겪는 고민 태그를 클릭하시면 내용에 자동 추가됩니다.
                    </p>
                  </label>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {COMMON_PAIN_POINTS.map((tag) => (
                      <button
                        type="button"
                        key={tag}
                        onClick={() => handleAddPainPointTag(tag)}
                        className="text-[0.6875rem] px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-subtle hover:text-foreground hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>

                  <textarea
                    required
                    rows={3}
                    value={painPoint}
                    onChange={(e) => setPainPoint(e.target.value)}
                    placeholder="예: 시술 중간중간 카톡 답장하느라 시술 흐름이 끊겨요. 야간이나 휴일에도 예약 문의가 와서 스트레스 받습니다."
                    className="mt-2.5 w-full rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800/80 p-3.5 text-xs sm:text-sm font-medium text-[#111111] dark:text-zinc-100 outline-none focus:border-[#10B981] resize-none leading-relaxed"
                  />
                </div>

                {/* 7. 연락 방법 및 연락처 (필수) */}
                <div className="space-y-2.5">
                  <span className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-zinc-200 flex items-center gap-1.5">
                    연락 방법 및 연락처 <span className="text-brand font-bold">*</span>
                  </span>

                  <div className="flex flex-wrap gap-2">
                    {(["카카오톡", "문자", "전화", "이메일"] as const).map((method) => (
                      <button
                        type="button"
                        key={method}
                        onClick={() => setContactMethod(method)}
                        className={`h-9 px-3.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                          contactMethod === method
                            ? "bg-[#111111] dark:bg-white text-white dark:text-zinc-900"
                            : "bg-[#F3F4F6] dark:bg-zinc-800 text-[#4B5563] dark:text-zinc-400"
                        }`}
                      >
                        {method} 선호
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    required
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    placeholder={
                      contactMethod === "이메일"
                        ? "이메일 주소를 입력해주세요 (예: owner@checkon.kr)"
                        : "휴대폰 번호 또는 연락처를 입력해주세요 (예: 010-1234-5678)"
                    }
                    className="h-12 w-full rounded-xl border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800/80 px-4 text-sm font-medium text-[#111111] dark:text-zinc-100 outline-none focus:border-[#10B981]"
                  />
                </div>

                {/* 8. 개인정보 수집 및 이용 동의 (필수) */}
                <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-[#F9FAFB] dark:bg-zinc-900/60 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={privacyAgreed}
                        onChange={(e) => setPrivacyAgreed(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand accent-[#10B981]"
                      />
                      <span className="text-xs font-semibold text-[#111111] dark:text-zinc-200 leading-snug">
                        <strong className="text-brand">[필수]</strong> 베타테스터 선정을 위한
                        개인정보 수집 및 이용에 동의합니다.
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() => setShowPrivacyDetail(!showPrivacyDetail)}
                      className="text-[0.6875rem] text-subtle hover:text-foreground shrink-0 flex items-center gap-0.5 cursor-pointer pt-0.5"
                    >
                      <span>{showPrivacyDetail ? "닫기" : "내용보기"}</span>
                      {showPrivacyDetail ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                    </button>
                  </div>

                  {showPrivacyDetail && (
                    <div className="border-t border-border/60 pt-3 text-[0.6875rem] text-subtle space-y-1.5 leading-relaxed animate-in fade-in">
                      <p>
                        <strong>1. 수집 및 이용 목적:</strong> CheckOn 1기 베타테스터 신청 접수,
                        참여 대상자 선정 및 1:1 서비스 체험/피드백 인터뷰 연락
                      </p>
                      <p>
                        <strong>2. 수집 항목:</strong> 성함 또는 호칭, 선호 연락처, 매장 지역 및
                        업종 정보, 현재 예약 관리 방식 및 애로사항
                      </p>
                      <p>
                        <strong>3. 보유 및 이용 기간:</strong> 베타테스터 모집 및 서비스 검증 완료
                        시까지 (신청자의 삭제 요청 시 지체 없이 파기)
                      </p>
                      <p className="text-zinc-400">
                        * 귀하는 개인정보 수집 및 이용에 동의하지 않을 권리가 있으며, 필수 항목 동의
                        거부 시 베타테스터 신청이 제한될 수 있습니다.
                      </p>
                    </div>
                  )}
                </div>

                {/* Submit Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-13 w-full rounded-full bg-[#111111] dark:bg-white text-sm sm:text-base font-semibold text-white dark:text-zinc-900 transition-all duration-200 ease-out hover:scale-[1.01] active:scale-[0.98] hover:bg-black dark:hover:bg-zinc-200 shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? "신청서 접수 중..." : "1기 베타테스터 무료 신청하기"}
                  </button>
                  <p className="mt-2.5 text-center text-[0.6875rem] text-[#9CA3AF] dark:text-zinc-500">
                    신청서는 암호화되어 안전하게 보관되며, 마케팅 용도로 무단 사용되지 않습니다.
                  </p>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

export default BetaPage;
