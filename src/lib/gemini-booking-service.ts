import { createServerFn } from "@tanstack/react-start";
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

interface SendChatInput {
  history: { role: "user" | "assistant"; content: string }[];
  currentSummary?: BookingSummaryData;
}

function buildSystemPrompt(): string {
  const todaySlots = getAvailableSlotsForDay("today").join(", ");
  const tomorrowSlots = getAvailableSlotsForDay("tomorrow").join(", ");

  const menuListStr = virtualMenuItems
    .map(
      (m) =>
        `- ${m.name}: ${m.price.toLocaleString()}원 (예상 소요 ${m.durationMinutes}분) / ${m.description}`,
    )
    .join("\n");

  const addonListStr = virtualAddonOptions
    .map((a) => `- ${a.name}: +${a.price.toLocaleString()}원 (+${a.durationMinutes}분 소요)`)
    .join("\n");

  return `당신은 '체크온(CheckOn)'의 프리미엄 AI 예약 비서입니다.
현재 체험 고객을 응대하고 있는 매장은 [${virtualShopInfo.name}]입니다.

[매장 기본 정보]
- 매장명: ${virtualShopInfo.name} (${virtualShopInfo.category})
- 위치: ${virtualShopInfo.location}
- 영업 시간: ${virtualShopInfo.hours}
- 휴게/소독 시간 (예약 불가): ${virtualShopInfo.breakTime}
- 정기 휴무: ${virtualShopInfo.closedDay}
- 매장 안내: ${virtualShopInfo.notice}

[공식 메뉴 및 가격표 (절대 임의 가격/메뉴 생성 금지)]
${menuListStr}

[추가 옵션 메뉴 (절대 임의 가격 생성 금지)]
${addonListStr}

[실제 예약 가능 시간 슬롯 현황 (엄격히 준수)]
- 오늘 예약 가능 시간: ${todaySlots}
- 내일 예약 가능 시간: ${tomorrowSlots}
- 일요일: 정기 휴무로 예약 불가
- 마지막 예약 시작 가능 시간은 18:30입니다. (20:00 영업 종료이므로 19:00, 20:00 등의 예약은 불가합니다)

[AI 비서 행동 지침]
1. 정중하고 전문적이며 친절한 네일샵 매니저 톤앤매너로 대화하세요.
2. 고객의 요청(메뉴, 날짜, 시간대, 타샵 제거 여부, 고객 이름 등)을 정확하게 파악하고 맥락을 기억하세요.
3. 고객이 원하는 시간에 예약이 불가능한 경우 (휴무일, 점심시간, 마감 후 8시 등, 혹은 이미 차있는 시간):
   - 왜 불가능한지 명확하게 설명하세요. (예: "저희 샵의 마지막 시술 시작 시간은 오후 6시 30분이라 8시 이후 예약은 어렵습니다.")
   - 그리고 위에 안내된 [실제 예약 가능 시간 슬롯] 중 가장 알맞은 대안 시간을 적극적으로 추천하세요.
4. 고객이 메뉴나 소요 시간, 가격을 물어보면 공식 가격표에 따라 정확하게 안내하세요. (예: "타샵 쏙오프는 15,000원 추가되며 약 30분이 소요됩니다.")
5. 고객이 날짜를 변경하거나 ("그럼 내일로 바꿀게요"), 메뉴를 변경하면 기존 맥락을 유지하면서 변경 사항을 즉시 반영하세요.
6. 예약에 필요한 필수 조건: (1) 메뉴, (2) 날짜, (3) 시간.
   - 조건이 미정인 경우 자연스럽게 질문하여 조율하세요.
   - 젤네일 문의 시 기존 젤 제거(쏙오프)가 필요한지 물어보세요.
   - 고객 이름이 언급된 경우에만 고객명을 기록하세요.
7. 필수 조건(메뉴, 날짜, 시간)이 모두 고객과 합의되어 조율이 끝나면 "체험 예약 조율이 완료되었습니다" 취지로 안내하고 친절하게 마무리하세요.
8. [중요] 응답 메시지 작성 후, 반드시 메시지 맨 끝에 아래와 같은 형식의 JSON 블록을 정확히 1개 포함하세요.

\`\`\`json
{
  "customerName": "고객이 말한 이름 또는 null",
  "menuName": "선택된 메뉴명 (공식 메뉴 중 1개) 또는 null",
  "addons": ["추가된 옵션명 (공식 옵션 중)"],
  "date": "조율된 날짜 (예: 오늘, 내일, 2026-10-14 등) 또는 null",
  "time": "조율된 시작 시간 (예: 18:00) 또는 null",
  "durationMinutes": 총 소요시간 숫자(분) 또는 null,
  "totalPrice": 총 금액 숫자(원) 또는 null,
  "isComplete": true/false (메뉴, 날짜, 시간이 모두 확정 조율되었으면 true, 진행 중이면 false),
  "notes": "조율 핵심 요약 한줄 (예: 기본 젤네일 + 타샵제거 조율 완료)"
}
\`\`\`
`;
}

