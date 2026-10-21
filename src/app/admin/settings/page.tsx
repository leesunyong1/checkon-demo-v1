"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatPrice, menuItems } from "@/lib/demo-data";
import { subscribeBetaApplicants, type BetaApplicant } from "@/lib/beta-applicants";
import { useAuth } from "@/lib/auth-store";
import {
  Users,
  Phone,
  Copy,
  Cloud,
  ShieldCheck,
  CreditCard,
  Check,
  Info,
  FileText,
  MessageSquare,
  Sparkles,
  Store,
  Globe,
  MapPin,
  ExternalLink,
  Share2,
} from "lucide-react";
import { useShopProfile, sanitizeShopSlug, getShopBookingUrl } from "@/lib/shop-store";

interface DepositSettings {
  enabled: boolean;
  amount: string;
  target: string;
  account: string;
  message: string;
}

const DEPOSIT_TEMPLATES = [
  {
    name: "기본 신규 2만원형",
    amount: "20,000",
    target: "신규 고객",
    account: "카카오뱅크 3333-12-3456789 (체크온)",
    text: `안녕하세요, 고객님! 원활한 예약 진행과 노쇼 방지를 위해 예약금 20,000원 입금 확인 후 예약이 최종 확정됩니다.\n\n• 입금 계좌: 카카오뱅크 3333-12-3456789 (체크온)\n• 환불 규정: 예약 24시간 전 취소 시 100% 환불 / 당일 취소 또는 노쇼 시 환불 불가\n\n입금 후 성함을 말씀해주시면 즉시 예약을 확정해 드리겠습니다.`,
  },
  {
    name: "간편 1시간 이내형",
    amount: "10,000",
    target: "신규 고객",
    account: "토스뱅크 1000-12-345678 (체크온)",
    text: `노쇼 방지를 위한 예약금 안내입니다. 원활한 스케줄 조율을 위해 안내드리는 계좌(토스뱅크 1000-12-345678 체크온)로 예약금 10,000원을 1시간 이내에 입금해주시면 예약이 자동 확정됩니다. (예약 1일 전까지 무료 취소 가능)`,
  },
  {
    name: "엄격 3만원 당일환불불가형",
    amount: "30,000",
    target: "모든 고객",
    account: "신한은행 110-123-456789 (체크온)",
    text: `체크온은 1:1 맞춤 예약제로 운영됩니다. 소중한 시술 시간 확보를 위해 노쇼 방지 예약금 30,000원이 적용되며, 당일 시간 변경 및 취소 시 예약금은 위약금으로 반환되지 않는 점 양해 부탁드립니다.\n\n• 입금 계좌: 신한은행 110-123-456789 (체크온)\n• 입금 확인 시 예약 확정 알림이 전송됩니다.`,
  },
];

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="py-3.5 border-b border-[#F3F4F6] dark:border-zinc-800 last:border-b-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100">{label}</span>
          {hint && <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-0.5">{hint}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">{children}</div>
      </div>
    </div>
  );
}

