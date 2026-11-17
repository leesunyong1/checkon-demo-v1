import {
  extractCoreReservationNote,
  cleanReservationTagsList,
  type Reservation,
} from "./demo-data";

export interface SpecialRequestItem {
  id: string;
  category: "soakoff" | "repair" | "art" | "caution" | "timing" | "deposit" | "custom";
  icon: string;
  title: string;
  detail: string;
  badgeClass: string;
  extraMinutes: number;
  extraPrice: number;
}

export interface ParsedSpecialRequest {
  hasSpecialRequest: boolean;
  baseDurationMinutes: number;
  totalExtraMinutes: number;
  totalExtraPrice: number;
  recommendedDurationMinutes: number;
  recommendedDurationStr: string;
  originalTime: string;
  originalEndTime: string;
  recommendedEndTime: string;
  items: SpecialRequestItem[];
  cautionNotes: string[];
  top3KeySummary: string[];
  rawNote: string;
  requiresApproval: boolean;
}

/**
 * 시간 문자열("HH:MM")에 분(minutes)을 더하여 종료 시간을 계산
 */
export function addMinutesToTimeString(timeStr?: string, minutesToAdd = 0): string {
  if (!timeStr) return "14:00";
  const [hStr, mStr] = timeStr.split(":");
  const h = parseInt(hStr || "0", 10);
  const m = parseInt(mStr || "0", 10);

  const totalMin = h * 60 + m + minutesToAdd;
  const newH = Math.floor(totalMin / 60) % 24;
  const newM = totalMin % 60;

  return `${String(newH).padStart(2, "0")}:${String(newM).padStart(2, "0")}`;
}

/**
 * 소요 시간 문자열(예: "90분", "1시간 30분", "60")에서 분 단위 숫자 파싱
 */
export function parseDurationMinutes(durationStr?: string): number {
  if (!durationStr) return 60;
  const hourMatch = durationStr.match(/(\d+)\s*시간/);
  const minMatch = durationStr.match(/(\d+)\s*분/);

  if (hourMatch || minMatch) {
    const hours = hourMatch ? parseInt(hourMatch[1], 10) : 0;
    const mins = minMatch ? parseInt(minMatch[1], 10) : 0;
    return hours * 60 + mins;
  }

  const num = parseInt(durationStr.replace(/[^\d]/g, ""), 10);
  return isNaN(num) || num <= 0 ? 60 : num;
}

/**
 * 고객 예약의 note, summary, soakOff, tags, menu를 체크온 지능형 파서로 정밀 분석하여
 * 3대 핵심 요약 카드 및 추천 시술 시간/추가 요금 객체를 도출
 */
