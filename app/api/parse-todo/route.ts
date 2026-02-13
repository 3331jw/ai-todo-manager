import { NextResponse } from "next/server"
import { generateText, Output } from "ai"
import { google } from "@ai-sdk/google"
import { z } from "zod"

/** 요청 본문 검증 스키마 */
const ParseTodoBodySchema = z.object({
  text: z
    .string()
    .min(1, "입력 내용이 비어 있습니다.")
    .max(500, "입력은 500자 이하여야 합니다."),
})

/** AI 구조화 출력 스키마 (TodoInput과 일치) */
const TodoParseSchema = z.object({
  title: z.string().describe("할 일의 제목, 간결하게"),
  description: z.string().describe("할 일에 대한 상세 설명"),
  due_date: z.string().describe("마감일시, ISO 8601 형식 (예: 2026-02-13T15:00:00.000Z). 시간이 없으면 해당일 09:00"),
  priority: z.enum(["high", "medium", "low"]).describe("문맥상 우선순위"),
  category: z.array(z.enum(["업무", "개인", "학습"])).min(1).describe("해당하는 카테고리 1개 이상"),
})

/**
 * 자연어 입력을 구조화된 할 일 데이터로 변환하는 API
 * @description Gemini(gemini-2.5-flash)로 파싱 후 TodoInput 형태로 반환
 */
export async function POST(request: Request) {
  try {
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY
    if (!apiKey) {
      console.error("[parse-todo] GOOGLE_GENERATIVE_AI_API_KEY가 설정되지 않았습니다.")
      return NextResponse.json(
        { error: "AI 서비스 설정이 올바르지 않습니다." },
        { status: 500 }
      )
    }

    const body = await request.json()
    const parsed = ParseTodoBodySchema.safeParse(body)
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "입력값이 올바르지 않습니다."
      return NextResponse.json({ error: message }, { status: 400 })
    }

    const { text } = parsed.data
    const today = new Date()
    const todayStr = today.toISOString().slice(0, 10)

    const { output } = await generateText({
      model: google("gemini-2.5-flash"),
      output: Output.object({
        name: "ParsedTodo",
        description: "자연어에서 추출한 할 일 구조화 데이터",
        schema: TodoParseSchema,
      }),
      prompt: `당신은 한국어 자연어로 입력된 할 일 문장을 구조화된 데이터로 변환하는 도우미입니다.

오늘 날짜: ${todayStr} (ISO 기준)

다음 규칙을 지켜 주세요.
1. title: 문장의 핵심 할 일 제목만 간결하게 (예: "팀 회의 준비")
2. description: 사용자가 입력한 문장을 바탕으로 상세 설명을 한 문장으로 작성
3. due_date: 문장에서 날짜·시간을 추출해 ISO 8601 형식으로 출력. "내일", "다음 주 월요일" 등은 오늘(${todayStr}) 기준으로 계산. **시간이 명시되지 않으면 해당일 09:00** (예: 2026-02-13T09:00:00.000Z)
4. priority: 문맥으로 판단. "중요한", "긴급", "꼭" 등이 있으면 high, "가능하면", "여유 있으면"이면 low, 그 외 medium
5. category: 문맥으로 판단. 회의·업무·프로젝트 → ["업무"], 공부·강의·학습 → ["학습"], 일상·개인일 → ["개인"]. 여러 개 해당 시 모두 포함

사용자 입력:
"${text}"

위 입력에서 추출한 할 일 데이터만 JSON으로 출력하세요.`,
    })

    if (!output) {
      return NextResponse.json(
        { error: "AI가 할 일을 추출하지 못했습니다. 입력을 조금 더 구체적으로 적어 주세요." },
        { status: 422 }
      )
    }

    /** 시간이 없으면 09:00으로 설정 */
    let dueDate = output.due_date
    if (/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      dueDate = `${dueDate}T09:00:00.000Z`
    } else if (!/T\d{2}:\d{2}/.test(dueDate)) {
      const datePart = dueDate.slice(0, 10)
      dueDate = `${datePart}T09:00:00.000Z`
    }

    const normalized = {
      title: output.title.trim(),
      description: output.description?.trim() ?? "",
      due_date: dueDate,
      priority: output.priority,
      category: Array.isArray(output.category) ? output.category : [output.category].filter(Boolean),
      completed: false,
    }

    if (!normalized.category.length) {
      normalized.category = ["개인"]
    }

    return NextResponse.json(normalized)
  } catch (err) {
    console.error("[parse-todo]", err)
    const message =
      err instanceof Error ? err.message : "할 일 변환 중 오류가 발생했습니다."
    return NextResponse.json(
      { error: message.includes("API key") ? "AI API 설정을 확인해 주세요." : "할 일을 변환하지 못했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 500 }
    )
  }
}
