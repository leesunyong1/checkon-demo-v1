import { NextResponse } from "next/server";
import {
  AdminAssistantInput,
  AdminAssistantResponsePayload,
  getDeterministicFallbackResponse,
  buildAdminSystemPrompt,
} from "@/lib/gemini-admin-assistant-service";

export async function POST(req: Request) {
  try {
    const data: AdminAssistantInput = await req.json();
    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    const userQuestion = (data.question || "").trim();

    // 1. 실행(Mutation) 요청 사전 차단 가드 (LLM 호출 전 즉각 거부)
    const lowerQ = userQuestion.toLowerCase();
    if (
      lowerQ.includes("취소해") ||
      lowerQ.includes("취소 해") ||
      lowerQ.includes("변경해") ||
      lowerQ.includes("바꿔줘") ||
      lowerQ.includes("문자 보내") ||
      lowerQ.includes("메시지 보내") ||
      lowerQ.includes("환불")
    ) {
      return NextResponse.json(getDeterministicFallbackResponse(userQuestion));
    }

    // 2. API Key 없으면 즉각 결정론적 팩트 엔진으로 응답
    if (!apiKey) {
      console.warn("GEMINI_API_KEY is not set. Serving deterministic admin assistant response.");
      return NextResponse.json(getDeterministicFallbackResponse(userQuestion));
    }

    try {
      // 대화 이력 구성 (최근 6턴)
      const recentHistory = (data.history || []).slice(-6);
      const contents = [
        ...recentHistory.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content.slice(0, 300) }],
        })),
        {
          role: "user",
          parts: [{ text: userQuestion.slice(0, 300) }],
        },
      ];

      const systemPrompt = buildAdminSystemPrompt();
      const requestBody = {
        contents,
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        generationConfig: {
          temperature: 0.1, // Factual accuracy
          maxOutputTokens: 800,
        },
      };

      const primaryModel = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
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
            console.warn(
              `Admin Assistant Gemini model ${modelToUse} returned status: ${response.status}`,
            );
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
              : resData.candidates?.[0]?.content?.parts?.[0]?.text?.trim()) || "";
          if (rawText) {
            let relatedAction: { label: string; link: string } | undefined;
            if (lowerQ.includes("확인") || lowerQ.includes("문의") || lowerQ.includes("대화")) {
              relatedAction = { label: "문의 대화 확인하기", link: "/admin/conversations" };
            } else if (
              lowerQ.includes("예약") ||
              lowerQ.includes("일정") ||
              lowerQ.includes("취소") ||
              lowerQ.includes("매출")
            ) {
              relatedAction = { label: "예약 관리 바로가기", link: "/admin/reservations" };
            }

            const payload: AdminAssistantResponsePayload = {
              success: true,
              message: rawText,
              relatedAction,
            };
            return NextResponse.json(payload);
          }
        } catch (innerErr) {
          console.warn(`Admin Assistant call error for ${modelToUse}:`, innerErr);
        }
      }

      return NextResponse.json(getDeterministicFallbackResponse(userQuestion));
    } catch (err) {
      console.error("Critical error in Admin Assistant API route:", err);
      return NextResponse.json(getDeterministicFallbackResponse(userQuestion));
    }
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: "요청 처리 중 오류가 발생했습니다.",
      },
      { status: 500 }
    );
  }
}
