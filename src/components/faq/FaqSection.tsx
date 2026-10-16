"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  X,
  ChevronDown,
  Sparkles,
  ThumbsUp,
  MessageCircleQuestion,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  HelpCircle,
} from "lucide-react";
import { FAQ_DATA, FAQ_CATEGORIES, type FaqItem } from "./faq-data";
import { FaqInteractiveSimulator } from "./FaqInteractiveSimulator";

const QUICK_SEARCH_TAGS = [
  { label: "1인샵", query: "1인" },
  { label: "기존 프로그램 비교", query: "기존" },
  { label: "AI 비서 질문", query: "질문" },
  { label: "매장 규칙", query: "규칙" },
  { label: "임의할인 방지", query: "할인" },
  { label: "네이버 연동", query: "네이버" },
];

export function FaqSection({ isStandalonePage = false }: { isStandalonePage?: boolean }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    "service-intro": true,
    "admin-ai-queries": true,
  });
  const [helpfulFeedback, setHelpfulFeedback] = useState<Record<string, "yes" | "more">>({});

  const filteredItems = useMemo(() => {
    return FAQ_DATA.filter((item) => {
      const matchCategory = selectedCategory === "all" || item.category === selectedCategory;
      if (!matchCategory) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const matchQ = item.q.toLowerCase().includes(q);
      const matchSummary = item.summary.toLowerCase().includes(q);
      const matchContent = item.content.some((c) => c.toLowerCase().includes(q));
      const matchBadge = item.badge.toLowerCase().includes(q);
      return matchQ || matchSummary || matchContent || matchBadge;
    });
  }, [selectedCategory, searchQuery]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleExpandAll = () => {
    const allOpen: Record<string, boolean> = {};
    filteredItems.forEach((it) => {
      allOpen[it.id] = true;
    });
    setOpenIds(allOpen);
  };

  const handleCollapseAll = () => {
    setOpenIds({});
  };

  const handleFeedback = (id: string, type: "yes" | "more") => {
    setHelpfulFeedback((prev) => ({
      ...prev,
      [id]: type,
    }));
  };

  const badgeToneStyles: Record<FaqItem["badgeTone"], string> = {
    emerald:
      "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/40 dark:text-emerald-400 dark:ring-emerald-500/20",
    blue: "bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-950/40 dark:text-blue-400 dark:ring-blue-500/20",
    amber:
      "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/40 dark:text-amber-400 dark:ring-amber-500/20",
    zinc: "bg-zinc-100 text-zinc-700 ring-zinc-500/20 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700",
  };

  return (
    <section className="relative overflow-hidden py-16 sm:py-24 transition-colors">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        {/* Header Block */}
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-3.5 py-1.5 text-xs font-semibold text-brand ring-1 ring-emerald-500/20">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
            </span>
            <span>CheckOn FAQ</span>
          </div>

          <h2 className="mt-5 text-2xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-foreground leading-[1.28] break-keep">
            원장님의 번거로운 응대는 줄이고,
            <br />
            <span className="text-brand">고객 응대부터 예약 관리까지</span> 더 편리하게.
          </h2>

          <p className="mt-4 text-sm sm:text-base text-subtle leading-relaxed break-keep">
            CheckOn 도입을 고민하는 원장님들이 자주 궁금해하는 내용을 정리했습니다.
          </p>
        </div>

        {/* Interactive Search & Filter Controls */}
        <div className="mt-10 sm:mt-12 space-y-4">
          {/* Search Input Box */}
          <div className="relative mx-auto max-w-2xl">
            <div className="relative flex items-center">
              <Search className="absolute left-4 h-4 w-4 text-subtle pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="궁금한 내용을 검색해보세요 (예: 1인샵, 관리자, 할인, 네이버, 예약...)"
                className="w-full rounded-2xl border border-border bg-white dark:bg-zinc-900 py-3.5 pl-11 pr-10 text-sm text-foreground placeholder:text-subtle/70 shadow-xs outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3.5 flex h-6 w-6 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-subtle hover:text-foreground cursor-pointer"
                  title="검색어 지우기"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Quick Search Tags */}
            <div className="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-xs text-subtle">
              <span className="text-[0.6875rem] font-medium mr-1 text-subtle">추천 키워드:</span>
              {QUICK_SEARCH_TAGS.map((tag) => (
                <button
                  key={tag.label}
                  type="button"
                  onClick={() => setSearchQuery(tag.query)}
                  className="rounded-full border border-border bg-card hover:bg-zinc-100 dark:hover:bg-zinc-800/80 px-2.5 py-0.5 text-[0.6875rem] transition-colors cursor-pointer"
                >
                  #{tag.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter Pills & Expand Toggle */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3">
            {/* Category Pills */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {FAQ_CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? "bg-foreground text-background shadow-xs font-semibold"
                        : "bg-white dark:bg-zinc-900 border border-border text-subtle hover:text-foreground hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[0.625rem] ${
                        isSelected
                          ? "bg-background text-foreground font-bold"
                          : "bg-zinc-100 dark:bg-zinc-800 text-subtle"
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Expand / Collapse Toggle Buttons */}
            <div className="flex items-center gap-2 text-xs text-subtle shrink-0">
              <span className="text-[0.6875rem] text-subtle">
                {filteredItems.length}개 질문 표시 중
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">|</span>
              <button
                type="button"
                onClick={handleExpandAll}
                className="hover:text-foreground cursor-pointer transition-colors"
              >
                모두 펼치기
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={handleCollapseAll}
                className="hover:text-foreground cursor-pointer transition-colors"
              >
                모두 접기
              </button>
            </div>
          </div>
        </div>

        {/* Empty Search Result State */}
        {filteredItems.length === 0 && (
          <div className="mt-12 rounded-2xl border border-dashed border-border p-12 text-center">
            <HelpCircle className="mx-auto h-8 w-8 text-subtle" />
            <p className="mt-3 text-base font-semibold text-foreground">
              검색 조건에 맞는 질문을 찾지 못했습니다.
            </p>
            <p className="mt-1 text-xs text-subtle">
              다른 검색어를 입력하시거나 카테고리 필터를 변경해보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
              }}
              className="mt-4 inline-flex items-center gap-1 rounded-full bg-foreground px-4 py-1.5 text-xs font-medium text-background hover:opacity-90 cursor-pointer"
            >
              전체 질문 보기
            </button>
          </div>
        )}

        {/* FAQ Accordion List */}
        <div className="mt-8 space-y-4">
          {filteredItems.map((item) => {
            const isOpen = !!openIds[item.id];
            const feedback = helpfulFeedback[item.id];

            return (
              <div
                key={item.id}
                className={`group rounded-2xl border transition-all duration-300 ${
                  isOpen
                    ? "border-brand/40 bg-white dark:bg-[#121215] shadow-sm ring-1 ring-brand/10"
                    : "border-border bg-white/70 dark:bg-[#121215]/60 hover:border-zinc-300 dark:hover:border-zinc-700 shadow-2xs"
                }`}
              >
                {/* Accordion Header / Trigger */}
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start justify-between gap-4 p-5 sm:p-6 text-left cursor-pointer"
                >
                  <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
                    {/* Index Number */}
                    <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 font-mono text-xs font-semibold text-subtle group-hover:text-foreground transition-colors">
                      {item.indexStr}
                    </span>

                    <div className="min-w-0 flex-1">
                      {/* Meta badges */}
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.6875rem] font-medium ring-1 ${badgeToneStyles[item.badgeTone]}`}
                        >
                          {item.badge}
                        </span>
                        <span className="text-[0.6875rem] text-subtle font-medium">
                          {item.categoryLabel}
                        </span>
                      </div>

                      {/* Question Text */}
                      <h3 className="text-base sm:text-lg font-bold text-foreground leading-snug break-keep group-hover:text-brand transition-colors">
                        {item.q}
                      </h3>

                      {/* Summary teaser when collapsed */}
                      {!isOpen && (
                        <p className="mt-1.5 text-xs text-subtle line-clamp-1 leading-relaxed">
                          {item.summary}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Toggle Arrow */}
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-subtle transition-transform duration-300 ${
                      isOpen ? "rotate-180 bg-brand/10 text-brand" : "group-hover:text-foreground"
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </div>
                </button>

                {/* Accordion Expanded Body */}
                {isOpen && (
                  <div className="border-t border-border/80 px-5 pb-6 pt-5 sm:px-6">
                    {/* Quick Highlight Box */}
                    <div className="flex items-start gap-2.5 rounded-xl border border-emerald-100 dark:border-emerald-950/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-3.5 mb-4 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
                      <Sparkles className="h-4 w-4 shrink-0 text-brand mt-0.5" />
                      <div>
                        <span className="font-semibold text-brand mr-1">핵심 요약:</span>
                        <span>{item.summary}</span>
                      </div>
                    </div>

                    {/* Paragraphs */}
                    <div className="space-y-3 text-sm leading-relaxed text-body break-keep">
                      {item.content.map((paragraph, pIdx) => (
                        <p key={pIdx}>{paragraph}</p>
                      ))}
                    </div>

                    {/* Interactive AI Query Simulator for Question 5 */}
                    {item.hasInteractiveSimulator && <FaqInteractiveSimulator />}

                    {/* Visual Safe Operation Diagram for Q7 & Q8 */}
                    {(item.id === "safety-discount" || item.id === "exception-handling") && (
                      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/30 p-3.5">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-4 w-4" />
                            AI 자동 진행 영역
                          </div>
                          <ul className="mt-2 space-y-1 text-xs text-subtle">
                            <li>• 등록된 정규 메뉴 및 가격 안내</li>
                            <li>• 영업 시간 및 비어있는 시간 슬롯 조율</li>
                            <li>• 표준 예약 규정 안내 및 예약 접수</li>
                          </ul>
                        </div>
                        <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-950/30 p-3.5">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                            <ShieldCheck className="h-4 w-4" />
                            원장님 확인 영역 (임의 결정 차단)
                          </div>
                          <ul className="mt-2 space-y-1 text-xs text-subtle">
                            <li>• 추가 할인 및 특별 단가 요청</li>
                            <li>• 등록되지 않은 시술 조건 문의</li>
                            <li>• 대화 전문과 사유를 정리해 즉시 알림 발송</li>
                          </ul>
                        </div>
                      </div>
                    )}

                    {/* Helpful Feedback Bar */}
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4 text-xs text-subtle">
                      <div className="flex items-center gap-2">
                        <span>이 답변이 도움이 되셨나요?</span>
                        {feedback ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-brand animate-fade-in">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            소중한 피드백 감사합니다!
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleFeedback(item.id, "yes")}
                              className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 text-body cursor-pointer transition-colors"
                            >
                              <ThumbsUp className="h-3 w-3 text-brand" />
                              도움돼요
                            </button>
                            <button
                              type="button"
                              onClick={() => handleFeedback(item.id, "more")}
                              className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 text-body cursor-pointer transition-colors"
                            >
                              <MessageCircleQuestion className="h-3 w-3" />
                              추가 문의 필요
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="text-[0.6875rem] text-subtle/80">
                        CheckOn 도입 안내 · 1:1 맞춤 상담 지원
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Conversion Action Cards */}
        <div className="mt-14 rounded-3xl border border-border bg-zinc-50/70 dark:bg-zinc-900/50 p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                Experience CheckOn
              </p>
              <h3 className="mt-1.5 text-xl sm:text-2xl font-bold text-foreground break-keep">
                직접 고객이 되어 대화해보거나,
                <br />
                사업자로 CheckOn을 시작하세요.
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-subtle leading-relaxed break-keep">
                실제 네일·속눈썹샵에서 고객과 AI가 어떻게 대화하고 일정을 조율하는지 1분 만에 체험할
                수 있습니다.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 md:justify-end">
              <Link
                href="/experience"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-brand-foreground shadow-xs hover:bg-emerald-600 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Sparkles className="h-4 w-4" />
                AI 고객 예약 체험하기
              </Link>
              <Link
                href="/login"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-white dark:bg-zinc-800 px-6 text-sm font-semibold text-foreground hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                사업자 로그인
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
