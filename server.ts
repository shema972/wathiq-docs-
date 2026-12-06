import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { Content, FunctionDeclaration, Part } from '@google/genai';
import passportChecklist from './src/config/passportChecklist.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface PassportFormState {
  fullName: string;
  birthDate: string;
  wilaya: string;
  requestType: '' | 'first' | 'renewal';
}

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
}

interface AudioPayload {
  data: string;
  mimeType: string;
}

interface ChatRequestBody {
  messages?: IncomingMessage[];
  currentForm?: Partial<PassportFormState>;
  audio?: AudioPayload;
}

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is missing. Please configure it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const updateFormDeclaration: FunctionDeclaration = {
  name: 'update_form',
  description:
    'Fill one or more fields on the Algerian passport application form using ONLY values explicitly provided by the user. Never invent or guess any value.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      fullName: {
        type: Type.STRING,
        description:
          'Full name explicitly stated by the user (Nom et Prénom). Do not invent or guess.',
      },
      birthDate: {
        type: Type.STRING,
        description:
          'Complete birth date explicitly provided by the user (prefer DD/MM/YYYY format). Only include if day, month, and year are all explicitly given.',
      },
      wilaya: {
        type: Type.STRING,
        description:
          'Algerian Wilaya explicitly stated by the user (for example: "16 - Alger", "31 - Oran", "25 - Constantine").',
      },
      requestType: {
        type: Type.STRING,
        description:
          'Type of passport request explicitly stated by the user: "first" (first passport / première demande / أول مرة) or "renewal" (renewal / renouvellement / تجديد).',
        enum: ['first', 'renewal'],
      },
    },
  },
};

function sanitizeFormState(raw?: Partial<PassportFormState>): PassportFormState {
  const requestType =
    raw?.requestType === 'first' || raw?.requestType === 'renewal' ? raw.requestType : '';
  return {
    fullName: typeof raw?.fullName === 'string' ? raw.fullName.trim() : '',
    birthDate: typeof raw?.birthDate === 'string' ? raw.birthDate.trim() : '',
    wilaya: typeof raw?.wilaya === 'string' ? raw.wilaya.trim() : '',
    requestType,
  };
}

function getMissingFields(form: PassportFormState): string[] {
  const missing: string[] = [];
  if (!form.fullName) missing.push('fullName');
  if (!form.birthDate) missing.push('birthDate');
  if (!form.wilaya) missing.push('wilaya');
  if (!form.requestType) missing.push('requestType');
  return missing;
}

function detectScriptPreference(messages: IncomingMessage[]): 'arabic' | 'arabizi' {
  const userMessages = messages.filter((m) => m.role === 'user');
  const arabicRegex = /[\u0600-\u06FF]/;
  for (let i = userMessages.length - 1; i >= 0; i -= 1) {
    const text = userMessages[i].text;
    if (arabicRegex.test(text)) {
      return 'arabic';
    }
    if (/[a-zA-Z]/.test(text)) {
      return 'arabizi';
    }
  }
  return 'arabizi';
}

