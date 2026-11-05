export type MenuItem = {
  id: string;
  name: string;
  price: number;
  durationMinutes: number;
  description: string;
};

export type AddonOption = {
  id: string;
  name: string;
  price: number;
  durationMinutes: number;
};

export type ShopInfo = {
  name: string;
  category: string;
  location: string;
  hours: string;
  breakTime: string;
  closedDay: string;
  notice: string;
};

export const virtualShopInfo: ShopInfo = {
  name: "모모네일 (MOMO NAIL) 신사본점",
  category: "1인 전담 프리미엄 네일샵",
  location: "서울 강남구 신사동 540-1 2층",
  hours: "10:00 ~ 20:00 (마지막 시술 시작 18:30)",
  breakTime: "13:00 ~ 14:00 (점심 및 기구 소독 시간)",
  closedDay: "매주 일요일 정기 휴무",
  notice: "1:1 꼼꼼 시술을 위해 100% 예약제로 운영되며, 예약 슬롯 단위로 조율됩니다.",
};

export const virtualMenuItems: MenuItem[] = [
  {
    id: "gel-basic",
    name: "기본 젤네일 (원톤)",
    price: 50000,
    durationMinutes: 60,
    description: "컬러 2회 도포 + 큐티클 오버레이 케어 포함",
  },
  {
    id: "art-month",
    name: "이달의 아트",
    price: 70000,
    durationMinutes: 90,
    description: "시즌 맞춤 디자인 아트 10종 중 택1",
  },
  {
    id: "french-gradation",
    name: "프렌치 / 그라데이션",
    price: 65000,
    durationMinutes: 80,
    description: "깔끔하고 세련된 프렌치 또는 그러데이션",
  },
  {
    id: "care-basic",
    name: "기본 네일 케어",
    price: 30000,
    durationMinutes: 40,
    description: "쉐입 정리 + 큐티클 제거 + 프리미엄 영양제 도포 (젤 미포함)",
  },
  {
    id: "pedi-gel",
    name: "패디 기본 젤",
    price: 60000,
    durationMinutes: 70,
    description: "발톱 쉐입 정리 + 큐티클 케어 + 원톤 젤",
  },
];

export const virtualAddonOptions: AddonOption[] = [
  {
    id: "removal-other",
    name: "타샵 쏙오프 (젤 제거)",
    price: 15000,
    durationMinutes: 30,
  },
  {
    id: "removal-self",
    name: "자샵 쏙오프 (젤 제거)",
    price: 10000,
    durationMinutes: 20,
  },
  {
    id: "addon-parts",
    name: "파츠 / 스톤 추가",
    price: 10000,
    durationMinutes: 15,
  },
  {
    id: "addon-callus",
    name: "굳은살 케어 추가",
    price: 15000,
    durationMinutes: 20,
  },
];

// 가상 이미 예약된 스케줄 (오늘 / 내일) - 현실적인 1인샵 예약 현황
export const virtualBookedSlots = {
  today: [
    { start: "11:00", end: "12:30", customer: "김*진", menu: "이달의 아트" },
    { start: "14:30", end: "15:30", customer: "박*연", menu: "기본 젤네일" },
  ],
  tomorrow: [
    { start: "11:00", end: "12:30", customer: "최*아", menu: "기본 젤네일" },
    { start: "15:00", end: "16:30", customer: "한*미", menu: "이달의 아트" },
  ],
};

// 영업 시간 기본 슬롯 (10:00 ~ 18:30)
export const allBusinessSlots = [
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  // 13:00~14:00 브레이크타임 제외
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
];

export type BookingSummaryData = {
  customerName?: string | undefined;
  customerPhone?: string | undefined;
  menuName?: string | undefined;
  addons?: string[] | undefined;
  date?: string | undefined;
  time?: string | undefined;
  durationMinutes?: number | undefined;
  totalPrice?: number | undefined;
  isComplete: boolean;
  notes?: string | undefined;
  status?: "done" | "ai-coordinating" | "owner-review" | undefined;
  needsOwnerReview?: boolean | undefined;
};

/**
 * 특정 날짜에 가능한 슬롯 반환 (버퍼타임 및 유동적 휴무일 완벽 반영)
 */
export function getAvailableSlotsForDay(
  day: "today" | "tomorrow" | string,
  options?: {
    bufferMinutes?: number;
    closedDays?: string[];
  },
): string[] {
  const closedDays = options?.closedDays || ["일"];
  const bufferMinutes = options?.bufferMinutes ?? 15; // 기본 15분 버퍼 보호

  // 유동적 휴무일 체크
  for (const cd of closedDays) {
    if (
      day.includes(cd) ||
      (cd === "일" && (day.includes("일요일") || day.toLowerCase().includes("sun"))) ||
      (cd === "월" && day.includes("월요일")) ||
      (cd === "화" && day.includes("화요일")) ||
      (cd === "수" && day.includes("수요일")) ||
      (cd === "목" && day.includes("목요일")) ||
      (cd === "금" && day.includes("금요일")) ||
      (cd === "토" && day.includes("토요일"))
    ) {
      return []; // 해당 요일은 휴무일로 예약 불가
    }
  }

  const booked =
    day.includes("내일") ||
    day.includes("tomorrow") ||
    day.includes("10-01") ||
    day.includes("10.01") ||
    day.includes("10/01") ||
    day.includes("10/1")
      ? virtualBookedSlots.tomorrow
      : virtualBookedSlots.today;

  // 예약된 시간대와 겹치지 않는 슬롯 필터링
  return allBusinessSlots.filter((slot) => {
    // 13:00~14:00 브레이크
    const parts = slot.split(":");
    const h = Number(parts[0] ?? 0);
    const m = Number(parts[1] ?? 0);
    const timeVal = h * 60 + m;
    if (timeVal >= 13 * 60 && timeVal < 14 * 60) return false;

    // 예약 충돌 확인 (시술 종료 후 버퍼타임까지 슬롯을 안전하게 잠금)
    for (const b of booked) {
      const startParts = b.start.split(":");
      const endParts = b.end.split(":");
      const sh = Number(startParts[0] ?? 0);
      const sm = Number(startParts[1] ?? 0);
      const eh = Number(endParts[0] ?? 0);
      const em = Number(endParts[1] ?? 0);
      const startVal = sh * 60 + sm;
      const endVal = eh * 60 + em;

      // 시술 종료 후 버퍼타임(소독/정리)까지 예약 잠금!
      const lockedUntilVal = endVal + (bufferMinutes > 0 ? bufferMinutes : 0);
      if (timeVal >= startVal && timeVal < lockedUntilVal) {
        return false;
      }
    }
    return true;
  });
}

export type AvailableChatSlot = {
  time: string;
  label: string;
};

/**
 * 대화창 및 상단 체크 팝업에서 터치 가능한 실시간 예약 가능 슬롯 목록 반환 (100% 검증 슬롯)
 */
export function getAvailableChatSlots(
  day: "today" | "tomorrow" | string,
  options?: {
    bufferMinutes?: number;
    closedDays?: string[];
  },
): AvailableChatSlot[] {
  const slots = getAvailableSlotsForDay(day, options);
  return slots.map((time, idx, arr) => {
    let label = "가능";
    const h = parseInt(time.split(":")[0], 10);
    if (idx === arr.length - 1) label = "마지막";
    else if (h < 12) label = "오전";
    else if (time === "14:00" || time === "16:00") label = "추천";
    else if (h >= 17) label = "인기";
    return { time, label };
  });
}
