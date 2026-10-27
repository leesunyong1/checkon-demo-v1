"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-store";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import {
  Store,
  Sparkles,
  CheckCircle2,
  Plus,
  Trash2,
  Clock,
  ArrowRight,
  ArrowLeft,
  Copy,
  Check,
  ExternalLink,
  Phone,
  MapPin,
  FileText,
  CreditCard,
  DollarSign,
  Tag,
  ImageIcon,
  Upload,
  Gift,
  AlertCircle,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import {
  useShopProfile,
  sanitizeShopSlug,
  getShopBookingUrl,
  checkSlugAvailability,
  CATEGORY_MENU_PRESETS,
  SAMPLE_STORE_IMAGES,
  type ShopMenuItem,
} from "@/lib/shop-store";

const CATEGORIES = [
  { id: "네일아트", label: "네일아트", desc: "1인 젤네일, 아트, 쏙오프 전문" },
  { id: "헤어살롱", label: "헤어살롱", desc: "커트, 펌, 염색, 클리닉 전문" },
  { id: "에스테틱 / 피부", label: "에스테틱 / 피부", desc: "피부 관리, 윤곽 리프팅, 체형" },
  { id: "속눈썹 & 왁싱", label: "속눈썹 & 왁싱", desc: "속눈썹 펌, 연장, 브로우 왁싱" },
  { id: "바버샵", label: "바버샵", desc: "남성 전문 페이드 컷, 쉐이빙" },
  { id: "기타 뷰티샵", label: "기타 뷰티샵", desc: "메이크업, 토탈 뷰티케어 등" },
];

const CATEGORY_SUGGESTIONS: Record<string, string[]> = {
  네일아트: ["손 젤", "발 패디", "케어 & 쏙오프", "이달의 아트", "기타"],
  헤어살롱: ["커트", "펌 & 매직", "염색 & 클리닉", "두피 스케일링", "기타"],
  "에스테틱 / 피부": ["페이스 케어", "바디 관리", "왁싱", "모공/필링", "기타"],
  "속눈썹 & 왁싱": ["속눈썹", "페이스 왁싱", "바디 왁싱", "브로우/기타"],
  바버샵: ["커트 & 쉐이빙", "펌 & 다운펌", "기타"],
  "기타 뷰티샵": ["기본 시술", "스페셜 케어", "추가 옵션"],
};

const EVENT_TEMPLATES = [
  {
    badge: "이달의 스페셜 혜택",
    title: "✨ 10월 첫 방문 10,000원 즉시 할인 & 영양 오일 증정",
    desc: "체크온 전용 링크로 첫 예약 시 전 시술 10,000원 즉시 할인과 함께 시술 맞춤형 프리미엄 영양 오일을 무료로 증정해 드립니다.",
  },
  {
    badge: "타임 특가 할인",
    title: "🔥 평일 낮 타임(12시~16시) 전 시술 10% 추가 할인",
    desc: "여유로운 평일 오후 시간대 예약 고객님께 10% 특별 할인 혜택이 자동 적용됩니다.",
  },
  {
    badge: "지인 추천 이벤트",
    title: "🎁 지인 소개 시 영양 앰플 무료 케어 & 5,000원 적립",
    desc: "소개받고 오신 분과 추천해 주신 단골 고객님 모두에게 시술 시 영양 앰플을 무료로 서비스해 드립니다.",
  },
];

export default function RegisterShopPage() {
  const router = useRouter();
  const { user, loading, isTesterApproved, isMaster } = useAuth();
  const { updateShop } = useShopProfile(user?.uid);

  // Authentication Guard: Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      router.push("/login?redirect=/register-shop");
    }
  }, [loading, user, router]);

  // Wizard Step: 1 (기본정보), 2 (메뉴&가격), 3 (규칙&링크), 4 (완료)
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Basic Info, Image & Monthly Event
  const [name, setName] = useState("");
  const [category, setCategory] = useState("네일아트");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [bio, setBio] = useState("");
  const [selectedImage, setSelectedImage] = useState<string>(SAMPLE_STORE_IMAGES[0]?.url || "");
  const [customImage, setCustomImage] = useState<string | null>(null);

  // 이달의 스페셜 이벤트 / 프로모션 등록
  const [hasEvent, setHasEvent] = useState(true);
  const [eventBadge, setEventBadge] = useState(EVENT_TEMPLATES[0].badge);
  const [eventTitle, setEventTitle] = useState(EVENT_TEMPLATES[0].title);
  const [eventDescription, setEventDescription] = useState(EVENT_TEMPLATES[0].desc);

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("사진 파일 크기는 최대 5MB까지 가능합니다.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setCustomImage(dataUrl);
        setSelectedImage(dataUrl);
        toast.success("내 매장 사진이 성공적으로 적용되었습니다!");
      }
    };
    reader.readAsDataURL(file);
  };

  // Step 2: Menu Items & Pricing with Category management
  const [menuItems, setMenuItems] = useState<ShopMenuItem[]>(
    CATEGORY_MENU_PRESETS["네일아트"] || [],
  );
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("전체");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isAddingCategory, setIsAddingCategory] = useState(false);

  // Step 3: Operating Hours, Deposit & Unique Slug
  const [openTime, setOpenTime] = useState("10:00");
  const [closeTime, setCloseTime] = useState("20:00");
  const [breakTime, setBreakTime] = useState("13:00 ~ 14:00");
  const [depositEnabled, setDepositEnabled] = useState(true);
  const [depositAmount, setDepositAmount] = useState("20,000");
  const [depositAccount, setDepositAccount] = useState("카카오뱅크 3333-12-3456789 (체크온)");
  const [slug, setSlug] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  // When category changes, auto-suggest preset menu
  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    if (CATEGORY_MENU_PRESETS[newCat]) {
      setMenuItems(CATEGORY_MENU_PRESETS[newCat] || []);
      setSelectedCategoryFilter("전체");
    }
  };

  // Add new menu item
  const handleAddMenuItem = (targetCategory?: string) => {
    const currentCats = Array.from(new Set(menuItems.map((m) => m.category || "기본 시술"))).filter(
      Boolean,
    );
    const assignedCat =
      targetCategory ||
      (selectedCategoryFilter !== "전체" ? selectedCategoryFilter : currentCats[0] || "기본 시술");

    const newItem: ShopMenuItem = {
      id: `custom-menu-${Date.now()}`,
      name: "",
      price: 30000,
      durationMinutes: 60,
      description: "",
      category: assignedCat,
    };
    setMenuItems((prev) => [...prev, newItem]);
    toast.success(`'${assignedCat}' 카테고리에 새 시술이 추가되었습니다.`);
  };

  // Add new category
  const handleCreateNewCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      toast.error("추가할 카테고리명을 입력해 주세요.");
      return;
    }
    handleAddMenuItem(trimmed);
    setSelectedCategoryFilter(trimmed);
    setNewCategoryName("");
    setIsAddingCategory(false);
  };

  // Remove menu item
  const handleRemoveMenuItem = (id: string) => {
    if (menuItems.length <= 1) {
      toast.error("최소 1개 이상의 시술 메뉴가 필요합니다.");
      return;
    }
    setMenuItems((prev) => prev.filter((m) => m.id !== id));
  };

  // Update menu item
  const handleUpdateMenuItem = (id: string, field: keyof ShopMenuItem, value: string | number) => {
    setMenuItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  // Auto-fill slug from name if empty
  const handleNameBlur = () => {
    if (!slug && name.trim()) {
      const candidate = name
        .toLowerCase()
        .replace(/[^a-zA-Z0-9가-힣]/g, "-")
        .replace(/-+/g, "-");
      const sanitized = sanitizeShopSlug(candidate);
      if (sanitized) setSlug(sanitized);
    }
  };

  // Step Validation & Progression
  const handleNextStep1 = () => {
    if (!name.trim()) {
      toast.error("매장 상호명을 입력해 주세요.");
      return;
    }
    if (!address.trim()) {
      toast.error("매장 위치(주소)를 입력해 주세요.");
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleNextStep2 = () => {
    const hasEmpty = menuItems.some((m) => !m.name.trim() || m.price <= 0);
    if (hasEmpty) {
      toast.error("모든 시술의 이름과 올바른 가격을 입력해 주세요.");
      return;
    }
    // Auto suggest slug if empty
    if (!slug) {
      setSlug(sanitizeShopSlug(name) || `shop-${Math.floor(1000 + Math.random() * 9000)}`);
    }
    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCompleteRegistration = () => {
    const finalSlug = sanitizeShopSlug(slug) || `shop-${Math.floor(1000 + Math.random() * 9000)}`;
    const availability = checkSlugAvailability(finalSlug);
    if (!availability.available) {
      toast.error(availability.reason || "예약 링크 주소를 확인해 주세요.");
      return;
    }

    // Save to shop-store
    updateShop({
      name: name.trim(),
      slug: finalSlug,
      category,
      phone: phone.trim() || "02-1234-5678",
      address: address.trim(),
      hours: `${openTime} ~ ${closeTime} (마지막 접수 1시간 전)`,
      breakTime,
      bio:
        bio.trim() || `${name}에 오신 것을 환영합니다. 1:1 맞춤 예약제로 정성을 다해 시술합니다.`,
      imageUrl: selectedImage,
      menuItems,
      isRegistered: true,
      hasEvent,
      eventBadge: hasEvent ? eventBadge.trim() : undefined,
      eventTitle: hasEvent ? eventTitle.trim() : undefined,
      eventDescription: hasEvent ? eventDescription.trim() : undefined,
    });

    // Also persist deposit setting
    try {
      const depositPayload = JSON.stringify({
        enabled: depositEnabled,
        amount: depositAmount,
        target: "신규 고객",
        account: depositAccount,
        message: `안녕하세요, 고객님! 노쇼 방지를 위해 예약금 ${depositAmount}원 입금 확인 후 예약이 최종 확정됩니다.\n\n• 입금 계좌: ${depositAccount}\n\n입금 후 성함을 말씀해주시면 즉시 예약을 확정해 드리겠습니다.`,
      });
      localStorage.setItem("checkon_deposit_settings", depositPayload);
      if (user?.uid) {
        localStorage.setItem(`checkon_deposit_settings_${user.uid}`, depositPayload);
      }
    } catch {
      // ignore
    }

    setStep(4);
    window.scrollTo({ top: 0, behavior: "smooth" });
    toast.success("🎉 매장 등록이 성공적으로 완료되었습니다!");
  };

  const handleCopyLink = () => {
    const fullUrl = getShopBookingUrl(slug);
    navigator.clipboard.writeText(fullUrl);
    setCopiedLink(true);
    toast.success("내 매장 고유 예약 링크가 복사되었습니다!");
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F9FAFB] dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 font-sans transition-colors">
        <SiteHeader />
        <div className="flex flex-1 items-center justify-center py-28">
          <div className="flex flex-col items-center gap-3">
            <span className="h-8 w-8 animate-spin rounded-full border-3 border-[#10B981] border-t-transparent" />
            <p className="text-xs text-subtle font-medium">매장 등록 권한 확인 중...</p>
          </div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Beta Tester Guard: Only approved testers or master can register a shop
  if (!isTesterApproved && !isMaster) {
    return (
      <div className="min-h-screen bg-stone-50 dark:bg-[#09090b] flex flex-col transition-colors">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-zinc-900 rounded-3xl p-8 border border-stone-200 dark:border-zinc-800 shadow-xl text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto text-2xl font-bold shadow-inner">
              ⏳
            </div>
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                베타 테스터 승인 대기
              </span>
              <h1 className="text-xl font-bold text-stone-900 dark:text-white mt-2">
                매장 등록 권한 안내
              </h1>
              <p className="text-sm text-stone-600 dark:text-zinc-400 leading-relaxed">
                현재 체크온은 승인된 베타 테스터 대표님에 한하여 실매장 등록 및 실시간 연동을
                지원하고 있습니다.
                <br />
                승인 전까지는 관리자 대시보드에서 체크온의 기능 예시를 자유롭게 둘러보실 수
                있습니다.
              </p>
            </div>

            <div className="pt-2">
              <Link
                href="/admin"
                className="inline-flex items-center justify-center w-full py-3.5 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-900 font-semibold text-sm transition text-center shadow-sm"
              >
                관리자 대시보드로 이동
              </Link>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 flex flex-col font-sans transition-colors">
      <SiteHeader />

      <main className="flex-1 py-10 sm:py-14 px-4 sm:px-6">
        <div className="mx-auto max-w-3xl">
          {/* Header Title & Wizard Stepper */}
          <div className="text-center space-y-3 mb-8">
            {user && (
              <div className="flex items-center justify-center gap-2 text-xs text-subtle">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>
                  사업자 계정:{" "}
                  <strong className="text-foreground font-semibold">
                    {user.email || user.name || "인증된 사업자"}
                  </strong>
                </span>
              </div>
            )}

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111] dark:text-white">
              {step === 4
                ? "매장 등록이 완료되었습니다!"
                : "원장님의 매장을 등록하고 AI 예약을 시작하세요"}
            </h1>
            <p className="text-xs sm:text-sm text-[#6B7280] dark:text-zinc-400 max-w-lg mx-auto">
              매장 정보를 등록하면 즉시 인스타그램과 카카오톡에 연동할 수 있는 고유 예약 링크와
              관리자 대시보드가 발급됩니다.
            </p>
          </div>

          {/* Stepper Progress Bar (Step 1 ~ 3) */}
          {step < 4 && (
            <div className="mb-8">
              <div className="flex items-center justify-between text-xs font-bold text-[#6B7280] dark:text-zinc-400 mb-2">
                <span className={step >= 1 ? "text-emerald-600 dark:text-emerald-400" : ""}>
                  1. 매장 기본정보
                </span>
                <span className={step >= 2 ? "text-emerald-600 dark:text-emerald-400" : ""}>
                  2. 시술 메뉴 & 가격
                </span>
                <span className={step >= 3 ? "text-emerald-600 dark:text-emerald-400" : ""}>
                  3. 예약 규칙 & 고유 링크
                </span>
              </div>
              <div className="h-2 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300 ease-out"
                  style={{ width: `${(step / 3) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* ================= STEP 1: 매장 기본정보 & 사진 ================= */}
          {step === 1 && (
            <div className="rounded-2xl border border-border/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 shadow-xs space-y-6 animate-in fade-in duration-200">
              <div className="border-b border-border/60 dark:border-zinc-800 pb-4">
                <h2 className="text-lg font-bold text-[#111111] dark:text-white flex items-center gap-2">
                  <Store className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <span>1단계: 매장 기본 정보 및 대표 사진</span>
                </h2>
                <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1">
                  고객에게 표시될 매장 이름과 위치, 업종을 알려주세요.
                </p>
              </div>

              {/* 업종 카테고리 선택 */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#111111] dark:text-zinc-200">
                  업종 카테고리 <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {CATEGORIES.map((cat) => {
                    const isSelected = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleCategoryChange(cat.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-300 ring-2 ring-emerald-500/20"
                            : "border-zinc-200 dark:border-zinc-700 bg-zinc-50/40 dark:bg-zinc-800/40 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300"
                        }`}
                      >
                        <p className="text-xs font-bold">{cat.label}</p>
                        <p className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400 mt-0.5 line-clamp-1">
                          {cat.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 매장 상호명 */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#111111] dark:text-zinc-200 flex items-center justify-between">
                  <span>
                    매장 상호명 <span className="text-rose-500">*</span>
                  </span>
                  <span className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400 font-normal">
                    예약 화면 및 영수증에 표시됩니다
                  </span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={handleNameBlur}
                  placeholder="예: 살롱 드 봄 한남점, 모모네일 신사본점"
                  className="w-full h-11 px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 text-sm font-semibold text-[#111111] dark:text-white placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-800 focus:outline-none transition-all"
                />
              </div>

              {/* 매장 대표 사진 선택 & 직접 사진 파일 업로드 */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                  <label className="text-xs font-bold text-[#111111] dark:text-zinc-200">
                    매장 대표 이미지
                  </label>
                  <span className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400">
                    내 매장 사진을 직접 올리거나 추천 템플릿에서 선택할 수 있습니다
                  </span>
                </div>

                {/* 내 사진 직접 파일 업로드 카드 */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl border border-dashed border-emerald-500/50 bg-emerald-50/40 dark:bg-emerald-950/20">
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition-all active:scale-95 shadow-xs">
                      <Upload className="h-4 w-4" />
                      <span>내 사진 파일 올리기</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileUpload}
                        className="hidden"
                      />
                    </label>
                    <span className="text-xs text-[#6B7280] dark:text-zinc-400">
                      스마트폰/PC 사진 (JPG, PNG, WEBP 최대 5MB)
                    </span>
                  </div>

                  {customImage && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                        <Check className="h-3.5 w-3.5" /> 내 사진 업로드됨
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomImage(null);
                          setSelectedImage(SAMPLE_STORE_IMAGES[0]?.url || "");
                        }}
                        className="text-xs text-rose-500 hover:underline cursor-pointer"
                      >
                        사진 취소
                      </button>
                    </div>
                  )}
                </div>

                {/* 사진 갤러리 그리드: 직접 올린 사진 + 기본 템플릿 프리셋 */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {/* 직접 올린 사진이 있을 때 첫 번째에 강조 표시 */}
                  {customImage && (
                    <button
                      type="button"
                      onClick={() => setSelectedImage(customImage)}
                      className={`relative rounded-xl overflow-hidden border-2 transition-all cursor-pointer aspect-4/3 group ${
                        selectedImage === customImage
                          ? "border-emerald-500 ring-2 ring-emerald-500/30 scale-102"
                          : "border-transparent opacity-80 hover:opacity-100 hover:border-zinc-300"
                      }`}
                    >
                      <img
                        src={customImage}
                        alt="내 매장 직접 올린 사진"
                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-2">
                        <span className="text-[0.6875rem] font-bold text-emerald-300 leading-tight">
                          ⭐ 내가 올린 사진
                        </span>
                      </div>
                      {selectedImage === customImage && (
                        <div className="absolute top-1.5 right-1.5 bg-emerald-500 text-white rounded-full p-0.5 shadow-sm">
                          <Check className="h-3 w-3" />
                        </div>
                      )}
                    </button>
                  )}

                  {/* 추천 템플릿 프리셋 4종 */}
                  {SAMPLE_STORE_IMAGES.map((img) => {
                    const isSelected = selectedImage === img.url;
                    return (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setSelectedImage(img.url)}
                        className={`relative rounded-xl overflow-hidden border-2 transition-all cursor-pointer aspect-4/3 group ${
                          isSelected
                            ? "border-emerald-500 ring-2 ring-emerald-500/30 scale-102"
                            : "border-transparent opacity-80 hover:opacity-100 hover:border-zinc-300"
                        }`}
                      >
                        <img
                          src={img.url}
                          alt={img.label}
                          className="w-full h-full object-cover transition-transform group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-2">
                          <span className="text-[0.625rem] font-bold text-white leading-tight">
                            {img.label}
                          </span>
                        </div>
                        {isSelected && (
                          <div className="absolute top-1.5 right-1.5 bg-emerald-500 text-white rounded-full p-0.5 shadow-sm">
                            <Check className="h-3 w-3" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 매장 위치 & 연락처 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#111111] dark:text-zinc-200 flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-emerald-600" />
                    <span>
                      매장 주소 / 위치 <span className="text-rose-500">*</span>
                    </span>
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="예: 서울 강남구 신사동 540-1 2층 (신사역 8번출구 도보 3분)"
                    className="w-full h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 text-xs font-medium text-[#111111] dark:text-white placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-800 focus:outline-none transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#111111] dark:text-zinc-200 flex items-center gap-1">
                    <Phone className="h-3 w-3 text-emerald-600" />
                    <span>매장 대표 연락처</span>
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="예: 02-540-1234 또는 010-1234-5678"
                    className="w-full h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 text-xs font-medium text-[#111111] dark:text-white placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-800 focus:outline-none transition-all"
                  />
                </div>
              </div>

              {/* 매장 한 줄 소개 */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#111111] dark:text-zinc-200 flex items-center justify-between">
                  <span>매장 소개 및 고객 안내</span>
                  <span className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400 font-normal">
                    {bio.length}/150자
                  </span>
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={150}
                  rows={2}
                  placeholder="예: 1:1 맞춤 예약제로 운영되며, 예약 슬롯 단위로 여유 있고 꼼꼼하게 시술해 드립니다."
                  className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 p-3 text-xs text-[#111111] dark:text-white placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white dark:focus:bg-zinc-800 focus:outline-none transition-all resize-none leading-relaxed"
                />
              </div>

              {/* 이달의 스페셜 이벤트 / 프로모션 등록 (선택) */}
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-950/20 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-2xs">
                      <Gift className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-xs sm:text-sm font-bold text-[#111111] dark:text-white flex items-center gap-1.5">
                        <span>🎁 이달의 스페셜 이벤트 등록</span>
                        <span className="text-[0.625rem] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 rounded-full">
                          고객 예약화면 배너 노출
                        </span>
                      </h3>
                      <p className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400">
                        첫 방문 할인 또는 이달의 프로모션을 설정하면 고객 예약률이 급상승합니다.
                      </p>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasEvent}
                      onChange={(e) => setHasEvent(e.target.checked)}
                      className="size-4 rounded accent-[#10B981] cursor-pointer"
                    />
                    <span>이벤트 노출</span>
                  </label>
                </div>

                {hasEvent && (
                  <div className="space-y-3 pt-2 border-t border-emerald-200/60 dark:border-emerald-800/40">
                    {/* 추천 이벤트 템플릿 칩 */}
                    <div className="space-y-1.5">
                      <span className="text-[0.6875rem] font-bold text-zinc-600 dark:text-zinc-400">
                        추천 이벤트 문구 바로 적용:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {EVENT_TEMPLATES.map((tmpl, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setEventBadge(tmpl.badge);
                              setEventTitle(tmpl.title);
                              setEventDescription(tmpl.desc);
                              toast.success(`'${tmpl.badge}' 문구가 적용되었습니다.`);
                            }}
                            className="rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-zinc-800 px-2.5 py-1 text-[0.6875rem] font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors cursor-pointer"
                          >
                            {tmpl.badge}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 이벤트 뱃지 & 제목 */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[0.6875rem] font-bold text-zinc-700 dark:text-zinc-300">
                          이벤트 라벨 뱃지
                        </label>
                        <input
                          type="text"
                          value={eventBadge}
                          onChange={(e) => setEventBadge(e.target.value)}
                          placeholder="예: 이달의 스페셜 혜택"
                          className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[0.6875rem] font-bold text-zinc-700 dark:text-zinc-300">
                          이벤트 제목
                        </label>
                        <input
                          type="text"
                          value={eventTitle}
                          onChange={(e) => setEventTitle(e.target.value)}
                          placeholder="예: ✨ 10월 첫 방문 10,000원 즉시 할인 & 영양 오일 증정"
                          className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-bold text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    {/* 이벤트 상세 설명 */}
                    <div className="space-y-1">
                      <label className="text-[0.6875rem] font-bold text-zinc-700 dark:text-zinc-300">
                        이벤트 혜택 상세 안내
                      </label>
                      <input
                        type="text"
                        value={eventDescription}
                        onChange={(e) => setEventDescription(e.target.value)}
                        placeholder="예: 체크온 링크로 첫 예약 시 전 시술 10,000원 즉시 할인과 함께 시술 맞춤형 프리미엄 영양 오일을 무료로 증정해 드립니다."
                        className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextStep1}
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 text-sm font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
                >
                  <span>다음: 시술 메뉴 & 가격 등록</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP 2: 시술 메뉴 & 가격 (카테고리별 분류) ================= */}
          {step === 2 && (
            <div className="rounded-2xl border border-border/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 shadow-xs space-y-6 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/60 dark:border-zinc-800 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#111111] dark:text-white flex items-center gap-2">
                    <Tag className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <span>2단계: 시술 카테고리 & 가격 등록</span>
                  </h2>
                  <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1">
                    페이스, 바디, 왁싱 등 업종별 카테고리를 자유롭게 분류하고 시술 항목을
                    등록하세요.
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setIsAddingCategory((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-xs font-bold px-3 py-2 text-emerald-700 dark:text-emerald-400 transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>새 카테고리 추가</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddMenuItem()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-2 transition-colors cursor-pointer shadow-2xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>새 시술 추가</span>
                  </button>
                </div>
              </div>

              {/* 새 카테고리 생성 인라인 입력 폼 */}
              {isAddingCategory && (
                <div className="p-3.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/40 flex items-center gap-2 animate-in fade-in">
                  <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300 shrink-0">
                    새 카테고리명:
                  </span>
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="예: 왁싱, 바디 관리, 두피 스케일링"
                    className="flex-1 h-9 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-bold focus:outline-none focus:border-emerald-500"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleCreateNewCategory();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleCreateNewCategory}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    추가
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingCategory(false)}
                    className="px-2.5 py-2 text-xs text-zinc-500 hover:text-zinc-700 cursor-pointer"
                  >
                    취소
                  </button>
                </div>
              )}

              {/* 카테고리 필터 탭 & 추천 칩 */}
              {(() => {
                const currentCats = [
                  "전체",
                  ...Array.from(new Set(menuItems.map((m) => m.category || "기본 시술"))).filter(
                    Boolean,
                  ),
                ];
                const suggestedCats = (CATEGORY_SUGGESTIONS[category] || []).filter(
                  (c) => !currentCats.includes(c),
                );

                return (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                      {currentCats.map((cat) => {
                        const count =
                          cat === "전체"
                            ? menuItems.length
                            : menuItems.filter((m) => (m.category || "기본 시술") === cat).length;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setSelectedCategoryFilter(cat)}
                            className={`group relative px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                              selectedCategoryFilter === cat
                                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-extrabold shadow-2xs"
                                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200"
                            }`}
                          >
                            <span>{cat}</span>
                            <span className="text-[0.625rem] opacity-80">({count})</span>
                            {selectedCategoryFilter === cat ? (
                              <span
                                className="nav-active-bar pointer-events-none absolute -bottom-0.5 left-1/2 h-[2.5px] rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 shadow-[0_0_8px_rgba(16,185,129,0.7)]"
                                aria-hidden="true"
                              />
                            ) : (
                              <span
                                className="pointer-events-none absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-[2px] w-0 rounded-full bg-emerald-500/40 opacity-0 transition-all duration-200 ease-out group-hover:w-3 group-hover:opacity-60"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {suggestedCats.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[0.6875rem] text-zinc-500 flex-wrap">
                        <span className="font-semibold text-zinc-600 dark:text-zinc-400">
                          {category} 추천 카테고리:
                        </span>
                        {suggestedCats.map((scat) => (
                          <button
                            key={scat}
                            type="button"
                            onClick={() => {
                              handleAddMenuItem(scat);
                              setSelectedCategoryFilter(scat);
                            }}
                            className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800/80 px-2 py-0.5 text-zinc-700 dark:text-zinc-300 hover:border-emerald-500 hover:text-emerald-600 transition-colors cursor-pointer"
                          >
                            + {scat}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 메뉴 목록 리스트 */}
              <div className="space-y-3">
                {menuItems
                  .filter(
                    (item) =>
                      selectedCategoryFilter === "전체" ||
                      (item.category || "기본 시술") === selectedCategoryFilter,
                  )
                  .map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/30 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200/50 dark:border-zinc-700/50 pb-2">
                        {/* 카테고리 인풋 / 배지 */}
                        <div className="flex items-center gap-2">
                          <Tag className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                            분류 카테고리:
                          </span>
                          <input
                            type="text"
                            value={item.category || "기본 시술"}
                            onChange={(e) =>
                              handleUpdateMenuItem(item.id, "category", e.target.value)
                            }
                            placeholder="카테고리명 (예: 페이스 케어, 바디, 왁싱)"
                            className="h-7 px-2.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-bold text-emerald-800 dark:text-emerald-300 focus:outline-none focus:border-emerald-500"
                          />
                        </div>

                        {menuItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMenuItem(item.id)}
                            className="text-zinc-400 hover:text-rose-500 transition-colors p-1 self-end sm:self-auto"
                            title="시술 삭제"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {/* 시술명 */}
                        <div className="sm:col-span-1 space-y-1">
                          <label className="text-[0.6875rem] font-bold text-zinc-600 dark:text-zinc-300">
                            시술명
                          </label>
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => handleUpdateMenuItem(item.id, "name", e.target.value)}
                            placeholder="예: 기본 젤네일, 물광 리프팅"
                            className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                          />
                        </div>

                        {/* 시술 가격 */}
                        <div className="space-y-1">
                          <label className="text-[0.6875rem] font-bold text-zinc-600 dark:text-zinc-300">
                            시술 가격 (원)
                          </label>
                          <input
                            type="number"
                            step={1000}
                            value={item.price}
                            onChange={(e) =>
                              handleUpdateMenuItem(item.id, "price", Number(e.target.value))
                            }
                            placeholder="50000"
                            className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                          />
                        </div>

                        {/* 소요 시간 */}
                        <div className="space-y-1">
                          <label className="text-[0.6875rem] font-bold text-zinc-600 dark:text-zinc-300">
                            시술 소요 시간 (분)
                          </label>
                          <select
                            value={item.durationMinutes}
                            onChange={(e) =>
                              handleUpdateMenuItem(
                                item.id,
                                "durationMinutes",
                                Number(e.target.value),
                              )
                            }
                            className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                          >
                            <option value={20}>20분</option>
                            <option value={30}>30분</option>
                            <option value={40}>40분</option>
                            <option value={50}>50분</option>
                            <option value={60}>60분 (1시간)</option>
                            <option value={80}>80분</option>
                            <option value={90}>90분 (1시간 30분)</option>
                            <option value={120}>120분 (2시간)</option>
                            <option value={150}>150분 (2시간 30분)</option>
                          </select>
                        </div>
                      </div>

                      {/* 시술 간단 설명 */}
                      <div className="space-y-1">
                        <label className="text-[0.6875rem] font-medium text-zinc-500 dark:text-zinc-400">
                          간단 설명 (고객에게 어필할 특징)
                        </label>
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) =>
                            handleUpdateMenuItem(item.id, "description", e.target.value)
                          }
                          placeholder="예: 컬러 2회 도포 + 큐티클 오버레이 케어 포함"
                          className="w-full h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs text-zinc-700 dark:text-zinc-200 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
              </div>

              <div className="pt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>이전 단계</span>
                </button>

                <button
                  type="button"
                  onClick={handleNextStep2}
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 text-sm font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
                >
                  <span>다음: 운영 규칙 & 고유 링크 발급</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP 3: 운영시간, 노쇼 예약금 & 고유 링크 ================= */}
          {step === 3 &&
            (() => {
              const slugCheck = checkSlugAvailability(slug);

              return (
                <div className="rounded-2xl border border-border/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 shadow-xs space-y-6 animate-in fade-in duration-200">
                  <div className="border-b border-border/60 dark:border-zinc-800 pb-4">
                    <h2 className="text-lg font-bold text-[#111111] dark:text-white flex items-center gap-2">
                      <Clock className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      <span>3단계: 운영 시간 & 고유 예약 링크 발급</span>
                    </h2>
                    <p className="text-xs text-[#6B7280] dark:text-zinc-400 mt-1">
                      고객에게 공유할 단독 예약 링크 주소와 노쇼 방지 예약금을 설정합니다.
                    </p>
                  </div>

                  {/* 고유 예약 링크 슬러그 & 실시간 중복 체크 */}
                  <div className="space-y-3 p-4 rounded-xl border border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-emerald-950 dark:text-emerald-300">
                        내 매장 전용 고유 예약 링크 주소 (영문 슬러그){" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[0.6875rem] font-mono text-emerald-700 dark:text-emerald-400">
                        https://checkon.kr/{slug || "salon-bom"}
                      </span>
                    </div>

                    <div className="flex items-center rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs">
                      <span className="px-3.5 py-2.5 text-xs font-mono font-bold text-zinc-400 dark:text-zinc-500 bg-zinc-100 dark:bg-zinc-800 border-r border-zinc-200 dark:border-zinc-700 select-none">
                        checkon.kr/
                      </span>
                      <input
                        type="text"
                        value={slug}
                        onChange={(e) => setSlug(sanitizeShopSlug(e.target.value))}
                        placeholder="salon-bom"
                        className="flex-1 h-10 px-3 text-sm font-mono font-bold text-emerald-700 dark:text-emerald-400 bg-transparent focus:outline-none"
                      />
                    </div>

                    {/* 실시간 슬러그 중복/예약어 검사 배지 */}
                    {slug && (
                      <div>
                        {slugCheck.available ? (
                          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-900/50 px-3 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            <span>✓ 사용 가능한 멋진 예약 주소입니다! (checkon.kr/{slug})</span>
                          </div>
                        ) : (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold text-amber-900 dark:text-amber-200 bg-amber-100/80 dark:bg-amber-950/60 p-3 rounded-lg border border-amber-300 dark:border-amber-800">
                            <div className="flex items-center gap-1.5">
                              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                              <span>{slugCheck.reason}</span>
                            </div>
                            {slugCheck.suggestion && (
                              <button
                                type="button"
                                onClick={() => setSlug(slugCheck.suggestion!)}
                                className="px-2.5 py-1 rounded bg-amber-200 hover:bg-amber-300 dark:bg-amber-800 text-amber-950 dark:text-amber-100 text-xs font-extrabold transition-colors cursor-pointer self-start sm:self-auto shrink-0 shadow-2xs"
                              >
                                추천: &apos;{slugCheck.suggestion}&apos; 로 변경 →
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 카카오톡 링크 공유 미리보기 (OG 카드) */}
                    <div className="space-y-2 pt-3 border-t border-emerald-200/50 dark:border-emerald-800/40">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                          <Share2 className="h-3.5 w-3.5 text-emerald-600" />
                          <span>카카오톡 링크 공유 미리보기 (OG 카드)</span>
                        </span>
                        <span className="text-[0.625rem] text-zinc-500 dark:text-zinc-400">
                          카톡 공유 시 고객에게 뜨는 신뢰도 200% 카드
                        </span>
                      </div>

                      <div className="rounded-2xl bg-[#FEE500]/15 dark:bg-zinc-800/60 border border-[#FEE500]/40 dark:border-zinc-700/60 p-4 max-w-sm">
                        <div className="rounded-xl overflow-hidden bg-white dark:bg-zinc-900 shadow-sm border border-zinc-200/80 dark:border-zinc-800">
                          <div className="h-28 w-full bg-zinc-200 dark:bg-zinc-800 relative overflow-hidden">
                            <img
                              src={selectedImage}
                              alt={name || "매장 대표 이미지"}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-xs text-white text-[0.625rem] px-2 py-0.5 rounded-full font-bold">
                              체크온 24H
                            </div>
                          </div>
                          <div className="p-3 space-y-1">
                            <p className="text-xs font-extrabold text-[#111111] dark:text-white truncate">
                              [{name || "내 매장"}] 24시간 실시간 AI 예약하기
                            </p>
                            <p className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400 line-clamp-2">
                              {bio || "1:1 맞춤 예약제로 원장님이 직접 정성을 다해 시술합니다."}
                            </p>
                            <p className="text-[0.625rem] text-emerald-700 dark:text-emerald-400 font-mono font-semibold pt-0.5">
                              checkon.kr/{slug || "내매장"}
                            </p>
                          </div>
                        </div>
                        <p className="text-[0.625rem] text-[#4B5563] dark:text-zinc-400 mt-2 text-center">
                          * 고객에게 카톡 전송 시 위 카드와 함께 대표 사진이 미리보기로 표시됩니다.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 운영 시간 & 브레이크 타임 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[#111111] dark:text-zinc-200">
                        영업시간 (시작 ~ 종료)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={openTime}
                          onChange={(e) => setOpenTime(e.target.value)}
                          placeholder="10:00"
                          className="h-10 w-24 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 text-center text-xs font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
                        />
                        <span className="text-zinc-400">~</span>
                        <input
                          type="text"
                          value={closeTime}
                          onChange={(e) => setCloseTime(e.target.value)}
                          placeholder="20:00"
                          className="h-10 w-24 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 text-center text-xs font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[#111111] dark:text-zinc-200">
                        브레이크타임 (식사 및 방역)
                      </label>
                      <input
                        type="text"
                        value={breakTime}
                        onChange={(e) => setBreakTime(e.target.value)}
                        placeholder="13:00 ~ 14:00"
                        className="w-full h-10 px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/50 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* 노쇼 방지 예약금 안내 */}
                  <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4 text-emerald-600" />
                        <span className="text-xs font-bold text-[#111111] dark:text-white">
                          노쇼 방지 예약금 적용
                        </span>
                      </div>
                      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={depositEnabled}
                          onChange={(e) => setDepositEnabled(e.target.checked)}
                          className="size-4 rounded accent-[#10B981] cursor-pointer"
                        />
                        <span>예약금 사용</span>
                      </label>
                    </div>

                    {depositEnabled && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        <div className="space-y-1">
                          <label className="text-[0.6875rem] font-medium text-zinc-500">
                            예약금 금액
                          </label>
                          <input
                            type="text"
                            value={depositAmount}
                            onChange={(e) => setDepositAmount(e.target.value)}
                            placeholder="20,000"
                            className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[0.6875rem] font-medium text-zinc-500">
                            입금 안내 계좌
                          </label>
                          <input
                            type="text"
                            value={depositAccount}
                            onChange={(e) => setDepositAccount(e.target.value)}
                            placeholder="카카오뱅크 3333-12-3456789 (체크온)"
                            className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>이전 단계</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCompleteRegistration}
                      className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white px-7 py-3.5 text-sm font-extrabold shadow-md transition-all active:scale-95 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>내 매장 등록 완료하기</span>
                    </button>
                  </div>
                </div>
              );
            })()}

          {/* ================= STEP 4: 등록 완료 축하 & 링크 발급 화면 ================= */}
          {step === 4 && (
            <div className="rounded-3xl border border-emerald-500/30 bg-white dark:bg-zinc-900 p-8 sm:p-10 shadow-lg text-center space-y-6 animate-in zoom-in-95 duration-300">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-8 ring-emerald-500/10">
                <CheckCircle2 className="h-8 w-8" />
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                  Shop Activated
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111111] dark:text-white">
                  축하합니다! &apos;{name}&apos; 매장이 활성화되었습니다
                </h2>
                <p className="text-xs sm:text-sm text-[#6B7280] dark:text-zinc-400 max-w-md mx-auto">
                  이제 등록된 매장 정보를 기반으로 고객용 고유 예약 링크가 생성되었으며, 관리자
                  페이지에서 예약과 고객을 관리할 수 있습니다.
                </p>
              </div>

              {/* 고유 예약 링크 발급 카드 */}
              <div className="mx-auto max-w-md rounded-2xl border border-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/20 p-5 text-left space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-950 dark:text-emerald-300">
                    내 매장 고객 예약 링크
                  </span>
                  <span className="text-[0.625rem] font-bold text-emerald-600 dark:text-emerald-400 bg-white dark:bg-zinc-900 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                    24시간 AI 연동 완료
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-zinc-900 p-3 border border-emerald-300/60 dark:border-emerald-800/60 shadow-2xs">
                  <span className="truncate font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400">
                    checkon.kr/{slug}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-bold shrink-0 transition-all active:scale-95 cursor-pointer"
                  >
                    {copiedLink ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedLink ? "복사됨" : "링크 복사"}</span>
                  </button>
                </div>

                <p className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400">
                  인스타그램 프로필 바이오나 카카오톡 링크에 붙여넣어 고객 예약을 시작하세요!
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => router.push("/admin")}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#111111] dark:bg-white text-white dark:text-zinc-900 px-8 py-3.5 text-sm font-bold shadow-md hover:bg-black dark:hover:bg-zinc-100 transition-all active:scale-95 cursor-pointer"
                >
                  <span>내 매장 관리자 페이지로 이동하기</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <Link
                  href={`/${slug}`}
                  target="_blank"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-emerald-500 px-6 py-3.5 text-sm font-semibold text-zinc-800 dark:text-zinc-200 transition-colors shadow-2xs"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>고객 예약 화면 미리보기</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
