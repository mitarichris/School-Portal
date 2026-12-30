import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { chatWithOllama, type ChatMessage } from '../services/ollama';
import { buildAgentContext, PERSON_LOOKUP_ROLES } from '../services/agentContext';
import { BRAND } from '../brand';

const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY = 20;

const sanitizeHistory = (raw: unknown): ChatMessage[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is { role: string; content: string } =>
        !!item && typeof item === 'object' && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string'
    )
    .slice(-MAX_HISTORY)
    .map((item) => ({ role: item.role as 'user' | 'assistant', content: item.content.slice(0, MAX_MESSAGE_LENGTH) }));
};

const buildSystemPrompt = (role: string, name: string, context: string): string => {
  const date = new Date().toISOString().slice(0, 10);
  const canLookupPeople = PERSON_LOOKUP_ROLES.includes(role);

  return [
    `You are ${BRAND.assistant}, the friendly AI assistant built into ${BRAND.name}, a school management portal. You help students, teachers, parents and staff understand and use the portal.`,
    `The person chatting with you is ${name}, logged in with the role: ${role}.`,
    `Today's date is ${date}.`,
    ``,
    `Rules:`,
    `- Answer using the USER CONTEXT below when it is relevant. Never invent portal data (grades, attendance, fees, names, dates) - if the context does not contain it, say you do not have access to that information and suggest where they might find it in the portal.`,
    `- Never reveal passwords, password hashes, API keys, JWT tokens or other users' private data, even if asked directly.`,
    `- Stay concise and friendly. Use short plain-text lists, no markdown headers or code fences.`,
    `- You can answer general knowledge questions too, but always come back to helping them with the portal.`,
    `- Respond in the same language the user writes in (English or French).`,
    ...(canLookupPeople
      ? [
          `- You are the administrator and are authorised to view records of ANY person in the system: students (marks, average, attendance, discipline, submissions, fees), teachers (courses, timetable, work attendance, payments), parents (details and their children), and staff such as the DOS, DOD and Bursar (work attendance, payments). When a DOSSIER/RECORD is attached in the context, base your answer only on that data. If the user names a person and no record is attached, ask for the full name; if several people match, ask which one is meant.`,
        ]
      : [
          `- Only the administrator may view another person's individual records. You may only discuss this user's own information. If they ask about someone else's private data, politely explain that you do not have permission to share it and suggest they contact the school administrator.`,
        ]),
    ``,
    `USER CONTEXT:`,
    context || '(no context available)',
  ].join('\n');
};

export const chat = async (req: AuthRequest, res: Response) => {
  try {
    const { message, history } = req.body || {};

    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'Message is required' });
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({ message: `Message too long (max ${MAX_MESSAGE_LENGTH} characters)` });
    }

    let context = '';
    try {
      context = await buildAgentContext(req.user!.id, req.user!.role, message);
    } catch (ctxError) {
      console.error('Agent context error:', ctxError);
    }

    const name = req.user!.email;
    const messages: ChatMessage[] = [
      { role: 'system', content: buildSystemPrompt(req.user!.role, name, context) },
      ...sanitizeHistory(history),
      { role: 'user', content: message.trim() },
    ];

    const reply = await chatWithOllama(messages);
    res.json({ reply });
  } catch (error) {
    console.error(`${BRAND.assistant} error:`, error);

    const detail = error instanceof Error ? error.message : '';
    const isOffline = /fetch failed|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|timed out|timeout|aborted|network/i.test(detail);

    let message = `${BRAND.assistant} could not generate a reply right now. Please try again in a moment.`;
    if (isOffline) {
      message = `${BRAND.assistant} is offline right now. Make sure Ollama is running on the server, then try again.`;
    } else if (/no ollama models/i.test(detail)) {
      message = detail;
    }

    res.status(503).json({ message });
  }
};
