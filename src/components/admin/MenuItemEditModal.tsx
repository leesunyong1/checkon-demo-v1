"use client";

import { useState, useEffect } from "react";
import {
  X,
  Clock,
  DollarSign,
  Tag,
  Check,
  AlertCircle,
  EyeOff,
  Flame,
  FileText,
} from "lucide-react";
import { type ShopMenuItem } from "@/lib/shop-store";

interface MenuItemEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: Omit<ShopMenuItem, "id"> | ShopMenuItem) => void;
  initialItem?: ShopMenuItem | null;
  existingCategories?: string[];
}

const COMMON_DURATION_PRESETS = [
  { value: 30, label: "30분" },
  { value: 45, label: "45분" },
  { value: 60, label: "60분 (1시간)" },
  { value: 90, label: "90분 (1.5시간)" },
  { value: 120, label: "120분 (2시간)" },
  { value: 150, label: "150분 (2.5시간)" },
];

const DEFAULT_CATEGORIES = [
  "손 젤네일",
  "발 패디",
  "케어 & 영양",
  "아트 & 연장",
  "쏙오프 / 제거",
  "기본 시술",
];

export function MenuItemEditModal({
  isOpen,
  onClose,
  onSave,
  initialItem,
  existingCategories = [],
}: MenuItemEditModalProps) {
  const isEditing = !!initialItem?.id;

  const [name, setName] = useState("");
  const [category, setCategory] = useState("손 젤네일");
  const [customCategory, setCustomCategory] = useState("");
  const [price, setPrice] = useState<number>(50000);
  const [priceInput, setPriceInput] = useState<string>("50,000");
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [description, setDescription] = useState("");
  const [isSoldOut, setIsSoldOut] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [isPopular, setIsPopular] = useState(false);

  // Sync state whenever initialItem or isOpen changes
  useEffect(() => {
    if (!isOpen) return;

    if (initialItem) {
      setName(initialItem.name || "");
      const cat = initialItem.category || "손 젤네일";
      if (DEFAULT_CATEGORIES.includes(cat) || existingCategories.includes(cat)) {
        setCategory(cat);
        setCustomCategory("");
      } else {
        setCategory("direct");
        setCustomCategory(cat);
      }
      setPrice(initialItem.price || 0);
      setPriceInput((initialItem.price || 0).toLocaleString());
      setDurationMinutes(initialItem.durationMinutes || 60);
      setDescription(initialItem.description || "");
      setIsSoldOut(!!initialItem.isSoldOut);
      setIsHidden(!!initialItem.isHidden);
      setIsPopular(!!initialItem.isPopular);
    } else {
      setName("");
      setCategory("손 젤네일");
      setCustomCategory("");
      setPrice(50000);
      setPriceInput("50,000");
      setDurationMinutes(60);
      setDescription("");
      setIsSoldOut(false);
      setIsHidden(false);
      setIsPopular(false);
    }
  }, [isOpen, initialItem, existingCategories]);

  // Handle price input
  const handlePriceChange = (val: string) => {
    const rawNumber = val.replace(/[^0-9]/g, "");
    if (!rawNumber) {
      setPrice(0);
      setPriceInput("");
      return;
    }
    const num = parseInt(rawNumber, 10);
    setPrice(num);
    setPriceInput(num.toLocaleString());
  };

  const handleAddPrice = (delta: number) => {
    const next = Math.max(0, price + delta);
    setPrice(next);
    setPriceInput(next.toLocaleString());
  };

  // Submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const finalCategory = category === "direct" ? customCategory.trim() || "기본 시술" : category;

    const itemData = {
      ...(initialItem?.id ? { id: initialItem.id } : {}),
      name: name.trim(),
      category: finalCategory,
      price,
      durationMinutes: Math.max(15, durationMinutes),
      description: description.trim(),
      isSoldOut,
      isHidden,
      isPopular,
    };

    onSave(itemData as ShopMenuItem);
    onClose();
  };

  // Render check AFTER all hooks
  if (!isOpen) return null;

  const categoryOptions = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...existingCategories.filter(Boolean)]),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 px-4 py-3.5 sm:px-5 sm:py-4 bg-zinc-50/50 dark:bg-zinc-900/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
              <Tag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#111111] dark:text-white">
                {isEditing ? "시술 메뉴 수정" : "새 시술 메뉴 등록"}
              </h2>
              <p className="text-[0.6875rem] text-[#6B7280] dark:text-zinc-400 line-clamp-1">
                수정 즉시 고객 예약 화면 및 슬롯 계산 엔진에 0초 실시간 반영됩니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body - Scrollable */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
            {/* 1. Menu Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                <span>시술 메뉴명 *</span>
                <span className="text-[0.6875rem] text-zinc-400 font-normal">필수</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 이달의 아트 (10월 스페셜), 기본 손 젤"
                className="h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3.5 text-sm sm:text-xs font-bold text-foreground focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {/* 2. Category */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-emerald-600" />
                <span>카테고리 구분</span>
              </label>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                {categoryOptions.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      setCustomCategory("");
                    }}
                    className={`min-h-[32px] px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border active:scale-95 ${
                      category === cat
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs font-bold"
                        : "bg-zinc-50 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCategory("direct")}
                  className={`min-h-[32px] px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border active:scale-95 ${
                    category === "direct"
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs font-bold"
                      : "bg-zinc-50 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                  }`}
                >
                  + 직접 입력
                </button>
              </div>

              {category === "direct" && (
                <input
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="새 카테고리 이름 입력 (예: 웨딩 스페셜)"
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm sm:text-xs font-medium text-foreground focus:border-emerald-500 focus:outline-none"
                />
              )}
            </div>

            {/* 3. Duration & Price (2 Columns) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Duration */}
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-3.5 space-y-2">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    시술 시간(분) *
                  </span>
                  <span className="text-[0.6875rem] font-bold text-blue-600 dark:text-blue-400">
                    {durationMinutes}분 소요
                  </span>
                </label>

                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={15}
                    step={5}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10) || 60)}
                    className="h-10 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm sm:text-xs font-bold text-foreground focus:border-emerald-500 focus:outline-none"
                  />
                  <span className="text-xs font-bold text-zinc-500 shrink-0">분</span>
                </div>

                {/* Fast Duration Chips */}
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {COMMON_DURATION_PRESETS.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => setDurationMinutes(p.value)}
                      className={`min-h-[28px] text-xs sm:text-[0.625rem] px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer border active:scale-95 ${
                        durationMinutes === p.value
                          ? "bg-blue-600 text-white border-blue-600 font-bold"
                          : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                      }`}
                    >
                      {p.label.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price */}
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-3.5 space-y-2">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
                    시술 가격 *
                  </span>
                  <span className="text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-400">
                    {price.toLocaleString()}원
                  </span>
                </label>

                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={priceInput}
                    onChange={(e) => handlePriceChange(e.target.value)}
                    placeholder="예: 50,000"
                    className="h-10 w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-sm sm:text-xs font-bold text-foreground focus:border-emerald-500 focus:outline-none"
                  />
                  <span className="text-xs font-bold text-zinc-500 shrink-0">원</span>
                </div>

                {/* Fast Price Add Chips */}
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {[5000, 10000, 50000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleAddPrice(amt)}
                      className="min-h-[28px] text-xs sm:text-[0.625rem] px-2.5 py-1 rounded-md font-semibold bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 hover:border-emerald-500 hover:text-emerald-600 active:scale-95 transition-colors cursor-pointer"
                    >
                      +{amt.toLocaleString()}원
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4. Description */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-zinc-500" />
                <span>시술 상세 설명 (선택)</span>
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="예: 굳은살 정리 + 쉐입 + 컬러 2가지 무료 선택 + 탑젤 코팅"
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-3 text-xs text-foreground placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {/* 5. Toggles (Popular, Sold-Out, Hidden) */}
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3.5 space-y-2.5">
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 block">
                노출 & 판매 상태 제어
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {/* Popular */}
                <button
                  type="button"
                  onClick={() => setIsPopular(!isPopular)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                    isPopular
                      ? "border-amber-400 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 shadow-2xs"
                      : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Flame
                      className={`h-4 w-4 ${isPopular ? "text-amber-600" : "text-zinc-400"}`}
                    />
                    <span className="text-xs font-bold">인기/대표 시술</span>
                  </div>
                  {isPopular && <Check className="h-3.5 w-3.5 text-amber-600 shrink-0" />}
                </button>

                {/* Sold Out */}
                <button
                  type="button"
                  onClick={() => setIsSoldOut(!isSoldOut)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                    isSoldOut
                      ? "border-rose-400 bg-rose-50/80 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200 shadow-2xs"
                      : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <AlertCircle
                      className={`h-4 w-4 ${isSoldOut ? "text-rose-600" : "text-zinc-400"}`}
                    />
                    <span className="text-xs font-bold">품절 (예약 불가)</span>
                  </div>
                  {isSoldOut && <Check className="h-3.5 w-3.5 text-rose-600 shrink-0" />}
                </button>

                {/* Hidden */}
                <button
                  type="button"
                  onClick={() => setIsHidden(!isHidden)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                    isHidden
                      ? "border-zinc-500 bg-zinc-200/70 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-2xs"
                      : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <EyeOff
                      className={`h-4 w-4 ${isHidden ? "text-zinc-700 dark:text-zinc-300" : "text-zinc-400"}`}
                    />
                    <span className="text-xs font-bold">고객 숨김 (보관)</span>
                  </div>
                  {isHidden && (
                    <Check className="h-3.5 w-3.5 text-zinc-700 dark:text-zinc-300 shrink-0" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Sticky Bottom Action Buttons for Easy One-Thumb Submit on Mobile */}
          <div className="p-3.5 sm:px-6 sm:py-3.5 border-t border-zinc-100 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md sticky bottom-0 shrink-0 flex items-center justify-end gap-2 safe-area-bottom">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] flex-1 sm:flex-none rounded-xl border border-zinc-200 dark:border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 active:scale-95 transition-all cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="min-h-[44px] flex-[2] sm:flex-none rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-5 py-2 text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
            >
              {isEditing ? "수정 내용 저장 ✓" : "새 메뉴 등록 ✓"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
