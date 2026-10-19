import { todayReservations, upcomingReservations, Reservation, statusLabel } from "./demo-data";
import { virtualShopInfo } from "./virtual-shop-data";

export interface AdminReservationSummary {
  totalCount: number;
  byStatus: {
    done: number;
    ownerReview: number;
    coordinated: number;
    coordinating: number;
    failed: number;
  };
  sortedByTime: Reservation[];
  lastReservation: Reservation | null;
  needsReviewList: Reservation[];
  canceledList: Reservation[];
  totalPriceSum: number;
  donePriceSum: number;
}

export function getTodayAdminSummary(): AdminReservationSummary {
  const sorted = [...todayReservations].sort((a, b) => a.time.localeCompare(b.time));
  const done = sorted.filter((r) => r.status === "done");
  const ownerReview = sorted.filter((r) => r.status === "owner-review");
  const coordinated = sorted.filter((r) => r.status === "coordinated");
  const coordinating = sorted.filter((r) => r.status === "ai-coordinating");
  const failed = sorted.filter((r) => r.status === "failed");

  return {
    totalCount: sorted.length,
    byStatus: {
      done: done.length,
      ownerReview: ownerReview.length,
      coordinated: coordinated.length,
      coordinating: coordinating.length,
      failed: failed.length,
    },
    sortedByTime: sorted,
    lastReservation: sorted[sorted.length - 1] ?? null,
    needsReviewList: ownerReview,
    canceledList: failed,
    totalPriceSum: sorted.reduce((sum, r) => sum + r.price, 0),
    donePriceSum: done.reduce((sum, r) => sum + r.price, 0),
  };
}

export function getTomorrowAdminSummary(): AdminReservationSummary {
  const tomorrowList = upcomingReservations.filter(
    (r) => r.date === "10월 1일" || r.isoDate === "2026-10-01"
  );
  const targetList = tomorrowList.length > 0 ? tomorrowList : upcomingReservations;
  const sorted = [...targetList].sort((a, b) => a.time.localeCompare(b.time));
  const done = sorted.filter((r) => r.status === "done" || r.status === "coordinated");
  const ownerReview = sorted.filter((r) => r.status === "owner-review");
  const coordinated = sorted.filter((r) => r.status === "coordinated");
  const coordinating = sorted.filter((r) => r.status === "ai-coordinating");
  const failed = sorted.filter((r) => r.status === "failed");

  return {
    totalCount: sorted.length,
    byStatus: {
      done: done.length,
      ownerReview: ownerReview.length,
      coordinated: coordinated.length,
      coordinating: coordinating.length,
      failed: failed.length,
    },
    sortedByTime: sorted,
    lastReservation: sorted[sorted.length - 1] ?? null,
    needsReviewList: ownerReview,
    canceledList: failed,
    totalPriceSum: sorted.reduce((sum, r) => sum + r.price, 0),
    donePriceSum: done.reduce((sum, r) => sum + r.price, 0),
  };
}

/**
 * 오늘 매장의 실제 예약 가능 빈 시간 목록 계산
 * 영업시간: 10:00 ~ 20:00 (마지막 접수 18:30)
 * 브레이크타임: 13:00 ~ 14:00
 */
export function getAvailableAdminSlots(day: "today" | "tomorrow" = "today"): string[] {
  if (day === "today") {
    // 10:00(r1), 13:00(r2/브레이크), 15:30(r3), 17:00(r4), 18:30(r5), 20:00(r6) 예약 감안
    return ["11:30 ~ 12:30 (오전)", "14:30 ~ 15:00 (오후)", "16:30 (약 30분 가능)"];
  } else {
    // 내일 11:00, 14:00, 16:00(취소) 예약 감안
    return [
      "10:00 ~ 11:00 (오전)",
      "12:00 ~ 13:00 (점심 전)",
      "15:00 ~ 16:00 (오후)",
      "17:00 이후 (저녁 타임)",
    ];
  }
}

