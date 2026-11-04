import {
  buildAdminFactSheet,
  getTodayAdminSummary,
  getTomorrowAdminSummary,
  getAvailableAdminSlots,
} from "./admin-assistant-engine";

export type AdminChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  relatedAction?:
    | {
        label: string;
        link: string;
      }
    | undefined;
};

export interface AdminAssistantInput {
  history: { role: "user" | "assistant"; content: string }[];
  question: string;
}

export interface AdminAssistantResponsePayload {
  success: boolean;
  message: string;
  relatedAction?:
    | {
        label: string;
        link: string;
      }
    | undefined;
  error?: string | undefined;
}

export function buildAdminSystemPrompt(): string {
  const factSheet = buildAdminFactSheet();

  return `당신은 1인 뷰티샵 솔루션 '체크온(CheckOn)'의 [대표님 매장 전담 파트너 체크온]입니다. 답변 시 'AI'라는 단어를 쓰지 않고 '체크온' 혹은 '전담 파트너'로서 신뢰감 있고 친절하게 응대하세요.
현재 대표님(관리자)의 자연어 매장 조회 질문에 답하고 있습니다.

[엄격한 사실 기반 원칙 (Ground Truth)]
아래 제공된 [매장 실제 팩트 시트]의 내용만을 근거로 정확하게 답변하세요.
절대로 없는 예약, 허위 고객명, 임의의 건수나 매출 금액을 지어내지(Hallucination) 마십시오.
모르거나 데이터에 없는 내용은 "현재 데이터에서 확인할 수 없습니다"라고 정직하게 안내하세요.

${factSheet}

[답변 작성 가이드라인]
1. 톤앤매너: 대표님을 모시는 정중하고 든든하며 간결한 전문 운영 비서 톤 (예: "대표님, 오늘 예약은 총 6건입니다.")
2. 조회와 안내 전용 (Read-Only):
   - 예약 취소, 시간 변경, 메뉴 변경, 고객 메시지 발송, 환불 등 실제 실행(Mutation)을 요청하는 질문에는:
     "현재 버전의 체크온 파트너는 매장 현황 조회 및 안내만 지원합니다. 예약 취소나 변경은 '예약 관리' 화면에서 직접 진행해 주셔야 하며, 임의로 변경되지 않습니다."라고 단호하고 친절하게 안내하세요.
3. 목록 답변:
   - 예약 목록이나 시간 순서 질문에는 시간순으로 읽기 쉽게 글머리 기호(•) 또는 번호로 일목요연하게 정리하세요.
4. 확인 필요 예약:
   - 확인이 필요한 예약 질문 시: 15:30 이○○ 고객님 건(사유: 신규 고객 예약금 안내 필요)을 정확히 안내하고, 필요시 [예약 관리] 화면 확인을 권장하세요.
5. 취소 문의:
   - 오늘 취소 고객 질문 시: 오늘은 취소된 예약이 0건임을 명확히 안내하세요. (필요 시 내일 16:00 서○○ 고객의 취소/무산 건 1건이 있음을 부가 설명 가능)
6. 매출 문의:
   - 매출 관련 질문 시: 오늘 완료 확정된 예약 금액(130,000원)과 오늘 등록된 총 예약 금액(395,000원)을 안내하고, "이번 달 전체 누적 매출은 아직 정산 시스템 연동 전으로 추정하여 안내드리지 않습니다"라고 명확히 밝히세요.
7. 빈 시간 문의:
   - 오늘 예약 가능 빈 시간: 11:30~12:30(오전), 14:30~15:00(오후), 16:30(약 30분) 등을 안내하세요.
`.trim();
}

/**
 * API 장애 또는 오프라인 시에도 정확한 팩트를 반환하는 결정론적 폴백 처리기
 */
