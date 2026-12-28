export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class OllamaError extends Error {}

const getBaseUrl = () => process.env.OLLAMA_URL || 'http://localhost:11434';
const getPreferredModel = () => process.env.OLLAMA_MODEL || 'llama3.2';

// Reasoning models (qwen3, deepseek-r1, ...) emit a long hidden "thinking" chain
// before answering, which is painfully slow on CPU. Disable it for snappy replies.
const THINKING_MODELS = /qwen3|deepseek-r1|qwq|magistral|reason/i;

let resolvedModel: string | null = null;

const listModels = async (): Promise<string[]> => {
  const res = await fetch(`${getBaseUrl()}/api/tags`, { signal: AbortSignal.timeout(3000) });
  if (!res.ok) throw new OllamaError(`Ollama returned ${res.status} when listing models`);
  const data = (await res.json()) as { models?: { name?: string }[] };
  return (data.models || []).map((m) => m.name).filter((name): name is string => !!name);
};

const resolveModel = async (): Promise<string> => {
  if (resolvedModel) return resolvedModel;

  const preferred = getPreferredModel();
  const available = await listModels();

  if (available.length === 0) {
    throw new OllamaError(`No Ollama models are installed. Run "ollama pull ${preferred}" on the server.`);
  }

  const exact = available.find((name) => name === preferred);
  const sameFamily = available.find((name) => name.split(':')[0] === preferred.split(':')[0]);
  resolvedModel = exact || sameFamily || available[0];
  return resolvedModel;
};

export const isOllamaAvailable = async (): Promise<boolean> => {
  try {
    await listModels();
    return true;
  } catch {
    return false;
  }
};

export const chatWithOllama = async (messages: ChatMessage[]): Promise<string> => {
  const model = await resolveModel();

  const body: Record<string, unknown> = {
    model,
    messages,
    stream: false,
    options: { temperature: 0.6 },
  };
  if (THINKING_MODELS.test(model)) body.think = false;

  const res = await fetch(`${getBaseUrl()}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    resolvedModel = null;
    throw new OllamaError(`Ollama error ${res.status}: ${text.slice(0, 300)}`);
  }

  const data = (await res.json()) as { message?: { content?: string } };
  const reply = data.message?.content;
  if (!reply || !reply.trim()) throw new OllamaError('Ollama returned an empty response');
  return reply.trim();
};
