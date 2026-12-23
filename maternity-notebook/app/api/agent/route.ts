import { guideById, isUrgent, runAgent, toNotebook } from "@/lib/agent";
import { createGenerate, explainError, MODEL, NO_KEY } from "@/lib/gemini";
import { todayInKorea } from "@/lib/pregnancy";
import { createLimiter } from "@/lib/rate-limit";

export const maxDuration = 60;

const MAX_QUESTION = 300;
const allow = createLimiter();

const fail = (status: number, message: string) => Response.json({ message }, { status });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question || question.length > MAX_QUESTION) return fail(400, `질문을 ${MAX_QUESTION}자 이내로 입력해 주세요.`);
  if (isUrgent(question)) return Response.json({ urgent: true });
  if (body.consent !== true) return fail(400, "AI에 정보를 보내는 데 동의해 주세요.");
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fail(503, NO_KEY);

  const user = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!allow(user)) return fail(429, "10초 뒤에 다시 시도해 주세요. 하루에 20번까지 사용할 수 있습니다.");

  // 질문, 수치, 날짜 같은 내용은 기록하지 않는다
  const startedAt = Date.now();
  const runId = crypto.randomUUID().slice(0, 8);
  const log = (event: string) => console.log(`[${new Date().toISOString()}] agent ${runId} ${event}`);
  const today = todayInKorea();

  try {
    log("요청 시작");
    const { plan, proposal, tools } = await runAgent({
      question,
      today,
      model: MODEL,
      notebook: toNotebook(body.notebook, today),
      createMessage: createGenerate(apiKey, 50_000),
      log,
    });
    log(`완료: 준비 ${plan.checks.length}개, ${Date.now() - startedAt}ms`);
    return Response.json({
      summary: plan.summary,
      checks: plan.checks.map(({ guideId, reason }) => {
        const { title, source, url } = guideById(guideId)!;
        return { title, reason, source, url };
      }),
      questions: plan.questions,
      proposal,
      tools,
    });
  } catch (error) {
    const { status, message } = explainError(error, log, "준비 목록을 만들지 못했어요. 잠시 후 다시 시도해 주세요.");
    return fail(status, message);
  }
}
