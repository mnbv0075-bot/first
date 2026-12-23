import { isUrgent } from "@/lib/agent";
import { toCurrent } from "@/lib/design";
import { askDesign } from "@/lib/design-agent";
import { createGenerate, explainError, MODEL, NO_KEY } from "@/lib/gemini";
import { createLimiter } from "@/lib/rate-limit";

export const maxDuration = 60;

const MAX_REQUEST = 200;
const allow = createLimiter();

const fail = (status: number, message: string) => Response.json({ message }, { status });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const text = typeof body?.request === "string" ? body.request.trim() : "";
  if (!text || text.length > MAX_REQUEST) return fail(400, `부탁할 내용을 ${MAX_REQUEST}자 이내로 입력해 주세요.`);
  if (isUrgent(text)) return Response.json({ urgent: true });
  if (body.consent !== true) return fail(400, "AI에 내용을 보내는 데 동의해 주세요.");
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fail(503, NO_KEY);

  const user = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!allow(user)) return fail(429, "10초 뒤에 다시 시도해 주세요. 하루에 20번까지 사용할 수 있습니다.");

  // 부탁한 내용은 기록하지 않는다
  const startedAt = Date.now();
  const runId = crypto.randomUUID().slice(0, 8);
  const log = (event: string) => console.log(`[${new Date().toISOString()}] design ${runId} ${event}`);
  try {
    log("요청 시작");
    const design = await askDesign({
      request: text, current: toCurrent(body.current), model: MODEL, generate: createGenerate(apiKey, 50_000), log,
    });
    log(`완료: ${Date.now() - startedAt}ms`);
    return Response.json({ design });
  } catch (error) {
    const { status, message } = explainError(error, log, "디자인을 만들지 못했어요. 다른 말로 다시 부탁해 주세요.");
    return fail(status, message);
  }
}
