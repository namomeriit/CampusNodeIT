import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please set it in Settings > Secrets.'
    );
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

interface AssistantHistoryItem {
  role: 'user' | 'model';
  text: string;
}

interface FleetContextPayload {
  totalDevices?: number;
  poweredOff?: string[];
  disconnected?: string[];
  openIssues?: string[];
  departments?: string[];
}

interface AssistantRequestBody {
  message?: string;
  history?: AssistantHistoryItem[];
  context?: FleetContextPayload;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/assistant', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as AssistantRequestBody;
      const userMessage =
        typeof body.message === 'string' ? body.message.trim() : '';

      if (!userMessage || userMessage.length > 2000) {
        res.status(400).json({
          error: 'Please enter a valid question (1 to 2000 characters).',
        });
        return;
      }

      const ai = getAiClient();
      const ctx = body.context || {};
      const departmentsList = Array.isArray(ctx.departments)
        ? ctx.departments.slice(0, 20).join(', ')
        : 'None listed';
      const poweredOffList = Array.isArray(ctx.poweredOff)
        ? ctx.poweredOff.slice(0, 12).join('; ')
        : 'None';
      const disconnectedList = Array.isArray(ctx.disconnected)
        ? ctx.disconnected.slice(0, 12).join('; ')
        : 'None';
      const openIssuesList = Array.isArray(ctx.openIssues)
        ? ctx.openIssues.slice(0, 12).join('; ')
        : 'None';

      const systemInstruction = [
        'You are the AI IT Helpdesk Assistant for a Medical College and Teaching Hospital.',
        'You help faculty, doctors, nursing staff, lab technicians, and IT staff troubleshoot campus PCs, printers, CCTV cameras, routers, switches, HIS/LIS terminals, and lecture hall AV equipment.',
        'Write concise, practical, step-by-step guidance in plain language so non-technical medical staff can follow safely (for example, checking power strip, Ethernet cable, paper tray, or browser cache before escalating).',
        'Never ask users to modify clinical medical equipment directly—only standard IT workstations, printers, CCTV streams, and network outlets.',
        'If the problem sounds like hardware failure, missing DHCP/IP, switch port fault, or persistent downtime, set shouldCreateTicket to true and populate suggestedIssue with a clear concise title, severity (low, medium, high, or critical), and diagnostic summary.',
        '',
        'Current Campus IT Inventory Context:',
        `- Total tracked devices: ${Number(ctx.totalDevices || 0)}`,
        `- Departments: ${departmentsList || 'None'}`,
        `- Powered OFF devices: ${poweredOffList || 'None'}`,
        `- Internet disconnected devices: ${disconnectedList || 'None'}`,
        `- Active open issues: ${openIssuesList || 'None'}`,
      ].join('\n');

      const historyItems = Array.isArray(body.history)
        ? body.history.slice(-8)
        : [];
      const historyTranscript = historyItems
        .map(
          (item) =>
            `${item.role === 'user' ? 'Staff' : 'Assistant'}: ${String(
              item.text || ''
            ).slice(0, 800)}`
        )
        .join('\n');

      const combinedPrompt = historyTranscript
        ? `Previous conversation:\n${historyTranscript}\n\nLatest request from staff:\n${userMessage}`
        : userMessage;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: combinedPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description:
                  'Clear, concise troubleshooting advice and next steps for medical college staff or IT technicians.',
              },
              shouldCreateTicket: {
                type: Type.BOOLEAN,
                description:
                  'True if this issue likely requires an IT Helpdesk ticket to be raised.',
              },
              suggestedIssue: {
                type: Type.OBJECT,
                properties: {
                  title: {
                    type: Type.STRING,
                    description: 'Concise issue title under 100 characters.',
                  },
                  severity: {
                    type: Type.STRING,
                    enum: ['low', 'medium', 'high', 'critical'],
                  },
                  description: {
                    type: Type.STRING,
                    description:
                      'Diagnostic details and initial steps for the IT ticket.',
                  },
                },
                required: ['title', 'severity', 'description'],
              },
            },
            required: ['reply', 'shouldCreateTicket'],
          },
        },
      });

      const rawText = (response.text || '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Assistant returned an empty response. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to contact the AI IT Assistant.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req: Request, res: Response) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusNode IT server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