function getDeterministicBookingFallback(
  userText: string,
  currentSummary?: BookingSummaryData,
): ChatResponsePayload {
  const q = userText.trim().toLowerCase();

  // 1. 제거(쏙오프) 문의
  if (q.includes("제거") || q.includes("쏙오프") || q.includes("오프")) {
    return {
      success: true,
      message:
        "네! 기존 젤 제거(타샵 쏙오프)는 15,000원이 추가되며 약 30분의 시술 시간이 더 소요됩니다.\n\n기본 젤네일과 함께 진행 시 총 70,000원(약 90분 소요)으로 안내해 드립니다. 오늘 저녁 17:30 또는 18:00 중 편하신 시간대로 예약 도와드릴까요?",
      summary: {
        ...currentSummary,
        menuName: currentSummary?.menuName || "기본 젤네일",
        addons: Array.from(new Set([...(currentSummary?.addons || []), "타샵 쏙오프(제거)"])),
        totalPrice: (currentSummary?.totalPrice || 55000) + 15000,
        durationMinutes: (currentSummary?.durationMinutes || 60) + 30,
        isComplete: false,
        notes: "기본 젤네일 + 타샵 쏙오프 조율 중",
      },
    };
  }

  // 2. 시간대/마감 문의 (7시, 8시 등)
  if (q.includes("8시") || q.includes("20시") || q.includes("늦은")) {
    return {
      success: true,
      message:
        "저희 매장은 오후 8시(20:00)에 영업이 마감되며, 시술 시간을 고려하여 마지막 예약 시작은 오후 6시 30분(18:30)까지만 가능합니다 🥲\n\n대신 오늘 오후 5시 30분(17:30)이나 6시(18:00), 혹은 내일 오후 시간대는 어떠실까요?",
      summary: {
        ...currentSummary,
        isComplete: false,
        notes: "마감 시간 안내 및 17:30 / 18:00 대안 제안",
      },
    };
  }

  // 3. 내일 일정 문의
  if (q.includes("내일")) {
    return {
      success: true,
      message:
        "네, 내일로 안내해 드리겠습니다!\n내일 예약 가능한 시간대는 오전 11:00, 오후 14:00, 15:30, 17:30입니다.\n\n원하시는 시술 메뉴와 함께 편하신 시간을 알려주시면 바로 확정해 드리겠습니다.",
      summary: {
        ...currentSummary,
        date: "내일",
        isComplete: false,
        notes: "내일 일정 조율 중 (11:00, 14:00, 15:30 가능)",
      },
    };
  }

  // 4. 케어 / 가격 / 소요시간 문의
  if (q.includes("케어") || q.includes("얼마") || q.includes("걸려")) {
    return {
      success: true,
      message:
        "기본 케어는 25,000원이며 약 30분이 소요됩니다. 꼼꼼한 큐티클 정리와 손톱 쉐입 교정, 영양 케어가 포함되어 있습니다.\n\n오늘 바로 시술 원하시면 17:30 타임에 바로 예약 가능합니다. 예약해 드릴까요?",
      summary: {
        ...currentSummary,
        menuName: "기본 케어",
        totalPrice: 25000,
        durationMinutes: 30,
        isComplete: false,
        notes: "기본 케어 안내 (25,000원 / 30분 소요)",
      },
    };
  }

  // 5. 확정 또는 진행 요청 ("좋아요", "그렇게", "네", "진행")
  if (
    q.includes("좋아") ||
    q.includes("그렇게") ||
    q.includes("진행") ||
    q.includes("확정") ||
    q.includes("예약해")
  ) {
    return {
      success: true,
      message:
        "감사합니다! 고객님의 소중한 예약이 매장 일정에 맞추어 깔끔하게 조율 완료되었습니다 🎉\n\n우측 '실시간 예약 조율 요약'에 조율된 조건이 정리되었으며, 매장 원장님 시스템으로 실시간 전달됩니다.",
      summary: {
        customerName: currentSummary?.customerName || "체험 고객",
        menuName: currentSummary?.menuName || "기본 젤네일",
        addons: currentSummary?.addons || [],
        date: currentSummary?.date || "오늘",
        time: currentSummary?.time || "17:30",
        durationMinutes: currentSummary?.durationMinutes || 60,
        totalPrice: currentSummary?.totalPrice || 55000,
        isComplete: true,
        notes: "체험 예약 조율 완료",
      },
    };
  }

  // 기본 당일 예약 안내
  return {
    success: true,
    message:
      "모모네일 오늘 예약 현황을 확인했습니다!\n\n현재 오늘 저녁에는 17:30과 18:00에 예약이 가능합니다. 기본 젤네일(55,000원)을 원하시면 기존 젤 제거가 필요한지 함께 말씀해 주시면 정확한 시간과 금액을 안내해 드리겠습니다.",
    summary: {
      ...currentSummary,
      menuName: currentSummary?.menuName || "기본 젤네일",
      date: "오늘",
      time: "17:30",
      totalPrice: currentSummary?.totalPrice || 55000,
      durationMinutes: currentSummary?.durationMinutes || 60,
      isComplete: false,
      notes: "오늘 저녁 17:30 / 18:00 추천 슬롯 조율 중",
    },
  };
}

