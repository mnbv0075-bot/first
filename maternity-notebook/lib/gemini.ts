import { ApiError, GoogleGenAI, type GenerateContentParameters } from "@google/genai";

// 서버에서만 쓴다. 무료 등급이 있고 응답이 빠른 작은 모델을 쓴다
export const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
export const NO_KEY = "Gemini API 키가 없습니다. .env.local에 GEMINI_API_KEY를 넣고 서버를 다시 시작해 주세요.";

export function createGenerate(apiKey: string, totalMs: number) {
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: 25_000, retryOptions: { attempts: 2, httpStatusCodes: [500, 502, 503, 504] } },
  });
  const abortSignal = AbortSignal.timeout(totalMs);
  return (params: GenerateContentParameters) =>
    client.models.generateContent({ ...params, config: { ...params.config, abortSignal } });
}

// 로그에는 상태 번호만 남기고, 사용자에게는 할 일을 알려 준다
export function explainError(error: unknown, log: (event: string) => void, fallback: string) {
  if (!(error instanceof ApiError)) {
    log(`오류: ${(error as Error).message}`);
    return { status: 502, message: fallback };
  }
  log(`오류: API ${error.status}`);
  if (error.status === 429) {
    return { status: 429, message: "Gemini 무료 사용량을 넘었습니다. 1분 뒤에 다시 시도하고, 계속 안 되면 내일 다시 써 주세요." };
  }
  if (error.status === 401 || error.status === 403 || /api key/i.test(error.message)) {
    return { status: 502, message: "Gemini API 키가 올바른지 확인해 주세요. 방금 만든 키라면 1분 뒤에 다시 시도해 주세요." };
  }
  if (error.status === 503 || error.status === 504) {
    return { status: 502, message: "지금 Gemini 이용자가 많습니다. 잠시 후 다시 시도해 주세요." };
  }
  return { status: 502, message: fallback };
}
