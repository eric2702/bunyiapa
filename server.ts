import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';

const ALLOWED_AUDIO_MIMES = new Map<string, string>([
  ['audio/wav', 'audio/wav'],
  ['audio/wave', 'audio/wav'],
  ['audio/x-wav', 'audio/wav'],
  ['audio/webm', 'audio/webm'],
  ['audio/mp3', 'audio/mp3'],
  ['audio/mpeg', 'audio/mp3'],
  ['audio/mp4', 'audio/mp4'],
  ['audio/m4a', 'audio/mp4'],
  ['audio/x-m4a', 'audio/mp4'],
  ['audio/ogg', 'audio/ogg'],
  ['audio/aac', 'audio/aac'],
]);

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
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

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const retryable = status === 429 || (typeof status === 'number' && status >= 500);
      if (!retryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
    }
  }
  throw lastError;
}

function normalizeMime(raw: string): string {
  return raw.split(';')[0].trim().toLowerCase();
}

function parseErrorMessage(err: unknown): { status: number; message: string } {
  const status = typeof (err as { status?: number })?.status === 'number'
    ? (err as { status: number }).status
    : 500;
  const rawMessage = err instanceof Error ? err.message : 'Unexpected server error.';

  if (status === 401 || status === 403 || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Rate limit reached on Gemini API. Please wait a moment and try again.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

const DIAGNOSIS_SCHEMA = {
  type: Type.OBJECT,
  required: [
    'headline',
    'safetyLevel',
    'safetyTitle',
    'safetyAction',
    'acousticObservations',
    'signalQualityNote',
    'causes',
    'fairCostEstimate',
    'antiScamChecklist',
    'mechanicScript',
    'followUpQuestion',
  ],
  properties: {
    headline: {
      type: Type.STRING,
      description: 'Concise 4-9 word diagnostic headline naming the primary acoustic finding.',
    },
    safetyLevel: {
      type: Type.STRING,
      enum: ['SAFE', 'CAUTION', 'DANGER'],
      description: 'DANGER if immediate electrical/fire/brake/seizure risk; CAUTION if needs prompt inspection; SAFE if minor and monitorable.',
    },
    safetyTitle: {
      type: Type.STRING,
      description: 'Short clear safety verdict title.',
    },
    safetyAction: {
      type: Type.STRING,
      description: 'Specific immediate physical action the user should take right now.',
    },
    acousticObservations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 4 concrete acoustic cues heard in the audio (rhythm, pitch, metallic/electrical texture, repetition interval).',
    },
    signalQualityNote: {
      type: Type.STRING,
      description: 'Honest 1-sentence note about audio clarity and diagnostic certainty limits.',
    },
    causes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['name', 'likelihood', 'confidencePercent', 'explanation', 'diyCheck'],
        properties: {
          name: {
            type: Type.STRING,
            description: 'Specific part or fault name, including common local workshop terminology where helpful.',
          },
          likelihood: {
            type: Type.STRING,
            enum: ['High', 'Medium', 'Low'],
          },
          confidencePercent: {
            type: Type.INTEGER,
            description: 'Honest probability percentage between 10 and 90.',
          },
          explanation: {
            type: Type.STRING,
            description: 'Clear 1-2 sentence explanation of why this fault produces the heard sound.',
          },
          diyCheck: {
            type: Type.STRING,
            description: 'One safe, non-destructive verification the user can do without tools or electrical danger.',
          },
        },
      },
      description: 'Exactly 3 ranked probable causes ordered from most likely to least likely.',
    },
    fairCostEstimate: {
      type: Type.OBJECT,
      required: ['minIdr', 'maxIdr', 'breakdown'],
      properties: {
        minIdr: {
          type: Type.INTEGER,
          description: 'Realistic minimum repair cost in Indonesian Rupiah (IDR), e.g., 75000.',
        },
        maxIdr: {
          type: Type.INTEGER,
          description: 'Realistic maximum repair cost in Indonesian Rupiah (IDR), e.g., 250000.',
        },
        breakdown: {
          type: Type.STRING,
          description: 'Brief breakdown of spare parts vs technician labor in IDR.',
        },
      },
    },
    antiScamChecklist: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 4 sharp, practical questions or red-flag checks to prevent unnecessary upsells or overcharging at a repair shop.',
    },
    mechanicScript: {
      type: Type.STRING,
      description: 'Polite, confident, ready-to-send WhatsApp or in-person message describing the symptom so the technician knows the user is informed.',
    },
    followUpQuestion: {
      type: Type.STRING,
      description: 'One targeted yes/no or short-answer clarifying question to narrow down the top two causes.',
    },
  },
};