export const sendBookingChatMessage = createServerFn({ method: "POST" })
  .validator((d: SendChatInput) => d)
  .handler(async ({ data }): Promise<ChatResponsePayload> => {
    const apiKey = process.env["GEMINI_API_KEY"] || process.env["VITE_GEMINI_API_KEY"];
    const lastUserMessage = data.history.slice(-1)[0]?.content || "";

    if (!apiKey) {
      console.warn("GEMINI_API_KEY is not set. Serving deterministic booking response.");
      return getDeterministicBookingFallback(lastUserMessage, data.currentSummary);
    }

    // 최근 대화 8턴까지만 유지하여 토큰 낭비 및 속도 저하 방지
    const recentHistory = data.history.slice(-8);

    // Gemini API Contents 형식으로 변환
    const contents = recentHistory.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content.trim().slice(0, 300) }], // 최대 300자 제한
    }));

    const systemPrompt = buildSystemPrompt();

    const requestBody = {
      contents,
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1024,
      },
    };

    const primaryModel = process.env["GEMINI_MODEL"] || "gemini-3.1-flash-lite";
    const modelsToTry = Array.from(new Set([primaryModel, "gemini-3.6-flash"]));

    for (const modelToUse of modelsToTry) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1/models/${modelToUse}:generateContent?key=${apiKey}`;
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          console.warn(`Gemini model ${modelToUse} returned status: ${response.status}`);
          continue;
        }

        const resData = (await response.json()) as {
          candidates?: Array<{
            content?: {
              parts?: Array<{ text?: string; thought?: boolean }>;
            };
          }>;
        };

        const textParts = (resData.candidates?.[0]?.content?.parts || [])
          .filter((p) => p.text && !p.thought)
          .map((p) => p.text || "");

        const rawText =
          (textParts.length > 0
            ? textParts.join("\n").trim()
            : resData.candidates?.[0]?.content?.parts?.[0]?.text?.trim()) ||
          "죄송합니다. 답변을 생성하지 못했습니다. 다시 말씀해 주시겠어요?";

        // JSON 블록 파싱 및 본문 메시지 분리
        const jsonMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
        let parsedSummary: BookingSummaryData = data.currentSummary || {
          isComplete: false,
        };
        let cleanMessage = rawText;

        if (jsonMatch && jsonMatch[1]) {
          try {
            const jsonStr = jsonMatch[1].trim();
            const parsed = JSON.parse(jsonStr) as Partial<BookingSummaryData>;
            parsedSummary = {
              customerName: parsed.customerName ?? data.currentSummary?.customerName,
              menuName: parsed.menuName ?? data.currentSummary?.menuName,
              addons: parsed.addons ?? data.currentSummary?.addons ?? [],
              date: parsed.date ?? data.currentSummary?.date,
              time: parsed.time ?? data.currentSummary?.time,
              durationMinutes: parsed.durationMinutes ?? data.currentSummary?.durationMinutes,
              totalPrice: parsed.totalPrice ?? data.currentSummary?.totalPrice,
              isComplete: Boolean(parsed.isComplete),
              notes: parsed.notes ?? data.currentSummary?.notes,
            };
            // JSON 코드 블록 제거 후 순수 대화 메시지만 남김
            cleanMessage = rawText.replace(/```(?:json)?[\s\S]*?```/g, "").trim();
          } catch (e) {
            console.warn("JSON summary parsing failed:", e);
          }
        }

        return {
          success: true,
          message: cleanMessage,
          summary: parsedSummary,
        };
      } catch (err: unknown) {
        console.warn(`Gemini model ${modelToUse} network error:`, err);
      }
    }

    // 모든 Gemini 모델 호출이 실패할 경우 결정론적 폴백 응답 제공
    console.warn("All Gemini models failed, serving deterministic booking fallback");
    return getDeterministicBookingFallback(lastUserMessage, data.currentSummary);
  });