/**
 * AI에 주입할 정확한 팩트 시트 텍스트 생성
 */
export function buildAdminFactSheet(): string {
  const today = getTodayAdminSummary();
  const tomorrow = getTomorrowAdminSummary();
  const todaySlots = getAvailableAdminSlots("today").join(", ");
  const tomorrowSlots = getAvailableAdminSlots("tomorrow").join(", ");

  const todayListStr = today.sortedByTime
    .map(
      (r, i) =>
        `${i + 1}. [${r.time}] ${r.customer}님 - ${r.menu} (${r.price.toLocaleString()}원) | 상태: ${statusLabel[r.status]}${r.note ? ` (메모: ${r.note})` : ""}`,
    )
    .join("\n");

  const tomorrowListStr = tomorrow.sortedByTime
    .map(
      (r, i) =>
        `${i + 1}. [${r.time}] ${r.customer}님 - ${r.menu} (${r.price.toLocaleString()}원) | 상태: ${statusLabel[r.status]}${r.note ? ` (메모: ${r.note})` : ""}`,
    )
    .join("\n");

  return `
[매장 기본 정보]
- 매장명: ${virtualShopInfo.name}
- 영업 시간: ${virtualShopInfo.hours} (마지막 시술 시작 18:30)
- 브레이크타임: ${virtualShopInfo.breakTime}
- 정기 휴무: ${virtualShopInfo.closedDay}

[오늘 예약 현황 (기준일: 9월 30일 화요일)]
- 오늘 총 예약 건수: ${today.totalCount}건
- 상태별 건수: 완료 ${today.byStatus.done}건, 원장 확인 필요 ${today.byStatus.ownerReview}건, 조율 완료 ${today.byStatus.coordinated}건, 조율 중 ${today.byStatus.coordinating}건, 취소(실패) ${today.byStatus.failed}건
- 오늘 예약 시간순 목록:
${todayListStr}
- 오늘 마지막 예약: ${today.lastReservation ? `${today.lastReservation.time} (${today.lastReservation.customer}님 - ${today.lastReservation.menu})` : "없음"}
- 오늘 확인이 필요한 예약: ${
    today.needsReviewList.length > 0
      ? today.needsReviewList
          .map(
            (r) =>
              `${r.time} ${r.customer}님 (${r.menu}, ${r.price.toLocaleString()}원) - 사유: ${r.note || "원장 확인 필요"}`,
          )
          .join(", ")
      : "없음 (모두 처리됨)"
  }
- 오늘 취소된 고객: ${today.canceledList.length > 0 ? today.canceledList.map((r) => `${r.customer}님`).join(", ") : "0명 (취소된 예약 없음)"}
- 오늘 예약 가능 빈 시간: ${todaySlots}
- 오늘 매출 현황: 완료 확정 매출 ${today.donePriceSum.toLocaleString()}원 / 오늘 등록된 총 예약 금액 합계 ${today.totalPriceSum.toLocaleString()}원
  (※ 주의: 이번 달 전체 누적 공식 정산 데이터는 미연동 상태이므로, 질문 시 "오늘 등록된 예약 금액"만 명확히 안내할 것)

[내일 예약 현황 (기준일: 10월 1일 수요일)]
- 내일 총 예약 건수: ${tomorrow.totalCount}건
- 상태별 건수: 완료/조율완료 ${tomorrow.byStatus.done}건, 취소(실패) ${tomorrow.byStatus.failed}건
- 내일 예약 목록:
${tomorrowListStr}
- 내일 취소된 예약: 16:00 서○○ 고객님 (속눈썹 리터치, 사유: ${tomorrow.canceledList[0]?.note || "취소/무산"})
- 내일 예약 가능 빈 시간: ${tomorrowSlots}
- 내일 마지막 예약: 16:00 (취소 건 제외 시 14:00 오○○님)
`.trim();
}
