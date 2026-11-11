import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Sentry test event to verify connection
    Sentry.captureMessage("체크온(CheckOn) 센트리 모니터링 연동 테스트 성공!", "info");
    return NextResponse.json({
      success: true,
      message: "체크온 센트리 테스트 이벤트가 성공적으로 전송되었습니다.",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    Sentry.captureException(error);
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 },
    );
  }
}

