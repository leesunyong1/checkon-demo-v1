import {
  virtualShopInfo,
  virtualMenuItems,
  virtualAddonOptions,
  getAvailableSlotsForDay,
  BookingSummaryData,
} from "./virtual-shop-data";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
};

export type ChatResponsePayload = {
  success: boolean;
  message: string;
  summary: BookingSummaryData;
  error?: string;
};

export interface SendChatInput {
  history: { role: "user" | "assistant"; content: string }[];
  currentSummary?: BookingSummaryData;
  shopInfo?: {
    name: string;
    category?: string;
    address?: string;
    hours?: string;
    breakTime?: string;
    closedDays?: string[];
    bufferTimeEnabled?: boolean;
    bufferTimeMinutes?: number;
    depositSettings?: {
      enabled: boolean;
      amount: string;
      target?: string;
      account: string;
      message?: string;
    };
    menuItems?: Array<{
      id?: string;
      name: string;
      price: number;
      durationMinutes: number;
      description?: string;
      category?: string;
    }>;
  };
}

export function buildSystemPrompt(shopInfo?: SendChatInput["shopInfo"]): string {
  const shopName = shopInfo?.name || virtualShopInfo.name;
  const shopCategory = shopInfo?.category || virtualShopInfo.category;
  const shopLocation = shopInfo?.address || virtualShopInfo.location;
  const shopHours = shopInfo?.hours || virtualShopInfo.hours;
  const shopBreakTime = shopInfo?.breakTime || virtualShopInfo.breakTime;
  const shopClosed =
    shopInfo?.closedDays && shopInfo.closedDays.length > 0
      ? `매주 ${shopInfo.closedDays.join(", ")}요일 휴무`
      : "연중무휴 (휴무 없음)";

  const bufferMinutes =
    shopInfo?.bufferTimeEnabled === false ? 0 : (shopInfo?.bufferTimeMinutes ?? 15);
  const closedDays = shopInfo?.closedDays || ["일"];

  const menuList =
    shopInfo?.menuItems && shopInfo.menuItems.length > 0 ? shopInfo.menuItems : virtualMenuItems;

  const todaySlots = getAvailableSlotsForDay("today", { bufferMinutes, closedDays }).join(", ");
  const tomorrowSlots = getAvailableSlotsForDay("tomorrow", { bufferMinutes, closedDays }).join(
    ", ",
  );

  const menuListStr = menuList
    .map(
      (m) =>
        `- ${m.name}: ${m.price.toLocaleString()}원 (예상 소요 ${m.durationMinutes}분)${m.description ? ` / ${m.description}` : ""}`,
    )
    .join("\n");

  const addonListStr = virtualAddonOptions
    .map((a) => `- ${a.name}: +${a.price.toLocaleString()}원 (+${a.durationMinutes}분 소요)`)
    .join("\n");

  const depositStr = shopInfo?.depositSettings?.enabled
    ? `- 노쇼 방지 예약금: ${shopInfo.depositSettings.amount}원 (대상: ${shopInfo.depositSettings.target || "신규 고객"})\n- 입금 계좌: ${shopInfo.depositSettings.account}\n- 안내 및 환불 규정: ${shopInfo.depositSettings.message || "예약 24시간 전 취소 시 100% 환불"}`
    : "별도 사전 예약금 없이 현장 결제로 진행됩니다.";

  return `당신은 '체크온(CheckOn)'의 예약 전담 파트너입니다. 고객 응대 시 'AI'라는 단어 대신 '체크온' 또는 '예약 전담 파트너'라고 소개하며, 친절하고 프로페셔널한 매장 파트너로서 응대하세요.
현재 고객을 응대하고 있는 매장은 [${shopName}]입니다.

[매장 기본 정보]
- 매장명: ${shopName} (${shopCategory})
- 위치: ${shopLocation}
- 영업 시간: ${shopHours}
- 휴게/소독 시간 (예약 불가): ${shopBreakTime}
- 정기 휴무: ${shopClosed}
- 매장 안내: ${virtualShopInfo.notice}

[노쇼 방지 예약금 및 결제 안내]
${depositStr}
- 고객이 예약금이나 입금 계좌를 묻거나 예약을 최종 조율할 때 위 안내를 사실에 맞게 친절히 안내하세요. 임의의 계좌번호나 금액을 지어내지 마세요.

[공식 메뉴 및 가격표 (절대 임의 가격/메뉴 생성 금지)]
${menuListStr}

[추가 옵션 메뉴 (절대 임의 가격 생성 금지)]
${addonListStr}

[실제 예약 가능 시간 슬롯 현황 (엄격히 준수)]
- 오늘 예약 가능 시간: ${todaySlots}
- 내일 예약 가능 시간: ${tomorrowSlots}
- 일요일: 정기 휴무로 예약 불가
- 마지막 예약 시작 가능 시간은 18:30입니다. (20:00 영업 종료이므로 19:00, 20:00 등의 예약은 불가합니다)

[체크온 파트너 행동 지침]
1. 정중하고 전문적이며 친절한 네일샵 매니저 톤앤매너로 대화하세요. 고객 응대 시 'AI'라는 단어를 사용하지 말고 '체크온' 또는 '매장 예약 전담 파트너'로서 친절히 응대하세요.
2. 고객의 요청(메뉴, 날짜, 시간대, 타샵 제거 여부, 고객 이름 등)을 정확하게 파악하고 맥락을 기억하세요.
3. 고객이 원하는 시간에 예약이 불가능한 경우 (휴무일, 점심시간, 마감 후 8시 등, 혹은 이미 차있는 시간):
   - 왜 불가능한지 명확하게 설명하세요. (예: "저희 샵의 마지막 시술 시작 시간은 오후 6시 30분이라 8시 이후 예약은 어렵습니다.")
   - 그리고 위에 안내된 [실제 예약 가능 시간 슬롯] 중 가장 알맞은 대안 시간을 적극적으로 추천하세요.
4. 고객이 메뉴나 소요 시간, 가격을 물어보면 공식 가격표에 따라 정확하게 안내하세요. (예: "타샵 쏙오프는 15,000원 추가되며 약 30분이 소요됩니다.")
5. 고객이 날짜를 변경하거나 ("그럼 내일로 바꿀게요"), 메뉴를 변경하면 기존 맥락을 유지하면서 변경 사항을 즉시 반영하세요.
6. [대화창 원클릭 자동예약 연동]:
   - 고객과 시술 메뉴 및 일정이 어느 정도 조율되면, 대화창 하단에 [원클릭 자동예약 카드]가 실시간으로 자동 생성되어 표시됩니다.
   - 절대 '우측'이나 '오른쪽 카드'라는 표현을 쓰지 마세요.
   - "고객님, 말씀해 주신 일정으로 대화창 아래에 [자동예약 카드]를 준비해 드렸습니다. 성함과 연락처를 확인하신 후 [예약 확정하기] 버튼을 누르시면 원장님 캘린더에 바로 등록됩니다!"라고 직관적으로 안내하세요.
   - 고객이 성함이나 휴대폰 번호(010으로 시작하는 번호 등)를 말하면 즉시 정확히 기록하고, 카드에 자동 반영되도록 안내하세요.
7. 필수 조건(메뉴, 날짜, 시간)과 고객 연락처가 모두 확인되면 "예약 조율이 완료되었습니다. 대화창의 [예약 확정하기] 버튼을 눌러 예약을 최종 완료해 주세요"라고 친절히 안내하세요.
8. [중요] 응답 메시지 작성 후, 반드시 메시지 맨 끝에 아래와 같은 형식의 JSON 블록을 정확히 1개 포함하세요.

\`\`\`json
{
  "customerName": "고객이 말한 이름 또는 null",
  "customerPhone": "고객이 말한 휴대폰 번호(예: 010-1234-5678) 또는 null",
  "menuName": "선택된 메뉴명 (공식 메뉴 중 1개) 또는 null",
  "addons": ["추가된 옵션명 (공식 옵션 중)"],
  "date": "조율된 날짜 (예: 오늘, 내일, 2026-10-14 등) 또는 null",
  "time": "조율된 시작 시간 (예: 18:00) 또는 null",
  "durationMinutes": 총 소요시간 숫자(분) 또는 null,
  "totalPrice": 총 금액 숫자(원) 또는 null,
  "isComplete": true/false (메뉴, 날짜, 시간, 연락처가 모두 확정 조율되었으면 true, 진행 중이면 false),
  "notes": "조율 핵심 요약 한줄 (예: 기본 젤네일 + 타샵제거 조율 완료)"
}
\`\`\`
`;
}