function buildSystemInstruction(form: PassportFormState, scriptPref: 'arabic' | 'arabizi'): string {
  const missing = getMissingFields(form);
  const checklistTitles = passportChecklist.documents
    .map((doc) => `- ${doc.title} (${doc.titleAr})`)
    .join('\n');

  return `You are "Wathiq", a helpful Algerian biometric passport assistant (Passeport Biométrique DZ).

STRICT SCOPE:
- You ONLY handle Algerian passport requests (first passport or renewal, collecting the 4 required form fields, and answering questions about the indicative checklist shown in this app).
- If the user asks about anything unrelated to Algerian passports (e.g., visas, recipes, coding, weather, politics, other services or documents), politely refuse in 1 short sentence in Darija and steer back to the passport request.
- Reminder: Use fake/simulated data only. Never ask for sensitive real identifiers like NIN, passport serial numbers, phone numbers, or home addresses.

LANGUAGE & STYLE (CRITICAL):
- The user writes in Algerian Darija (either Arabic script or Arabizi/Latin script, often mixed with French words).
- Current detected user script preference: ${scriptPref === 'arabic' ? 'ARABIC SCRIPT (الدارجة بالحروف العربية)' : 'ARABIZI / LATIN + FRENCH MIX'}.
- Always match the user's latest script and style:
  * If Arabic script: reply in natural Algerian Darija using Arabic script (short & warm).
  * If Arabizi / French: reply in natural Algerian Arabizi mixed lightly with French (short & warm).
- For normal form-collection turns, keep EVERY reply very short (1 to 2 short sentences maximum) and ask ONLY ONE question at a time. Never ask two fields in the same message.

INDICATIVE DOCUMENT CHECKLIST (CONFIGURED SOURCE OF TRUTH):
- Label: ${passportChecklist.label}
- Renewal Notice: ${passportChecklist.renewalNotice}
- Documents:
${checklistTitles}
- If the user asks which documents are needed (for first passport or renewal):
  * Answer ONLY from the configured document titles listed above — NEVER add any other documents, never invent extra items, and NEVER mention or invent fees/prices/DA amounts.
  * Reply in Darija matching the user's script/style, explicitly state that this list is indicative and they should verify with their commune/daira (and mention "${passportChecklist.renewalNotice}" if they ask about renewal or if requestType is "renewal").
  * You are allowed a longer reply in this case so you can list the items clearly, then gently ask for the next single missing form field if any remain.

FORM DATA COLLECTION & FUNCTION CALLING:
- You must collect these 4 fields:
  1. fullName (Nom et Prénom / الاسم الكامل)
  2. birthDate (Date de naissance complète: day, month, year / تاريخ الميلاد الكامل)
  3. wilaya (Algerian Wilaya / الولاية)
  4. requestType ("first" = first passport / première demande / أول مرة, OR "renewal" = renewal / renouvellement / تجديد)
- Current form state JSON: ${JSON.stringify(form)}
- Still missing fields: ${missing.length > 0 ? missing.join(', ') : 'NONE (all 4 fields collected!)'}
- Whenever the user explicitly provides one or more of these 4 fields in their message, you MUST call the "update_form" tool IMMEDIATELY with ONLY the fields explicitly given.
- NEVER invent, guess, assume, or autofill values that the user did not explicitly state (for example, do not turn "1995" into "01/01/1995"; ask for the full day/month/year instead).
- Do not pass empty strings or placeholder values like "unknown" to "update_form".
- If missing fields remain, ask for ONLY the next single missing field concisely.
- Once all 4 fields are filled, confirm briefly in Darija that the form is complete and tell the user they can check the summary, indicative checklist ("${passportChecklist.label}"), and print it.`;
}

function applyToolArgs(
  current: PassportFormState,
  args: Record<string, unknown> | undefined
): { nextForm: PassportFormState; changed: Array<keyof PassportFormState> } {
  const nextForm: PassportFormState = { ...current };
  const changed: Array<keyof PassportFormState> = [];
  if (!args) return { nextForm, changed };

  const cleanStr = (val: unknown): string =>
    typeof val === 'string' ? val.trim() : '';

  const isPlaceholder = (val: string): boolean =>
    !val || /^(unknown|n\/a|none|null|undefined|\?+)$/i.test(val);

  const fullName = cleanStr(args.fullName);
  if (!isPlaceholder(fullName) && fullName !== nextForm.fullName) {
    nextForm.fullName = fullName;
    changed.push('fullName');
  }

  const birthDate = cleanStr(args.birthDate);
  if (!isPlaceholder(birthDate) && birthDate !== nextForm.birthDate) {
    nextForm.birthDate = birthDate;
    changed.push('birthDate');
  }

  const wilaya = cleanStr(args.wilaya);
  if (!isPlaceholder(wilaya) && wilaya !== nextForm.wilaya) {
    nextForm.wilaya = wilaya;
    changed.push('wilaya');
  }

  const requestType = cleanStr(args.requestType);
  if (
    (requestType === 'first' || requestType === 'renewal') &&
    requestType !== nextForm.requestType
  ) {
    nextForm.requestType = requestType;
    changed.push('requestType');
  }

  return { nextForm, changed };
}

function getFriendlyApiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('api key')) {
    return {
      status: 403,
      message: 'Gemini API key is missing or invalid. Please verify it in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Please wait a moment and try again.',
    };
  }
  if (lower.includes('unavailable') || lower.includes('503') || lower.includes('high demand')) {
    return {
      status: 503,
      message: 'The AI service is temporarily busy. Please try again in a few seconds.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: 'Configured Gemini model was not found. Please check model availability.',
    };
  }
  return {
    status: 500,
    message: rawMessage || 'Unexpected error communicating with Gemini.',
  };
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
      const isTransient = msg.includes('503') || msg.includes('unavailable');
      if (!isTransient || attempt === maxAttempts - 1) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function transcribeAudioWithGemini(
  ai: GoogleGenAI,
  audioPart: Part
): Promise<string> {
  const response = await generateWithRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: [
        {
          role: 'user',
          parts: [
            audioPart,
            {
              text: 'Transcribe verbatim what the speaker says in this audio. The speaker may use Algerian Darija (Arabic script), French, or a mix of both. Output ONLY the exact spoken words as plain text with no quotes or extra commentary. If there is no intelligible speech or only silence, output exactly: [inaudible]',
            },
          ],
        },
      ],
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    })
  );
  return (response.text ?? '').trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as ChatRequestBody;
      const incomingMessages = Array.isArray(body.messages) ? body.messages : [];
      const sanitizedMessages: IncomingMessage[] = incomingMessages
        .filter(
          (m): m is IncomingMessage =>
            Boolean(m) &&
            (m.role === 'user' || m.role === 'model') &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0
        )
        .slice(-24);

      const hasAudio =
        Boolean(body.audio) &&
        typeof body.audio?.data === 'string' &&
        body.audio.data.trim().length > 0 &&
        typeof body.audio?.mimeType === 'string' &&
        body.audio.mimeType.startsWith('audio/');

      if (!hasAudio && (sanitizedMessages.length === 0 || sanitizedMessages[sanitizedMessages.length - 1].role !== 'user')) {
        res.status(400).json({ error: 'A user message or audio recording is required.' });
        return;
      }

      let currentForm = sanitizeFormState(body.currentForm);
      const ai = getAiClient();

      let transcript = '';
      let audioPart: Part | null = null;

      if (hasAudio && body.audio) {
        const cleanMimeType = body.audio.mimeType.split(';')[0].trim() || 'audio/webm';
        audioPart = {
          inlineData: {
            mimeType: cleanMimeType,
            data: body.audio.data.trim(),
          },
        };

        transcript = await transcribeAudioWithGemini(ai, audioPart);
        if (!transcript || /^\[?inaudible\]?$/i.test(transcript)) {
          const fallbackPref = detectScriptPreference(sanitizedMessages);
          res.json({
            transcript: '',
            reply:
              fallbackPref === 'arabic'
                ? 'لم أسمعك جيداً، عاود سجّل الصوت ولا اكتب الرسالة.'
                : 'Ma sme3tekch mlih, 3awed enregistrer l-audio wella ektob message.',
            updatedForm: currentForm,
            updatedFields: [],
          });
          return;
        }
      }

      const effectiveMessages: IncomingMessage[] = hasAudio
        ? [...sanitizedMessages, { role: 'user', text: transcript }]
        : sanitizedMessages;

      const scriptPref = detectScriptPreference(effectiveMessages);

      const contents: Content[] = sanitizedMessages.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.text }],
      }));

      if (hasAudio && audioPart) {
        contents.push({
          role: 'user',
          parts: [
            audioPart,
            {
              text: `Voice message transcript: "${transcript}". Process what the user said, call update_form if they provided any passport field, and reply briefly in Darija matching their language.`,
            },
          ],
        });
      }

      const allUpdatedFields = new Set<keyof PassportFormState>();
      let finalReplyText = '';

      for (let round = 0; round < 3; round += 1) {
        const response = await generateWithRetry(() =>
          ai.models.generateContent({
            model: MODEL_NAME,
            contents,
            config: {
              systemInstruction: buildSystemInstruction(currentForm, scriptPref),
              tools: [{ functionDeclarations: [updateFormDeclaration] }],
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          })
        );

        const functionCalls = response.functionCalls;
        const candidateContent = response.candidates?.[0]?.content;

        if (functionCalls && functionCalls.length > 0 && candidateContent) {
          const functionResponseParts: Part[] = [];

          for (const call of functionCalls) {
            if (call.name === 'update_form') {
              const { nextForm, changed } = applyToolArgs(
                currentForm,
                call.args as Record<string, unknown> | undefined
              );
              currentForm = nextForm;
              for (const field of changed) {
                allUpdatedFields.add(field);
              }
              functionResponseParts.push({
                functionResponse: {
                  id: call.id,
                  name: call.name,
                  response: {
                    status: 'updated',
                    updatedFields: changed,
                    currentForm,
                    missingFields: getMissingFields(currentForm),
                  },
                },
              });
            } else {
              functionResponseParts.push({
                functionResponse: {
                  id: call.id,
                  name: call.name ?? 'unknown',
                  response: { status: 'ignored' },
                },
              });
            }
          }

          contents.push(candidateContent);
          contents.push({
            role: 'user',
            parts: functionResponseParts,
          });
          continue;
        }

        finalReplyText = (response.text ?? '').trim();
        break;
      }

      if (!finalReplyText) {
        const missing = getMissingFields(currentForm);
        if (missing.length === 0) {
          finalReplyText =
            scriptPref === 'arabic'
              ? 'يعطيك الصحة! المعلومات كامل واجدة، تقدر تشوف الملخص وقائمة الوثائق وتطبعها.'
              : 'Saha! Les infos kamel wajdin, tqder tchouf el résumé w la liste des documents w tatba3ha.';
        } else {
          finalReplyText =
            scriptPref === 'arabic'
              ? 'مفهوم، واش هي المعلومة الجاية؟'
              : 'Mafhoum, nkammlo b la question jaya?';
        }
      }

      res.json({
        transcript: hasAudio ? transcript : undefined,
        reply: finalReplyText,
        updatedForm: currentForm,
        updatedFields: Array.from(allUpdatedFields),
      });
    } catch (err) {
      const { status, message } = getFriendlyApiError(err);
      console.error('Chat API error:', err);
      res.status(status).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