export function parseSpecialRequest(reservation: Partial<Reservation>): ParsedSpecialRequest {
  const note = reservation.note || "";
  const summary = reservation.summary || "";
  const soakOff = reservation.soakOff || "";
  const menu = reservation.menu || "";
  const tags = reservation.tags || [];
  const status = reservation.status;

  const combinedText = `${note} ${summary} ${soakOff} ${menu} ${tags.join(" ")}`.toLowerCase();

  const items: SpecialRequestItem[] = [];
  const cautionNotes: string[] = [];

  // 1. 쏙오프 / 젤 제거 분석
  const isOtherShopSoak =
    soakOff.includes("타샵") ||
    combinedText.includes("타샵") ||
    (combinedText.includes("타") &&
      (combinedText.includes("제거") || combinedText.includes("쏙오프")));
  const isSelfShopSoak =
    soakOff.includes("자샵") ||
    combinedText.includes("자샵") ||
    (combinedText.includes("본샵") &&
      (combinedText.includes("제거") || combinedText.includes("쏙오프")));
  const isGenericSoak =
    !isOtherShopSoak &&
    !isSelfShopSoak &&
    (soakOff.includes("제거") ||
      combinedText.includes("쏙오프") ||
      combinedText.includes("젤제거") ||
      (combinedText.includes("제거") &&
        !combinedText.includes("제거 없음") &&
        !combinedText.includes("해당 없음")));

  if (isOtherShopSoak) {
    items.push({
      id: "soakoff-other",
      category: "soakoff",
      icon: "⚡",
      title: "타샵 젤 제거 (쏙오프)",
      detail: "타샵 베이스 및 하드젤/파츠 안전 제거 필요 (+20분, +10,000원)",
      badgeClass:
        "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
      extraMinutes: 20,
      extraPrice: 10000,
    });
  } else if (isSelfShopSoak) {
    items.push({
      id: "soakoff-self",
      category: "soakoff",
      icon: "✨",
      title: "자샵 젤 제거 (쏙오프)",
      detail: "자샵 시술 젤 손상 방지 케어 제거 (+15분, +5,000원)",
      badgeClass:
        "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300",
      extraMinutes: 15,
      extraPrice: 5000,
    });
  } else if (isGenericSoak) {
    items.push({
      id: "soakoff-generic",
      category: "soakoff",
      icon: "⚡",
      title: "젤 제거 (쏙오프)",
      detail: "기존 젤 안전 제거 시술 (+15분, +5,000원)",
      badgeClass:
        "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
      extraMinutes: 15,
      extraPrice: 5000,
    });
  }

  // 2. 손톱 연장 / 랩핑 / 부러짐 / 보수 분석
  const hasRepairOrExtension =
    combinedText.includes("연장") ||
    combinedText.includes("랩핑") ||
    combinedText.includes("찢어") ||
    combinedText.includes("깨짐") ||
    combinedText.includes("부러짐") ||
    combinedText.includes("보수") ||
    combinedText.includes("팁연장") ||
    combinedText.includes("손상");

  if (hasRepairOrExtension) {
    const isExtension = combinedText.includes("연장") && !combinedText.includes("속눈썹 연장");
    items.push({
      id: "repair-extension",
      category: "repair",
      icon: "🩹",
      title: isExtension ? "손톱 연장 / 보강" : "찢어진 손톱 랩핑 / 보수",
      detail: "손상된 손톱 실크 랩핑 및 연장 보강 작업 (+20분, +15,000원)",
      badgeClass:
        "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300",
      extraMinutes: 20,
      extraPrice: 15000,
    });
  }

  // 3. 아트 / 파츠 / 디자인 추가 분석
  const hasArtOrParts =
    combinedText.includes("아트") ||
    combinedText.includes("파츠") ||
    combinedText.includes("스톤") ||
    combinedText.includes("글리터") ||
    combinedText.includes("드로잉") ||
    combinedText.includes("그라") ||
    combinedText.includes("프렌치") ||
    combinedText.includes("이달의아트");

  if (hasArtOrParts) {
    // Check if the note already explicitly states duration (e.g. 30분 연장)
    const explicitMinMatch = combinedText.match(/(\d+)분\s*연장/);
    const artExtraMin = explicitMinMatch ? parseInt(explicitMinMatch[1], 10) : 30;

    items.push({
      id: "art-parts",
      category: "art",
      icon: "💎",
      title: "포인트 아트 / 파츠 추가",
      detail: `디자인 및 파츠 정밀 부착 시술 (+${artExtraMin}분, +20,000원)`,
      badgeClass:
        "border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-800 dark:bg-purple-950/40 dark:text-purple-300",
      extraMinutes: artExtraMin,
      extraPrice: 20000,
    });
  }

  // 4. 시술 주의사항 (피부 예민, 얇은 손톱, 알러지, 임산부 등)
  const isSensitive =
    combinedText.includes("얇음") ||
    combinedText.includes("예민") ||
    combinedText.includes("알러지") ||
    combinedText.includes("패치") ||
    combinedText.includes("임산부") ||
    combinedText.includes("내성") ||
    combinedText.includes("출혈") ||
    combinedText.includes("조심") ||
    combinedText.includes("뜨거");

  if (isSensitive) {
    let alertDesc = "손톱 바디 얇음 및 민감 피부 주의 (드릴 저자극 케어)";
    if (combinedText.includes("패치") || combinedText.includes("알러지")) {
      alertDesc = "글루 알러지 주의 및 패치 테스트 선진행 필요 (+10분)";
    } else if (combinedText.includes("임산부")) {
      alertDesc = "임산부 고객: 환기 주의 및 무독성 젤/논아세톤 사용 권장";
    }

    cautionNotes.push(alertDesc);
    items.push({
      id: "caution-sensitive",
      category: "caution",
      icon: "⚠️",
      title: "민감성 케어 주의",
      detail: alertDesc,
      badgeClass:
        "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
      extraMinutes: 10,
      extraPrice: 0,
    });
  }

  // 5. 일정 / 도착 시간 조율
  const hasTimingRequest =
    combinedText.includes("퇴근") ||
    combinedText.includes("늦") ||
    combinedText.includes("지각") ||
    combinedText.includes("도착");

  if (hasTimingRequest) {
    items.push({
      id: "timing-buffer",
      category: "timing",
      icon: "⏱️",
      title: "도착 시간 조율 / 버퍼",
      detail: "퇴근 후 이동에 따른 10분 내외 도착 지연 가능성 대비 버퍼 (+10분)",
      badgeClass:
        "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
      extraMinutes: 10,
      extraPrice: 0,
    });
  }

  // 6. 신규 예약금 입금 확인 필요
  const hasDepositRequest =
    combinedText.includes("예약금") ||
    (status === "owner-review" && combinedText.includes("확인 필요"));

  if (hasDepositRequest && !items.some((i) => i.category === "deposit")) {
    items.push({
      id: "deposit-review",
      category: "deposit",
      icon: "",
      title: "예약금 입금 확인",
      detail: "노쇼 방지 예약금(20,000원) 입금 확인 후 최종 승인",
      badgeClass:
        "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
      extraMinutes: 0,
      extraPrice: 0,
    });
  }

  // 7. 기타 원장 확인 메모
  const cleanedCoreNote = extractCoreReservationNote(note);
  if (cleanedCoreNote && !cleanedCoreNote.includes("승인 완료") && items.length === 0) {
    items.push({
      id: "custom-note",
      category: "custom",
      icon: "📝",
      title: "고객 특이사항 메모",
      detail: cleanedCoreNote,
      badgeClass:
        "border-zinc-300 bg-zinc-50 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-200",
      extraMinutes: 15,
      extraPrice: 0,
    });
  }

  const baseDurationMinutes = parseDurationMinutes(reservation.duration);
  const totalExtraMinutes = items.reduce((sum, item) => sum + item.extraMinutes, 0);
  const totalExtraPrice = items.reduce((sum, item) => sum + item.extraPrice, 0);

  const recommendedDurationMinutes = baseDurationMinutes + totalExtraMinutes;
  const recommendedDurationStr = `${recommendedDurationMinutes}분`;

  const originalTime = reservation.time || "14:00";
  const originalEndTime = addMinutesToTimeString(originalTime, baseDurationMinutes);
  const recommendedEndTime = addMinutesToTimeString(originalTime, recommendedDurationMinutes);

  const hasSpecialRequest = items.length > 0 || status === "owner-review" || !!cleanedCoreNote;
  const requiresApproval =
    status === "owner-review" || totalExtraMinutes > 0 || totalExtraPrice > 0;

  // 도출된 3대 핵심 요약 카드 문구 생성
  const top3KeySummary: string[] = [];

  // 요약 1: 핵심 요청 내역
  if (items.length > 0) {
    const itemTitles = items.slice(0, 2).map((i) => `${i.icon} ${i.title}`);
    top3KeySummary.push(itemTitles.join(" & "));
  } else if (cleanedCoreNote) {
    top3KeySummary.push(`📝 ${cleanedCoreNote}`);
  } else {
    top3KeySummary.push("✓ 기본 시술 요청 (특이사항 없음)");
  }

  // 요약 2: 시술 시간 변경 추천
  if (totalExtraMinutes > 0) {
    top3KeySummary.push(
      `⏱️ 시술 시간 ${baseDurationMinutes}분 ➜ ${recommendedDurationMinutes}분 권장 (+${totalExtraMinutes}분 자동 연장)`,
    );
  } else {
    top3KeySummary.push(
      `⏱️ 기본 소요 시간 ${baseDurationMinutes}분 유지 (${originalTime} ~ ${originalEndTime})`,
    );
  }

  // 요약 3: 추가 요금 및 시술 주의점
  if (totalExtraPrice > 0) {
    top3KeySummary.push(
      `예상 추가 요금: +${totalExtraPrice.toLocaleString()}원 (원클릭 합산 가능)`,
    );
  } else if (cautionNotes.length > 0) {
    top3KeySummary.push(`⚠️ 시술 주의: ${cautionNotes[0]}`);
  } else {
    top3KeySummary.push("✨ 스케줄 충돌 없는 안전 승인 가능");
  }

  return {
    hasSpecialRequest,
    baseDurationMinutes,
    totalExtraMinutes,
    totalExtraPrice,
    recommendedDurationMinutes,
    recommendedDurationStr,
    originalTime,
    originalEndTime,
    recommendedEndTime,
    items,
    cautionNotes,
    top3KeySummary,
    rawNote: note,
    requiresApproval,
  };
}