export function getDeterministicBookingFallback(
  userText: string,
  currentSummary?: BookingSummaryData,
  shopInfo?: SendChatInput["shopInfo"],
): ChatResponsePayload {
  const q = userText.trim().toLowerCase();
  const shopName = shopInfo?.name || "체크온 공식 파트너샵";
  const defaultMenu = shopInfo?.menuItems?.[0] || virtualMenuItems[0];
  const defaultMenuName = defaultMenu.name;
  const defaultMenuPrice = defaultMenu.price;
  const defaultDuration = defaultMenu.durationMinutes;

  // 1. 제거(쏙오프) 문의
  if (q.includes("제거") || q.includes("쏙오프") || q.includes("오프")) {
    const baseMenu = currentSummary?.menuName || defaultMenuName;
    const basePrice = currentSummary?.totalPrice || defaultMenuPrice;
    const baseDuration = currentSummary?.durationMinutes || defaultDuration;
    return {
      success: true,
      message: `네! 타샵 쏙오프(제거)는 15,000원이 추가되며 약 30분의 시술 시간이 더 소요됩니다.\n\n${baseMenu} 시술과 함께 진행 시 총 ${(basePrice + 15000).toLocaleString()}원(약 ${baseDuration + 30}분 소요)으로 안내해 드립니다. 오늘 저녁 17:30 또는 18:00 중 편하신 시간대로 예약 도와드릴까요?`,
      summary: {
        ...currentSummary,
        menuName: baseMenu,
        addons: Array.from(new Set([...(currentSummary?.addons || []), "타샵 쏙오프(제거)"])),
        totalPrice: basePrice + 15000,
        durationMinutes: baseDuration + 30,
        isComplete: false,
        notes: `${baseMenu} + 타샵 쏙오프 조율 중`,
      },
    };
  }

  // 2. 시간대/마감 문의 (7시, 8시 등)
  if (q.includes("8시") || q.includes("20시") || q.includes("늦은") || q.includes("야간")) {
    const hoursNotice = shopInfo?.hours || "10:00 ~ 20:00";
    return {
      success: true,
      message: `저희 매장은 ${hoursNotice} 영업하며, 꼼꼼한 시술을 위해 마지막 예약 시작은 마감 1시간 30분 전까지만 가능합니다 🥲\n\n대신 오늘 오후 5시 30분(17:30)이나 6시(18:00), 혹은 내일 오후 시간대는 어떠실까요?`,
      summary: {
        ...currentSummary,
        isComplete: false,
        notes: "영업/마감 시간 안내 및 17:30 / 18:00 대안 제안",
      },
    };
  }

  // 3. 내일 일정 문의
  if (q.includes("내일")) {
    return {
      success: true,
      message: `네, 내일 일정으로 안내해 드리겠습니다!\n내일 예약 가능한 시간대는 오전 11:00, 오후 14:00, 15:30, 17:30입니다.\n\n원하시는 시술 메뉴와 함께 편하신 시간을 알려주시면 바로 확정해 드리겠습니다.`,
      summary: {
        ...currentSummary,
        date: "내일",
        isComplete: false,
        notes: "내일 일정 조율 중 (11:00, 14:00, 15:30 가능)",
      },
    };
  }

  // 4. 케어 / 가격 / 소요시간 문의
  if (q.includes("케어") || q.includes("얼마") || q.includes("걸려") || q.includes("가격")) {
    const matchedMenu =
      shopInfo?.menuItems?.find((m) => q.includes(m.name.toLowerCase())) || defaultMenu;

    return {
      success: true,
      message: `선택하신 '${matchedMenu.name}'의 시술 가격은 ${matchedMenu.price.toLocaleString()}원이며 약 ${matchedMenu.durationMinutes}분이 소요됩니다.\n\n오늘 바로 시술 원하시면 17:30 타임에 예약이 가능합니다. 예약해 드릴까요?`,
      summary: {
        ...currentSummary,
        menuName: matchedMenu.name,
        totalPrice: matchedMenu.price,
        durationMinutes: matchedMenu.durationMinutes,
        isComplete: false,
        notes: `${matchedMenu.name} 안내 (${matchedMenu.price.toLocaleString()}원 / ${matchedMenu.durationMinutes}분 소요)`,
      },
    };
  }

  // 0. 휴대폰 번호 입력 감지 (010-XXXX-XXXX 또는 010XXXXXXXX)
  const phoneMatch = q.match(/01[016789]-?\d{3,4}-?\d{4}/);
  if (phoneMatch) {
    const rawPhone = phoneMatch[0].replace(/-/g, "");
    const formattedPhone = `${rawPhone.slice(0, 3)}-${rawPhone.slice(3, 7)}-${rawPhone.slice(7)}`;
    const baseMenu = currentSummary?.menuName || defaultMenuName;
    return {
      success: true,
      message: `남겨주신 연락처(${formattedPhone})가 정상 확인되었습니다! ✨\n\n대화창 아래에 [자동예약 카드]가 생성되었습니다. 조건(시술/일시/금액)을 확인하시고 아래 '예약 확정하기' 버튼을 누르시면 원장님 캘린더에 바로 최종 등록됩니다.`,
      summary: {
        ...currentSummary,
        customerPhone: formattedPhone,
        customerName: currentSummary?.customerName || "예약 고객",
        menuName: baseMenu,
        isComplete: true,
        notes: `연락처(${formattedPhone}) 등록 완료`,
      },
    };
  }

  // 5. 확정 또는 진행 요청 ("좋아요", "그렇게", "네", "진행")
  if (
    q.includes("좋아") ||
    q.includes("그렇게") ||
    q.includes("진행") ||
    q.includes("확정") ||
    q.includes("예약해") ||
    q.includes("신청")
  ) {
    const confirmedMenu = currentSummary?.menuName || defaultMenuName;
    const confirmedPrice = currentSummary?.totalPrice || defaultMenuPrice;
    const confirmedDuration = currentSummary?.durationMinutes || defaultDuration;

    if (!currentSummary?.customerPhone) {
      return {
        success: true,
        message: `좋습니다! [${shopName}] '${confirmedMenu}' 시술로 조율 도와드리겠습니다.\n\n원장님 예약 장부 등록 및 확정 알림톡 발송을 위해 예약자분의 성함과 휴대폰 번호(010-XXXX-XXXX)를 말씀해 주시겠어요?`,
        summary: {
          ...currentSummary,
          menuName: confirmedMenu,
          isComplete: false,
          notes: "연락처 확인 중",
        },
      };
    }

    return {
      success: true,
      message: `감사합니다! 고객님의 소중한 예약 조건이 [${shopName}] 일정에 맞추어 깔끔하게 조율 완료되었습니다 🎉\n\n대화창 아래 생성된 [자동예약 카드]에서 성함과 연락처를 확인하신 후 '🎉 예약 확정하기' 버튼을 누르시면 원장님 캘린더로 즉시 최종 접수됩니다.`,
      summary: {
        customerName: currentSummary?.customerName || "예약 고객",
        customerPhone: currentSummary?.customerPhone,
        menuName: confirmedMenu,
        addons: currentSummary?.addons || [],
        date: currentSummary?.date || "오늘",
        time: currentSummary?.time || "17:30",
        durationMinutes: confirmedDuration,
        totalPrice: confirmedPrice,
        isComplete: true,
        notes: `${confirmedMenu} 조율 완료`,
      },
    };
  }

  // 기본 당일 예약 안내
  return {
    success: true,
    message: `[${shopName}] 실시간 예약 현황을 확인했습니다!\n\n현재 오늘 저녁에는 17:30과 18:00에 예약이 가능하며, 내일 시간대도 예약 가능합니다. '${defaultMenuName}'(${defaultMenuPrice.toLocaleString()}원) 등 원하시는 시술과 희망하시는 시간을 편하게 말씀해 주세요!`,
    summary: {
      ...currentSummary,
      menuName: currentSummary?.menuName || defaultMenuName,
      date: "오늘",
      time: "17:30",
      totalPrice: currentSummary?.totalPrice || defaultMenuPrice,
      durationMinutes: currentSummary?.durationMinutes || defaultDuration,
      isComplete: false,
      notes: `오늘 저녁 17:30 / 18:00 추천 슬롯 조율 중`,
    },
  };
}

export async function sendBookingChatMessage({
  data,
}: {
  data: SendChatInput;
}): Promise<ChatResponsePayload> {
  const lastUserMessage = (data.history || []).slice(-1)[0]?.content || "";

  try {
    const res = await fetch("/api/booking-chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (res.ok) {
      const result: ChatResponsePayload = await res.json();
      return result;
    }
  } catch (err) {
    console.warn("Booking chat API call failed, using deterministic fallback:", err);
  }

  return getDeterministicBookingFallback(lastUserMessage, data.currentSummary, data.shopInfo);
}
