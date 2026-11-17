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

/**
 * 매장 설정(오픈~마감, 간격)에 따라 유동적으로 슬롯 목록을 생성
 */
export function generateShopSlots(
  openTime = "10:00",
  closeTime = "20:00",
  intervalMinutes = 30,
): string[] {
  const [oh = 10, om = 0] = (openTime || "10:00").split(":").map(Number);
  const [ch = 20, cm = 0] = (closeTime || "20:00").split(":").map(Number);
  const startMin = (oh ?? 10) * 60 + (om ?? 0);
  const endMin = (ch ?? 20) * 60 + (cm ?? 0);
  const step = Math.max(15, intervalMinutes || 30);
  const slots: string[] = [];

  for (let m = startMin; m < endMin; m += step) {
    const h = Math.floor(m / 60);
    const min = m % 60;
    const timeStr = `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
    slots.push(timeStr);
  }
  return slots.length > 0 ? slots : allBusinessSlots;
}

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

export type BookedSlotInterval = {
  start: string;
  end: string;
  customer?: string;
  menu?: string;
  durationMinutes?: number;
  isBlocked?: boolean;
  blockReason?: string;
};

/**
 * 특정 일자의 모든 확정/예약된 구간 반환 (기본 가상 스케줄 + 실시간 고객 예약 결합)
 */
export function getAllBookedIntervalsForDay(
  day: "today" | "tomorrow" | string,
  additionalBooked?: BookedSlotInterval[],
): BookedSlotInterval[] {
  const isTomorrow =
    day.includes("내일") ||
    day.includes("tomorrow") ||
    day.includes("10-01") ||
    day.includes("10.01") ||
    day.includes("10/01") ||
    day.includes("10/1");

  const base = isTomorrow ? virtualBookedSlots.tomorrow : virtualBookedSlots.today;
  const list: BookedSlotInterval[] = [...base];

  if (additionalBooked && additionalBooked.length > 0) {
    list.push(...additionalBooked);
  }

  return list;
}

/**
 * 특정 날짜에 가능한 슬롯 반환 (버퍼타임, 소요시간, 유동적 휴무일, 실시간 예약 완벽 반영)
 */
export function getAvailableSlotsForDay(
  day: "today" | "tomorrow" | string,
  options?: {
    bufferMinutes?: number;
    closedDays?: string[];
    additionalBooked?: BookedSlotInterval[];
    treatmentDurationMinutes?: number;
    openTime?: string;
    closeTime?: string;
    intervalMinutes?: number;
    breakTimeEnabled?: boolean;
    breakTimeStart?: string;
    breakTimeEnd?: string;
  },
): string[] {
  const closedDays = options?.closedDays || ["일"];
  const bufferMinutes = options?.bufferMinutes ?? 15; // 기본 15분 버퍼 보호
  const duration = options?.treatmentDurationMinutes ?? 60; // 기본 60분 시술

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

  const booked = getAllBookedIntervalsForDay(day, options?.additionalBooked);

  // 매장 설정 기반 동적 슬롯 목록 생성
  const businessSlots = generateShopSlots(
    options?.openTime || "10:00",
    options?.closeTime || "20:00",
    options?.intervalMinutes || 30,
  );

  const [ch = 20, cm = 0] = (options?.closeTime || "20:00").split(":").map(Number);
  const closeTimeVal = (ch ?? 20) * 60 + (cm ?? 0);

  const breakEnabled = options?.breakTimeEnabled ?? true;
  let breakStartVal = 13 * 60;
  let breakEndVal = 14 * 60;
  if (options?.breakTimeStart) {
    const [bsh = 13, bsm = 0] = options.breakTimeStart.split(":").map(Number);
    breakStartVal = (bsh ?? 13) * 60 + (bsm ?? 0);
  }
  if (options?.breakTimeEnd) {
    const [beh = 14, bem = 0] = options.breakTimeEnd.split(":").map(Number);
    breakEndVal = (beh ?? 14) * 60 + (bem ?? 0);
  }

  // 예약된 시간대와 겹치지 않는 슬롯 필터링
  return businessSlots.filter((slot) => {
    const parts = slot.split(":");
    const h = Number(parts[0] ?? 0);
    const m = Number(parts[1] ?? 0);
    const timeVal = h * 60 + m;

    // 브레이크타임 제외 (설정 켜진 경우에만)
    if (breakEnabled && timeVal >= breakStartVal && timeVal < breakEndVal) {
      return false;
    }

    // 시술 종료 시간이 영업 종료 시간을 넘기면 불가
    if (timeVal + duration > closeTimeVal) return false;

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

      // 충돌 검증:
      // 1) 시작 시간이 기존 예약+버퍼 구간 안에 있는 경우
      // 2) 신규 시술이 시작되어 진행되는 동안(timeVal ~ timeVal + duration) 기존 예약 시작 시간(startVal)과 겹치는 경우
      const isOverlapping =
        (timeVal >= startVal && timeVal < lockedUntilVal) ||
        (timeVal <= startVal && timeVal + duration > startVal);

      if (isOverlapping) {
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
    additionalBooked?: BookedSlotInterval[];
    treatmentDurationMinutes?: number;
    openTime?: string;
    closeTime?: string;
    intervalMinutes?: number;
    breakTimeEnabled?: boolean;
    breakTimeStart?: string;
    breakTimeEnd?: string;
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

export interface SlotAvailabilityResult {
  isAvailable: boolean;
  conflictReason?: string;
  conflictingBooking?: {
    time: string;
    customer?: string;
    menu?: string;
  };
  suggestedSlots: string[];
  nextBestSlot: string | null;
}

/**
 * [실시간 중복 예약 방지] 특정 일시 및 시술 소요시간에 대해 실시간 슬롯 가용성 원자적 검증
 */
export function checkSlotAvailability(
  day: "today" | "tomorrow" | string,
  targetTime: string,
  durationMinutes = 60,
  options?: {
    bufferMinutes?: number;
    closedDays?: string[];
    additionalBooked?: BookedSlotInterval[];
    openTime?: string;
    closeTime?: string;
    intervalMinutes?: number;
    breakTimeEnabled?: boolean;
    breakTimeStart?: string;
    breakTimeEnd?: string;
  },
): SlotAvailabilityResult {
  const closedDays = options?.closedDays || ["일"];
  const bufferMinutes = options?.bufferMinutes ?? 15;
  const openTime = options?.openTime || "10:00";
  const closeTime = options?.closeTime || "20:00";
  const breakEnabled = options?.breakTimeEnabled ?? true;
  const breakStart = options?.breakTimeStart || "13:00";
  const breakEnd = options?.breakTimeEnd || "14:00";

  // 1. 휴무일 체크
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
      return {
        isAvailable: false,
        conflictReason: "선택하신 날짜는 매장 정기 휴무일입니다.",
        suggestedSlots: [],
        nextBestSlot: null,
      };
    }
  }

  // 2. 오픈 및 브레이크 타임 체크
  const [targetH = 0, targetM = 0] = targetTime.split(":").map(Number);
  const targetStartVal = (targetH || 0) * 60 + (targetM || 0);
  const targetEndVal = targetStartVal + durationMinutes;

  const [oh = 10, om = 0] = openTime.split(":").map(Number);
  const openStartVal = (oh ?? 10) * 60 + (om ?? 0);

  const [ch = 20, cm = 0] = closeTime.split(":").map(Number);
  const closeEndVal = (ch ?? 20) * 60 + (cm ?? 0);

  const [bsh = 13, bsm = 0] = breakStart.split(":").map(Number);
  const [beh = 14, bem = 0] = breakEnd.split(":").map(Number);
  const breakStartVal = (bsh ?? 13) * 60 + (bsm ?? 0);
  const breakEndVal = (beh ?? 14) * 60 + (bem ?? 0);

  const availableSlots = getAvailableSlotsForDay(day, {
    ...options,
    treatmentDurationMinutes: durationMinutes,
  });

  if (targetStartVal < openStartVal) {
    return {
      isAvailable: false,
      conflictReason: `해당 시간은 매장 오픈 시간(${openTime}) 이전입니다.`,
      suggestedSlots: availableSlots,
      nextBestSlot: availableSlots[0] || null,
    };
  }

  if (breakEnabled && targetStartVal >= breakStartVal && targetStartVal < breakEndVal) {
    const nextBest = availableSlots.find((s) => s >= breakEnd) || availableSlots[0] || null;
    return {
      isAvailable: false,
      conflictReason: `${breakStart} ~ ${breakEnd}는 매장 점심 및 기구 소독 시간입니다.`,
      suggestedSlots: availableSlots,
      nextBestSlot: nextBest,
    };
  }

  // 3. 영업 마감 시간 초과 여부 체크
  if (targetEndVal > closeEndVal) {
    return {
      isAvailable: false,
      conflictReason: `해당 시술은 약 ${durationMinutes}분이 소요되어 매장 마감 시간(${closeTime})을 초과합니다.`,
      suggestedSlots: availableSlots,
      nextBestSlot: availableSlots[availableSlots.length - 1] || null,
    };
  }

  // 4. 기존 예약 충돌 체크
  const allBooked = getAllBookedIntervalsForDay(day, options?.additionalBooked);

  for (const b of allBooked) {
    const [sh, sm] = b.start.split(":").map(Number);
    const [eh, em] = b.end.split(":").map(Number);
    const bStartVal = (sh || 0) * 60 + (sm || 0);
    const bEndVal = (eh || 0) * 60 + (em || 0);
    const bLockedUntilVal = bEndVal + bufferMinutes;

    const isOverlapping =
      (targetStartVal >= bStartVal && targetStartVal < bLockedUntilVal) ||
      (targetStartVal <= bStartVal && targetEndVal > bStartVal);

    if (isOverlapping) {
      // 가장 가까운 다음 가능 슬롯 찾기
      const nextLater = availableSlots.find((s) => {
        const [ah, am] = s.split(":").map(Number);
        return (ah || 0) * 60 + (am || 0) > targetStartVal;
      });
      const nextEarlier = [...availableSlots].reverse().find((s) => {
        const [ah, am] = s.split(":").map(Number);
        return (ah || 0) * 60 + (am || 0) < targetStartVal;
      });

      const nextBest = nextLater || nextEarlier || availableSlots[0] || null;

      const isBlocked =
        b.isBlocked ||
        b.customer?.includes("[차단]") ||
        b.customer?.includes("원장님") ||
        Boolean(b.blockReason);
      const reasonMsg = isBlocked
        ? `선택하신 ${targetTime} 타임은 원장님 개인 일정(${b.blockReason || b.menu || "외출/개인사정"})으로 예약이 마감되었습니다.`
        : `선택하신 ${targetTime} 타임은 이미 다른 예약(${b.customer ? `${b.customer} 고객님` : "다른 고객님"})으로 마감되었습니다.`;

      return {
        isAvailable: false,
        conflictReason: reasonMsg,
        conflictingBooking: {
          time: b.start,
          customer: b.customer,
          menu: b.menu,
        },
        suggestedSlots: availableSlots,
        nextBestSlot: nextBest,
      };
    }
  }

  return {
    isAvailable: true,
    suggestedSlots: availableSlots,
    nextBestSlot: targetTime,
  };
}