const REFINE_SCHEMA = {
  type: Type.OBJECT,
  required: [
    'updatedSummary',
    'mostLikelyCause',
    'updatedSafetyLevel',
    'nextStep',
    'updatedCostNote',
  ],
  properties: {
    updatedSummary: {
      type: Type.STRING,
      description: '2-3 sentences updating the diagnosis based on the user answer.',
    },
    mostLikelyCause: {
      type: Type.STRING,
      description: 'Refined primary suspect fault name.',
    },
    updatedSafetyLevel: {
      type: Type.STRING,
      enum: ['SAFE', 'CAUTION', 'DANGER'],
    },
    nextStep: {
      type: Type.STRING,
      description: 'Specific next step to take now.',
    },
    updatedCostNote: {
      type: Type.STRING,
      description: 'Whether the expected Indonesian repair cost shifts higher, lower, or stays in the same range.',
    },
  },
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/diagnose', async (req, res) => {
    try {
      const {
        audioBase64,
        audioMimeType,
        photoBase64,
        photoMimeType,
        deviceCategory,
        symptomNote,
        language,
        acousticFeatures,
      } = req.body ?? {};

      if (typeof audioBase64 !== 'string' || audioBase64.length < 100) {
        res.status(400).json({ error: 'Valid audio data is required for diagnosis.' });
        return;
      }
      if (audioBase64.length > 16_000_000) {
        res.status(413).json({ error: 'Audio clip is too large. Keep recordings under 15 seconds.' });
        return;
      }

      const cleanAudioMime = ALLOWED_AUDIO_MIMES.get(
        normalizeMime(typeof audioMimeType === 'string' ? audioMimeType : 'audio/wav')
      );
      if (!cleanAudioMime) {
        res.status(400).json({ error: `Unsupported audio format: ${String(audioMimeType)}` });
        return;
      }

      const lang = language === 'en' ? 'en' : 'id';
      const safeDevice = typeof deviceCategory === 'string' && deviceCategory.trim()
        ? deviceCategory.trim().slice(0, 60)
        : 'other';
      const safeSymptom = typeof symptomNote === 'string' ? symptomNote.trim().slice(0, 500) : '';

      const parts: Array<
        | { inlineData: { mimeType: string; data: string } }
        | { text: string }
      > = [
        {
          inlineData: {
            mimeType: cleanAudioMime,
            data: audioBase64,
          },
        },
      ];

      if (typeof photoBase64 === 'string' && photoBase64.length > 100) {
        const cleanPhotoMime = normalizeMime(
          typeof photoMimeType === 'string' ? photoMimeType : 'image/jpeg'
        );
        if (ALLOWED_IMAGE_MIMES.has(cleanPhotoMime)) {
          parts.push({
            inlineData: {
              mimeType: cleanPhotoMime,
              data: photoBase64,
            },
          });
        }
      }

      const telemetryText = acousticFeatures && typeof acousticFeatures === 'object'
        ? `Measured local acoustic telemetry:
- Duration: ${Number(acousticFeatures.durationSec || 0)} s
- RMS loudness: ${Number(acousticFeatures.rmsDb || -30)} dBFS
- Dominant frequency band: ${Number(acousticFeatures.dominantHz || 0)} Hz
- Transient impulse rate: ${Number(acousticFeatures.impulsesPerSec || 0)} impulses/sec
- Signal clarity flag: ${String(acousticFeatures.signalQuality || 'clear')}`
        : 'No local acoustic telemetry provided.';

      const outputLangInstruction =
        lang === 'id'
          ? 'Write ALL text fields in natural, clear, practical Bahasa Indonesia (using familiar Indonesian workshop/appliance terms like bengkel, kampas rem, rumah roller CVT, relay PTC, kapasitor, bearing, steker, etc.). Keep safetyLevel strictly as SAFE, CAUTION, or DANGER and likelihood strictly as High, Medium, or Low.'
          : 'Write ALL text fields in clear, practical English (including helpful local Indonesian workshop part names in parentheses when relevant for repair shops in Indonesia). Keep safetyLevel strictly as SAFE, CAUTION, or DANGER and likelihood strictly as High, Medium, or Low.';

      parts.push({
        text: `Listen carefully to the attached raw audio recording${photoBase64 ? ' and inspect the attached photo' : ''}.
Device category: ${safeDevice}
User symptom note: ${safeSymptom || 'None provided'}
${telemetryText}

Task:
1. Analyze the actual acoustic characteristics you hear in the audio clip (pitch, hum frequency, clicking interval, metallic rattle, arcing crackle, squeal, etc.).
2. Assess immediate physical/electrical/road safety FIRST. If electrical arcing, burning/crackling outlet noise, or severe brake/bearing failure is indicated, set safetyLevel to DANGER.
3. Provide exactly 3 ranked probable causes with honest confidence percentages (never claim 100% certainty from phone audio).
4. Provide realistic Indonesian Rupiah (IDR) repair cost ranges for typical local Indonesian repair shops (bengkel / teknisi AC / servis kulkas / tukang listrik).
5. Write a sharp anti-overcharge checklist ("anti-getok harga") and a polite, informed message the user can send to a mechanic/technician.
6. End with 1 high-value clarifying follow-up question to narrow down the diagnosis.

${outputLangInstruction}`,
      });

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: { parts },
          config: {
            systemInstruction:
              'You are BunyiApa, an honest, safety-first Indonesian everyday acoustic mechanic and home appliance diagnostic specialist. You listen to raw mechanical and electrical sounds to help everyday people understand what is wrong, stay safe, avoid unnecessary part swaps, and know fair local repair prices in IDR. Never fabricate certainty; always ground observations in the audio and context provided.',
            responseMimeType: 'application/json',
            responseSchema: DIAGNOSIS_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Model returned an empty diagnostic response.' });
        return;
      }

      const report = JSON.parse(rawText);
      res.json({ report });
    } catch (err) {
      const { status, message } = parseErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/refine', async (req, res) => {
    try {
      const { report, deviceCategory, language, userAnswer } = req.body ?? {};
      if (!report || typeof userAnswer !== 'string' || !userAnswer.trim()) {
        res.status(400).json({ error: 'Previous report and user follow-up answer are required.' });
        return;
      }

      const lang = language === 'en' ? 'en' : 'id';
      const langPrompt =
        lang === 'id'
          ? 'Respond in clear, practical Bahasa Indonesia.'
          : 'Respond in clear, practical English.';

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: `Device category: ${String(deviceCategory || 'other')}
Initial diagnosis headline: ${String(report.headline || '')}
Initial safety level: ${String(report.safetyLevel || 'CAUTION')}
Initial top causes: ${JSON.stringify(report.causes || [])}
Follow-up question asked: ${String(report.followUpQuestion || '')}
User's follow-up answer / additional observation: ${userAnswer.trim().slice(0, 600)}

Refine the diagnosis based on this new observation. ${langPrompt} Keep updatedSafetyLevel strictly SAFE, CAUTION, or DANGER.`,
          config: {
            systemInstruction:
              'You are BunyiApa, a practical Indonesian acoustic mechanic refining an earlier sound diagnosis based on the user answering a follow-up check. Be concise, honest, and safety-first.',
            responseMimeType: 'application/json',
            responseSchema: REFINE_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Model returned an empty refinement response.' });
        return;
      }

      const refinement = JSON.parse(rawText);
      res.json({ refinement });
    } catch (err) {
      const { status, message } = parseErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BunyiApa server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