export default function Settings() {
  const { isMaster, masterEmail } = useAuth();
  const { shop, updateShop, mounted } = useShopProfile();
  const [closedDay, setClosedDay] = useState("일");
  const [saved, setSaved] = useState(false);
  const [applicants, setApplicants] = useState<BetaApplicant[]>([]);
  const [isLiveFromFirestore, setIsLiveFromFirestore] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shopLinkCopied, setShopLinkCopied] = useState(false);

  // Shop Profile state
  const [shopName, setShopName] = useState(shop.name);
  const [shopSlug, setShopSlug] = useState(shop.slug);
  const [shopCategory, setShopCategory] = useState(shop.category);
  const [shopPhone, setShopPhone] = useState(shop.phone);
  const [shopAddress, setShopAddress] = useState(shop.address);
  const [shopBio, setShopBio] = useState(shop.bio);

  useEffect(() => {
    if (mounted) {
      setShopName(shop.name);
      setShopSlug(shop.slug);
      setShopCategory(shop.category);
      setShopPhone(shop.phone);
      setShopAddress(shop.address);
      setShopBio(shop.bio);
    }
  }, [mounted, shop]);

  const CATEGORY_PRESETS = [
    "1인 전담 프리미엄 네일샵",
    "프리미엄 헤어살롱",
    "1:1 맞춤 에스테틱·피부",
    "속눈썹 & 왁싱샵",
    "바버샵",
    "토탈 뷰티샵",
  ];

  const handleCopyLink = () => {
    const fullUrl = getShopBookingUrl(shopSlug || shop.slug);
    navigator.clipboard.writeText(fullUrl);
    setShopLinkCopied(true);
    toast.success("내 매장 예약 링크가 복사되었습니다! 인스타그램이나 카카오톡에 공유하세요.");
    setTimeout(() => setShopLinkCopied(false), 2000);
  };

  // Business Owner No-show Deposit Settings
  const [depositEnabled, setDepositEnabled] = useState(true);
  const [depositAmount, setDepositAmount] = useState("20,000");
  const [depositTarget, setDepositTarget] = useState("신규 고객");
  const [depositAccount, setDepositAccount] = useState("카카오뱅크 3333-12-3456789 (체크온)");
  const [depositMessage, setDepositMessage] = useState(
    `안녕하세요, 고객님! 원활한 예약 진행과 노쇼 방지를 위해 예약금 20,000원 입금 확인 후 예약이 최종 확정됩니다.\n\n• 입금 계좌: 카카오뱅크 3333-12-3456789 (체크온)\n• 환불 규정: 예약 24시간 전 취소 시 100% 환불 / 당일 취소 또는 노쇼 시 환불 불가\n\n입금 후 성함을 말씀해주시면 즉시 예약을 확정해 드리겠습니다.`
  );

  // Load saved settings from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("checkon_deposit_settings");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (typeof parsed.enabled === "boolean") setDepositEnabled(parsed.enabled);
        if (parsed.amount) setDepositAmount(parsed.amount);
        if (parsed.target) setDepositTarget(parsed.target);
        if (parsed.account) setDepositAccount(parsed.account);
        if (parsed.message) setDepositMessage(parsed.message);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleApplyTemplate = (tpl: typeof DEPOSIT_TEMPLATES[0]) => {
    setDepositAmount(tpl.amount);
    setDepositTarget(tpl.target);
    setDepositAccount(tpl.account);
    setDepositMessage(tpl.text);
    toast.success(`'${tpl.name}' 템플릿이 적용되었습니다.`);
  };

  const handleSaveAll = () => {
    try {
      const payload: DepositSettings = {
        enabled: depositEnabled,
        amount: depositAmount,
        target: depositTarget,
        account: depositAccount,
        message: depositMessage,
      };
      localStorage.setItem("checkon_deposit_settings", JSON.stringify(payload));

      updateShop({
        name: shopName.trim() || "내 매장",
        slug: sanitizeShopSlug(shopSlug) || "my-shop",
        category: shopCategory.trim() || "뷰티샵",
        phone: shopPhone.trim(),
        address: shopAddress.trim(),
        bio: shopBio.trim(),
      });
    } catch {
      // ignore
    }
    setSaved(true);
    toast.success("매장 정보, 고유 예약 링크 및 운영 규칙이 저장되었습니다.");
    setTimeout(() => setSaved(false), 2500);
  };

  useEffect(() => {
    const unsubscribe = subscribeBetaApplicants((list, fromDb) => {
      setApplicants(list);
      setIsLiveFromFirestore(fromDb);
    });
    return () => unsubscribe();
  }, []);

  const handleCopyApplicants = () => {
    if (applicants.length === 0) return;
    const text = JSON.stringify(applicants, null, 2);
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-3xl space-y-8 animate-in fade-in duration-300">
      <div className="border-b border-[#E5E7EB] dark:border-zinc-800 pb-5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111] dark:text-zinc-100">
          매장 정보 및 규칙 설정
        </h1>
        <p className="mt-1 text-sm text-[#6B7280] dark:text-zinc-400">
          고객에게 제공할 매장 기본 정보, 고유 예약 링크 및 자동 안내 규칙을 설정합니다.
        </p>
      </div>

      {/* 1. Shop Profile & Unique Booking Link Section */}
      <div className="rounded-2xl border border-emerald-500/25 bg-white dark:bg-zinc-900 p-5 sm:p-7 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E5E7EB] dark:border-zinc-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Store className="h-4 w-4" />
              </span>
              <h2 className="text-base font-bold text-[#111111] dark:text-zinc-100">
                내 매장 기본 정보 및 고유 예약 링크
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                <Check className="h-3 w-3" /> AI 예약 링크 연동
              </span>
            </div>
            <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1">
              사업주님의 매장 정보를 등록하고, 고객이 바로 접속해 예약할 수 있는 고유 주소를 발급합니다.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
            >
              {shopLinkCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{shopLinkCopied ? "복사 완료 ✓" : "링크 복사"}</span>
            </button>
            <Link
              href={`/${shopSlug || shop.slug}`}
              target="_blank"
              className="flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:border-emerald-500 transition-colors shadow-2xs"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>미리보기</span>
            </Link>
          </div>
        </div>

        <div className="space-y-4">
          {/* Shop Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#111111] dark:text-zinc-200 flex items-center justify-between">
              <span>매장 상호명</span>
              <span className="text-[0.6875rem] text-subtle font-normal">고객 화면 상단에 표시됩니다</span>
            </label>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="예: 모모네일 신사본점, 살롱 드 봄"
              className="w-full h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 text-sm font-semibold text-[#111111] dark:text-white placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-800 focus:outline-none transition-all"
            />
          </div>

          {/* Shop Slug & Custom URL */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#111111] dark:text-zinc-200 flex items-center justify-between">
              <span>매장 고유 링크 주소 (영문 슬러그)</span>
              <span className="text-[0.6875rem] text-emerald-600 dark:text-emerald-400 font-semibold">
                https://checkon.kr/{shopSlug || "my-shop"}
              </span>
            </label>
            <div className="flex items-center rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 focus-within:border-emerald-500 focus-within:bg-white dark:focus-within:bg-zinc-800 transition-all overflow-hidden">
              <span className="px-3.5 py-2.5 text-xs font-mono font-bold text-zinc-400 dark:text-zinc-500 bg-zinc-100 dark:bg-zinc-800 border-r border-zinc-200 dark:border-zinc-700 select-none">
                checkon.kr/
              </span>
              <input
                type="text"
                value={shopSlug}
                onChange={(e) => setShopSlug(sanitizeShopSlug(e.target.value))}
                placeholder="salon-bom"
                className="flex-1 h-10 px-3 text-sm font-mono font-semibold text-emerald-700 dark:text-emerald-400 bg-transparent focus:outline-none"
              />
            </div>
            <p className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400">
              * 영문 소문자, 숫자, 하이픈(-)만 입력 가능하며, 인스타그램 프로필이나 카카오톡 링크에 등록하여 고객 예약을 받습니다.
            </p>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#111111] dark:text-zinc-200 flex items-center justify-between">
              <span>업종 카테고리</span>
              <span className="text-[0.6875rem] text-subtle font-normal">빠른 선택 또는 직접 입력</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_PRESETS.map((preset) => {
                const isSelected = shopCategory === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setShopCategory(preset)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? "bg-emerald-600 text-white shadow-2xs scale-102"
                        : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={shopCategory}
              onChange={(e) => setShopCategory(e.target.value)}
              placeholder="직접 입력 (예: 1인 전담 프리미엄 네일샵)"
              className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50/40 dark:bg-zinc-800/40 text-xs text-zinc-900 dark:text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Contact & Address Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#111111] dark:text-zinc-200 flex items-center gap-1">
                <Phone className="h-3 w-3 text-emerald-600" />
                <span>대표 연락처</span>
              </label>
              <input
                type="text"
                value={shopPhone}
                onChange={(e) => setShopPhone(e.target.value)}
                placeholder="예: 02-540-1234 또는 010-1234-5678"
                className="w-full h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 text-xs font-medium text-[#111111] dark:text-white placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-800 focus:outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#111111] dark:text-zinc-200 flex items-center gap-1">
                <MapPin className="h-3 w-3 text-emerald-600" />
                <span>매장 위치 / 상세 주소</span>
              </label>
              <input
                type="text"
                value={shopAddress}
                onChange={(e) => setShopAddress(e.target.value)}
                placeholder="예: 서울 강남구 신사동 540-1 2층 (신사역 8번 출구)"
                className="w-full h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 text-xs font-medium text-[#111111] dark:text-white placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-800 focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Bio / Notice */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#111111] dark:text-zinc-200 flex items-center justify-between">
              <span>매장 소개 및 고객 안내 문구</span>
              <span className="text-[0.6875rem] text-subtle font-normal">
                {shopBio.length}/200자
              </span>
            </label>
            <textarea
              value={shopBio}
              onChange={(e) => setShopBio(e.target.value)}
              maxLength={200}
              rows={2}
              placeholder="고객이 예약 링크 접속 시 가장 먼저 읽게 되는 안내문입니다."
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 p-3 text-xs text-[#111111] dark:text-white placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-800 focus:outline-none transition-all resize-none leading-relaxed"
            />
          </div>

          {/* Live Mobile Customer View Preview Card */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-emerald-500" />
                고객 예약 링크 접속 시 상단 헤더 실시간 미리보기
              </span>
              <span className="text-[0.625rem] text-emerald-600 dark:text-emerald-400 font-mono bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/60">
                checkon.kr/{shopSlug || "my-shop"}
              </span>
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-xs space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-[#111111] dark:text-white">
                      {shopName || "매장명을 입력하세요"}
                    </h3>
                    <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 text-[0.625rem] font-bold border border-emerald-200 dark:border-emerald-800/50">
                      {shopCategory || "업종"}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1 leading-relaxed">
                    {shopBio || "매장 소개글이 여기에 노출됩니다."}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center gap-4 text-[0.6875rem] text-[#6B7280] dark:text-zinc-400">
                {shopPhone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3 text-emerald-600" />
                    <span>{shopPhone}</span>
                  </span>
                )}
                {shopAddress && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-emerald-600" />
                    <span className="truncate max-w-[280px]">{shopAddress}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Operating Rules Section */}
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-7 shadow-2xs space-y-4">
        <h2 className="text-base font-bold text-[#111111] dark:text-zinc-100 border-b border-[#E5E7EB] dark:border-zinc-800 pb-3">
          운영 시간 및 예약 규칙
        </h2>

        <div>
          <Field label="영업시간" hint="예약 가능한 시작과 종료 시간입니다.">
            <input
              aria-label="영업 시작 시간"
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#111111] dark:focus:border-emerald-500 focus:outline-none"
              defaultValue="10:00"
            />
            <span className="text-[#9CA3AF] dark:text-zinc-500">—</span>
            <input
              aria-label="영업 종료 시간"
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#111111] dark:focus:border-emerald-500 focus:outline-none"
              defaultValue="20:00"
            />
          </Field>

          <Field label="브레이크타임" hint="휴게 및 식사 시간으로 예약이 제외됩니다.">
            <input
              aria-label="브레이크 시작 시간"
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#111111] dark:focus:border-emerald-500 focus:outline-none"
              defaultValue="13:00"
            />
            <span className="text-[#9CA3AF] dark:text-zinc-500">—</span>
            <input
              aria-label="브레이크 종료 시간"
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#111111] dark:focus:border-emerald-500 focus:outline-none"
              defaultValue="14:00"
            />
          </Field>

          <Field label="예약 간격" hint="고객에게 안내할 예약 슬롯 단위입니다.">
            <input
              aria-label="예약 간격"
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#111111] dark:focus:border-emerald-500 focus:outline-none"
              defaultValue="15분"
            />
          </Field>

          <Field label="버퍼 타임" hint="시술 사이 위생 관리 및 정리 시간입니다.">
            <input
              aria-label="버퍼 타임"
              className="h-10 w-20 rounded-lg border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center text-sm font-semibold text-[#111111] dark:text-zinc-100 focus:border-[#111111] dark:focus:border-emerald-500 focus:outline-none"
              defaultValue="10분"
            />
          </Field>

          {/* 노쇼 방지 예약금 안내 & 사업자 맞춤 멘트 설정 */}
          <div className="py-4 border-b border-[#F3F4F6] dark:border-zinc-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100 flex items-center gap-1.5">
                    <CreditCard className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    노쇼 방지 예약금 안내
                  </span>
                  {depositEnabled ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                      <Check className="h-3 w-3" /> 안내 활성화됨
                    </span>
                  ) : (
                    <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[0.6875rem] font-medium text-zinc-500">
                      비활성화 (미사용)
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1">
                  노쇼 방지를 위해 고객에게 예약금을 안내하고, 매장 상황에 맞는 맞춤 멘트를 직접 기재합니다.
                </p>
              </div>

              {/* Checkbox Toggle */}
              <label className="flex items-center gap-2 text-sm text-[#111111] dark:text-zinc-200 font-semibold cursor-pointer shrink-0 select-none bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 transition-colors">
                <input
                  type="checkbox"
                  aria-label="노쇼 방지 예약금 안내 활성화"
                  checked={depositEnabled}
                  onChange={(e) => setDepositEnabled(e.target.checked)}
                  className="size-4.5 rounded accent-[#10B981] cursor-pointer"
                />
                <span>예약금 안내 사용</span>
              </label>
            </div>

            {/* Inactive State Notice */}
            {!depositEnabled && (
              <div className="rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3.5 text-xs text-zinc-500 dark:text-zinc-400 flex items-start gap-2.5 animate-in fade-in duration-200">
                <Info className="h-4 w-4 text-zinc-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-zinc-700 dark:text-zinc-300">
                    현재 예약금 안내가 비활성화되어 있습니다.
                  </p>
                  <p className="text-[0.6875rem] leading-relaxed">
                    고객 예약 시 예약금 입금 절차 없이 즉시 확정 단계로 진행됩니다. 매장 규칙상 예약금이 필요하시면 상단 '예약금 안내 사용'을 체크해 활성화해주세요.
                  </p>
                </div>
              </div>
            )}

            {/* Active State: Custom Amount, Target, Account, Message & Live Preview */}
            {depositEnabled && (
              <div className="space-y-4 pt-2 animate-in fade-in zoom-in-98 duration-200">
                {/* 1. Quick Config Cards: Amount, Target & Account */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Card 1: Deposit Amount */}
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3 space-y-2">
                    <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                      <span>예약금 금액</span>
                      <span className="text-[0.6875rem] text-zinc-400 font-normal">직접 입력</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        placeholder="예: 20,000"
                        className="h-9 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm font-bold text-foreground focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] focus:outline-none"
                      />
                      <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400 shrink-0">원</span>
                    </div>
                    {/* Fast chips */}
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {["10,000", "20,000", "30,000", "50,000"].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setDepositAmount(amt)}
                          className={`text-[0.625rem] px-1.5 py-0.5 rounded font-medium transition-colors cursor-pointer ${
                            depositAmount === amt
                              ? "bg-emerald-600 text-white font-bold"
                              : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                          }`}
                        >
                          {amt}원
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Card 2: Target */}
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3 space-y-2">
                    <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      안내 대상 구분
                    </label>
                    <select
                      value={depositTarget}
                      onChange={(e) => setDepositTarget(e.target.value)}
                      className="h-9 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2.5 text-xs font-medium text-foreground focus:border-[#10B981] focus:outline-none cursor-pointer"
                    >
                      <option value="신규 고객">신규 고객만 (가장 추천)</option>
                      <option value="노쇼 주의/이력 고객">노쇼 주의/이력 고객</option>
                      <option value="모든 고객">모든 예약 고객</option>
                    </select>
                    <p className="text-[0.6875rem] text-zinc-500 dark:text-zinc-400">
                      단골 고객은 예약금 없이 빠른 확정을 권장합니다.
                    </p>
                  </div>

                  {/* Card 3: Account */}
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3 space-y-2">
                    <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      입금 계좌 정보
                    </label>
                    <input
                      type="text"
                      value={depositAccount}
                      onChange={(e) => setDepositAccount(e.target.value)}
                      placeholder="은행명 계좌번호 (예금주)"
                      className="h-9 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-xs font-medium text-foreground focus:border-[#10B981] focus:outline-none"
                    />
                    <p className="text-[0.6875rem] text-zinc-500 dark:text-zinc-400">
                      안내 멘트 내 입금 계좌로 전달됩니다.
                    </p>
                  </div>
                </div>

                {/* 2. Custom Business Notice Message Editor */}
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/30 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-zinc-200/80 dark:border-zinc-800 pb-2.5">
                    <div>
                      <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        사업자 맞춤 안내 멘트 기재란
                      </h3>
                      <p className="text-[0.6875rem] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        매장마다 다른 노쇼 예약금 규정과 환불 내용을 직접 작성하세요. AI가 고객 응대 시 그대로 안내합니다.
                      </p>
                    </div>

                    {/* Quick Template Picker */}
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[0.625rem] text-zinc-400 font-semibold mr-1">추천 템플릿:</span>
                      {DEPOSIT_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.name}
                          type="button"
                          onClick={() => handleApplyTemplate(tpl)}
                          className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-1 text-[0.6875rem] font-semibold text-zinc-700 dark:text-zinc-300 hover:border-emerald-500 hover:text-emerald-600 transition-colors cursor-pointer shadow-2xs"
                        >
                          {tpl.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Textarea */}
                  <div className="space-y-1.5">
                    <textarea
                      value={depositMessage}
                      onChange={(e) => setDepositMessage(e.target.value)}
                      rows={5}
                      placeholder="매장의 노쇼 방지 예약금 안내 멘트를 자유롭게 기재해주세요."
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-xs leading-relaxed text-foreground placeholder:text-zinc-400 focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] focus:outline-none transition-all"
                    />
                    <div className="flex items-center justify-between text-[0.6875rem] text-zinc-400 px-1">
                      <span>💡 팁: 입금 계좌, 확인 기한, 취소 시 환불 기준을 구체적으로 기재하면 분쟁을 예방할 수 있습니다.</span>
                      <span className="tabular-nums font-mono font-medium">{depositMessage.length}자</span>
                    </div>
                  </div>
                </div>

                {/* 3. Live Customer Preview Box */}
                <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-900 dark:text-emerald-300">
                    <span className="flex items-center gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      실제 고객 발송 카카오톡/문자 실시간 미리보기
                    </span>
                    <span className="text-[0.6875rem] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 font-semibold text-emerald-800 dark:text-emerald-300">
                      고객 수신 화면
                    </span>
                  </div>

                  <div className="rounded-xl bg-white dark:bg-zinc-900 p-3.5 border border-emerald-200/60 dark:border-emerald-800/50 shadow-2xs space-y-2">
                    <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#10B981] text-[0.625rem] font-bold text-white shadow-xs">
                        AI
                      </div>
                      <div className="text-[0.6875rem]">
                        <span className="font-bold text-foreground">체크온 예약 비서</span>
                        <span className="text-zinc-400 ml-1.5">카카오톡 알림톡</span>
                      </div>
                    </div>

                    <div className="text-xs text-foreground leading-relaxed whitespace-pre-wrap font-sans bg-zinc-50/80 dark:bg-zinc-800/50 p-3 rounded-lg border border-zinc-200/50 dark:border-zinc-700/50">
                      {depositMessage || "(안내 멘트를 기재하시면 이곳에 실시간 미리보기가 표시됩니다.)"}
                    </div>

                    <div className="flex items-center justify-between pt-1 text-[0.625rem] text-zinc-400">
                      <span>• 대상: {depositTarget}</span>
                      <span>• 금액: {depositAmount}원</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="pt-3">
            <p className="text-sm font-semibold text-[#111111] dark:text-zinc-100">정기 휴무일</p>
            <p className="text-xs text-[#6B7280] dark:text-zinc-400 mb-3">
              휴무일에는 예약 제안이 생성되지 않습니다.
            </p>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {["월", "화", "수", "목", "금", "토", "일"].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setClosedDay(d)}
                  className={`h-10 rounded-xl text-xs font-semibold transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] cursor-pointer ${
                    closedDay === d
                      ? "bg-[#111111] dark:bg-emerald-500 text-white dark:text-zinc-950 hover:bg-zinc-900 dark:hover:bg-emerald-400 hover:text-white dark:hover:text-zinc-950 shadow-xs"
                      : "border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[#4B5563] dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:text-[#111111] dark:hover:text-white"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Menu Management Section */}
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-7 shadow-2xs">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-3">
          <h2 className="text-base font-bold text-[#111111] dark:text-zinc-100">
            메뉴 및 시술 항목
          </h2>
          <Button
            variant="plain"
            className="h-8 rounded-full border border-[#E5E7EB] dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3.5 text-xs font-medium text-[#111111] dark:text-zinc-200 transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.98] hover:bg-zinc-100 dark:hover:bg-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500 hover:text-[#111111] dark:hover:text-white"
          >
            + 메뉴 추가
          </Button>
        </div>

        <ul className="divide-y divide-[#F3F4F6] dark:divide-zinc-800 mt-1">
          {menuItems.map((m) => (
            <li key={m.name} className="flex items-center justify-between py-3.5">
              <span className="text-sm font-semibold text-[#111111] dark:text-zinc-100">
                {m.name}
              </span>
              <div className="text-right">
                <p className="text-sm font-bold tabular-nums text-[#111111] dark:text-zinc-100">
                  {formatPrice(m.price)}
                </p>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 tabular-nums">
                  {m.minutes}분 소요
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Beta Applicants Monitoring Section */}
      <div className="rounded-2xl border border-[#E5E7EB] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-7 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#E5E7EB] dark:border-zinc-800 pb-3 gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#10B981]" />
            <h2 className="text-base font-bold text-[#111111] dark:text-zinc-100">
              1기 베타테스터 신청 접수 현황
            </h2>
            <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              {applicants.length}명
            </span>

            {isLiveFromFirestore ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[0.625rem] font-semibold text-emerald-700 dark:text-emerald-400">
                <Cloud className="h-3 w-3" />
                실시간 연동
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[0.625rem] font-medium text-subtle">
                로컬 캐시
              </span>
            )}
          </div>

          {applicants.length > 0 && (
            <button
              type="button"
              onClick={handleCopyApplicants}
              className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-white cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copied ? "클립보드 복사됨!" : "JSON 복사"}</span>
            </button>
          )}
        </div>

        {/* Master Account Status Banner */}
        <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 p-3 text-xs leading-relaxed">
          <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
            <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>마스터 관리자: {masterEmail}</span>
            {isMaster && (
              <span className="rounded bg-amber-200/80 dark:bg-amber-800/60 px-1.5 py-0.5 text-[0.625rem] font-bold text-amber-950 dark:text-amber-200">
                인증됨 ✓
              </span>
            )}
          </div>
          <p className="mt-1 text-[0.6875rem] text-amber-800/80 dark:text-amber-300/80">
            신규 신청서가 접수되면 안전하게 보관되며, 마스터 이메일({masterEmail})로 알림이
            관리됩니다.
          </p>
        </div>

        {applicants.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#6B7280] dark:text-zinc-400 space-y-1">
            <p className="font-medium">아직 접수된 베타테스터 신청 내역이 없습니다.</p>
            <p className="text-[0.6875rem] text-[#9CA3AF]">
              고객용 사이트의 [베타테스터 모집] 페이지에서 원장님 신청서가 제출되면 이곳에 즉시
              실시간으로 누적됩니다.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {applicants.map((app) => (
              <div
                key={app.id}
                className="rounded-xl border border-border/80 bg-zinc-50/60 dark:bg-zinc-800/40 p-4 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#111111] dark:text-white">
                      {app.name}
                    </span>
                    <span className="rounded bg-zinc-200 dark:bg-zinc-700 px-2 py-0.5 text-[0.6875rem] font-medium text-body">
                      {app.industry}
                    </span>
                    <span className="rounded bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[0.6875rem] font-medium text-emerald-700 dark:text-emerald-400">
                      {app.operationType}
                    </span>
                    {app.region && (
                      <span className="text-subtle text-[0.6875rem]">{app.region}</span>
                    )}
                  </div>
                  <span className="text-[0.6875rem] text-subtle">
                    {new Date(app.createdAt).toLocaleString("ko-KR", {
                      month: "2-digit",
                      day: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-body font-medium">
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3 text-emerald-600" />
                    <span>
                      {app.contactMethod}: {app.contactInfo}
                    </span>
                  </span>
                  {app.bookingMethods?.length > 0 && (
                    <span className="text-subtle">현재 방식: {app.bookingMethods.join(", ")}</span>
                  )}
                </div>

                <div className="rounded-lg bg-white dark:bg-zinc-900 p-2.5 text-body text-[0.6875rem] leading-relaxed border border-border/50">
                  <strong className="text-foreground">고민/업무:</strong> {app.painPoint}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submit Button */}
      <div>
        <Button
          onClick={handleSaveAll}
          className="h-12 w-full rounded-full bg-[#111111] dark:bg-emerald-500 text-sm font-semibold text-white dark:text-zinc-950 transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] hover:bg-black dark:hover:bg-emerald-400 hover:text-white dark:hover:text-zinc-950 shadow-sm hover:shadow-md cursor-pointer"
        >
          {saved ? "설정이 저장되었습니다 ✓" : "설정 저장하기"}
        </Button>
      </div>
    </div>
  );
}