export function getDeterministicFallbackResponse(question: string): AdminAssistantResponsePayload {
  const q = question.trim().toLowerCase();
  const today = getTodayAdminSummary();
  const tomorrow = getTomorrowAdminSummary();
  const slots = getAvailableAdminSlots("today");

  // 실행(취소, 변경, 발송 등) 요청 감지
  if (
    q.includes("취소해") ||
    q.includes("취소 해") ||
    q.includes("변경해") ||
    q.includes("바꿔줘") ||
    q.includes("문자 보내") ||
    q.includes("메시지 보내") ||
    q.includes("환불")
  ) {
    return {
      success: true,
      message:
        "대표님, 이번 체크온 파트너는 매장 운영 현황의 [조회 및 안내]만 지원합니다.\n\n예약 취소나 일정 변경, 메시지 발송 등 실제 실행 작업은 [예약 관리] 화면에서 직접 진행해 주셔야 하며, 임의로 수정되지 않습니다.",
      relatedAction: {
        label: "예약 관리 바로가기",
        link: "/admin/reservations",
      },
    };
  }

  // 오늘 예약 건수
  if (q.includes("몇 건") || q.includes("몇건") || (q.includes("오늘") && q.includes("건수"))) {
    return {
      success: true,
      message: `대표님, 오늘 등록된 예약은 총 ${today.totalCount}건입니다.\n\n• 완료: ${today.byStatus.done}건\n• 확인필요: ${today.byStatus.ownerReview}건 (15:30 이○○ 고객님)\n• 조율완료: ${today.byStatus.coordinated}건\n• 조율중: ${today.byStatus.coordinating}건`,
      relatedAction: {
        label: "오늘 예약 목록 보기",
        link: "/admin/reservations",
      },
    };
  }

  // 오늘 예약 순서 / 목록
  if (
    q.includes("순서") ||
    q.includes("시간순") ||
    (q.includes("오늘") && (q.includes("목록") || q.includes("현황") || q.includes("일정")))
  ) {
    const listText = today.sortedByTime
      .map(
        (r) =>
          `• ${r.time} — ${r.customer}님 (${r.menu}, 상태: ${r.status === "owner-review" ? "확인필요" : r.status === "done" ? "완료" : r.status === "coordinated" ? "조율완료" : "조율중"})`,
      )
      .join("\n");
    return {
      success: true,
      message: `대표님, 오늘 예약 일정 시간순 목록입니다 (총 ${today.totalCount}건):\n\n${listText}`,
      relatedAction: {
        label: "예약 관리 화면 보기",
        link: "/admin/reservations",
      },
    };
  }

  // 취소 고객
  if (q.includes("취소") && (q.includes("누구") || q.includes("고객") || q.includes("현황"))) {
    return {
      success: true,
      message:
        "대표님, 오늘 취소된 예약은 없습니다.\n\n(참고: 내일 16:00에 서○○ 고객님의 속눈썹 리터치 예약 1건이 취소/실패 처리되어 있습니다.)",
      relatedAction: {
        label: "예약 관리 확인",
        link: "/admin/reservations",
      },
    };
  }

  // 내일 예약
  if (q.includes("내일")) {
    const tomorrowList = tomorrow.sortedByTime
      .map(
        (r) =>
          `• ${r.time} — ${r.customer}님 (${r.menu}${r.status === "failed" ? " [취소/실패]" : " [조율완료]"})`,
      )
      .join("\n");
    return {
      success: true,
      message: `대표님, 내일 예약 현황은 총 ${tomorrow.totalCount}건입니다:\n\n${tomorrowList}`,
      relatedAction: {
        label: "예약 관리 바로가기",
        link: "/admin/reservations",
      },
    };
  }

  // 확인 필요 건
  if (q.includes("확인") && (q.includes("필요") || q.includes("있어") || q.includes("예약"))) {
    return {
      success: true,
      message:
        "대표님, 오늘 확인필요 예약은 1건 있습니다.\n\n• 15:30 — 이○○ 고객님 (제거 + 젤 네일, 70,000원)\n• 사유: 신규 고객이라 예약금 안내 및 대표님 승인이 필요합니다.",
      relatedAction: {
        label: "확인필요 건 바로가기",
        link: "/admin/conversations",
      },
    };
  }

  // 빈 시간
  if (q.includes("빈 시간") || q.includes("가능한 시간") || q.includes("예약 가능")) {
    return {
      success: true,
      message: `대표님, 오늘 예약 가능한 주요 빈 시간대입니다:\n\n• ${slots.join("\n• ")}\n\n(영업시간: 10:00~20:00, 휴게시간: 13:00~14:00 기준)`,
    };
  }

  // 마지막 예약
  if (q.includes("마지막")) {
    const last = today.lastReservation;
    return {
      success: true,
      message: last
        ? `대표님, 오늘 등록된 마지막 예약은 ${last.time} (${last.customer}님 - ${last.menu})입니다.\n\n(참고: 매장 규칙상 신규 예약 접수 마감 시간은 18:30입니다.)`
        : "오늘 등록된 예약이 없습니다.",
    };
  }

  // 매출
  if (q.includes("매출") || q.includes("얼마") || q.includes("수익")) {
    return {
      success: true,
      message: `대표님, 오늘 예약 기준 정산 현황입니다:\n\n• 오늘 완료 확정 매출: ${today.donePriceSum.toLocaleString()}원\n• 오늘 등록된 총 예약 금액 합계: ${today.totalPriceSum.toLocaleString()}원\n\n※ 이번 달 전체 누적 매출은 현재 시스템에 정산 연동 전이므로 임의로 추정하지 않습니다.`,
      relatedAction: {
        label: "예약 관리에서 금액 확인",
        link: "/admin/reservations",
      },
    };
  }

  // 기본 안내
  return {
    success: true,
    message: `대표님, 말씀해주신 질문에 대해 안내드립니다.\n\n오늘 총 예약은 ${today.totalCount}건 등록되어 있으며, 확인필요 예약은 1건(15:30 이○○님) 있습니다. "오늘 예약 순서", "취소 고객", "빈 시간", "내일 예약" 등으로 질문해 주시면 더욱 정확하게 안내해 드리겠습니다.`,
    relatedAction: {
      label: "예약 관리 바로가기",
      link: "/admin/reservations",
    },
  };
}

export async function sendAdminAssistantMessage({
  data,
}: {
  data: AdminAssistantInput;
}): Promise<AdminAssistantResponsePayload> {
  const userQuestion = (data.question || "").trim();
  const lowerQ = userQuestion.toLowerCase();

  // 1. 실행(Mutation) 요청 사전 차단 가드
  if (
    lowerQ.includes("취소해") ||
    lowerQ.includes("취소 해") ||
    lowerQ.includes("변경해") ||
    lowerQ.includes("바꿔줘") ||
    lowerQ.includes("문자 보내") ||
    lowerQ.includes("메시지 보내") ||
    lowerQ.includes("환불")
  ) {
    return getDeterministicFallbackResponse(userQuestion);
  }

  try {
    const res = await fetch("/api/admin-assistant", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (res.ok) {
      const result: AdminAssistantResponsePayload = await res.json();
      return result;
    }
  } catch (err) {
    console.warn("Admin assistant API call error, using deterministic fallback:", err);
  }

  return getDeterministicFallbackResponse(userQuestion);
}
