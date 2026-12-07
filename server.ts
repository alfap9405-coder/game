import 'dotenv/config';
process.env.DISABLE_HMR = 'true';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { MabarRoomManager } from './server/mabarRoom';
import { MabarWorldManager } from './server/mabarWorld';
import type { PairSymbol, TradeSide } from './src/game/forexEngine';
import type { PublicCompanyPortfolio } from './src/game/companyEngine';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY: GEMINI_API_KEY belum dikonfigurasi di Settings > Secrets.');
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

function handleAiError(res: express.Response, err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;

  if (msg.includes('MISSING_API_KEY')) {
    return res.status(400).json({ error: msg });
  }
  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
    return res.status(429).json({
      error:
        'Model ini membutuhkan API key berbayar atau kuota sedang penuh. Silakan pilih API key berbayar di panel Settings > Secrets.',
    });
  }
  if (status === 403 || status === 401 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return res.status(403).json({
      error: 'API key tidak valid atau belum memiliki izin untuk model ini. Periksa panel Settings > Secrets.',
    });
  }
  return res.status(500).json({ error: `Gagal memproses permintaan AI: ${msg}` });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  server.on('upgrade', (request, socket, head) => {
    const pathname = request.url?.split('?')[0];
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });
  const roomManager = new MabarRoomManager();
  const worldManager = new MabarWorldManager();

  // Track WebSocket client -> { playerId, roomCode }
  const clients = new Map<WebSocket, { playerId: string; roomCode: string | null }>();

  function broadcastWorldCompanies() {
    const companies = worldManager.getSortedDirectory();
    const payload = JSON.stringify({
      type: 'world_companies',
      companies,
    });
    for (const [ws] of clients.entries()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }

  function broadcastRoom(code: string) {
    const room = roomManager.rooms.get(code);
    if (!room) return;
    const payload = JSON.stringify({
      type: 'room_state',
      room: roomManager.serializeRoom(room),
    });
    for (const [ws, meta] of clients.entries()) {
      if (meta.roomCode === code && ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }

  function sendRoomList(ws: WebSocket) {
    const list = Array.from(roomManager.rooms.values())
      .filter((r) => r.status !== 'FINISHED')
      .map((r) => ({
        code: r.code,
        status: r.status,
        players: r.players.size,
        durationSec: r.durationSec,
      }));
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'room_list', rooms: list }));
    }
  }

  wss.on('connection', (ws) => {
    const playerId = `plr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    clients.set(ws, { playerId, roomCode: null });
    ws.send(
      JSON.stringify({
        type: 'welcome',
        playerId,
        companies: worldManager.getSortedDirectory(),
      })
    );
    sendRoomList(ws);

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        const meta = clients.get(ws);
        if (!meta) return;

        switch (msg.type) {
          case 'list_rooms': {
            sendRoomList(ws);
            break;
          }
          case 'create_room': {
            const name = String(msg.playerName || 'CEO Trader');
            const duration = Number(msg.durationSec) || 180;
            const room = roomManager.openRoomAndJoin(meta.playerId, name, duration);
            meta.roomCode = room.code;
            broadcastRoom(room.code);
            break;
          }
          case 'join_room': {
            const code = String(msg.code || '').toUpperCase().trim();
            const name = String(msg.playerName || 'Challenger');
            const room = roomManager.joinRoom(code, meta.playerId, name);
            if (!room) {
              ws.send(JSON.stringify({ type: 'error', message: `Room ${code} tidak ditemukan.` }));
              return;
            }
            meta.roomCode = room.code;
            broadcastRoom(room.code);
            break;
          }
          case 'quick_join': {
            const name = String(msg.playerName || 'Scalper');
            const openRoom = Array.from(roomManager.rooms.values()).find((r) => r.status === 'LOBBY');
            const room = openRoom
              ? roomManager.joinRoom(openRoom.code, meta.playerId, name)!
              : roomManager.openRoomAndJoin(meta.playerId, name, 180);
            meta.roomCode = room.code;
            broadcastRoom(room.code);
            break;
          }
          case 'start_room': {
            if (!meta.roomCode) return;
            const started = roomManager.startRoom(meta.roomCode, meta.playerId);
            if (!started) {
              ws.send(JSON.stringify({ type: 'error', message: 'Hanya Host yang dapat memulai duel.' }));
              return;
            }
            broadcastRoom(meta.roomCode);
            break;
          }
          case 'open_trade': {
            if (!meta.roomCode) return;
            const res = roomManager.openTrade(
              meta.roomCode,
              meta.playerId,
              msg.symbol as PairSymbol,
              msg.side as TradeSide,
              Number(msg.lots) || 0.1
            );
            if (!res.ok) {
              ws.send(JSON.stringify({ type: 'error', message: res.error }));
              return;
            }
            broadcastRoom(meta.roomCode);
            break;
          }
          case 'close_trade': {
            if (!meta.roomCode) return;
            roomManager.closeTrade(meta.roomCode, meta.playerId, String(msg.positionId));
            broadcastRoom(meta.roomCode);
            break;
          }
          case 'reaction': {
            if (!meta.roomCode) return;
            const room = roomManager.rooms.get(meta.roomCode);
            const player = room?.players.get(meta.playerId);
            if (player) {
              player.lastReaction = String(msg.text || '').slice(0, 24);
              broadcastRoom(meta.roomCode);
            }
            break;
          }
          case 'register_company':
          case 'sync_portfolio': {
            if (msg.portfolio && typeof msg.portfolio === 'object') {
              worldManager.registerOrSync(meta.playerId, msg.portfolio as PublicCompanyPortfolio);
              broadcastWorldCompanies();
            }
            break;
          }
          case 'close_company': {
            if (msg.companyId) {
              worldManager.closeCompany(meta.playerId, String(msg.companyId));
              broadcastWorldCompanies();
            }
            break;
          }
          case 'list_companies': {
            ws.send(JSON.stringify({ type: 'world_companies', companies: worldManager.getSortedDirectory() }));
            break;
          }
          case 'leave_room': {
            meta.roomCode = null;
            sendRoomList(ws);
            break;
          }
        }
      } catch {
        // Ignore malformed WS packets
      }
    });

    ws.on('close', () => {
      const updated = worldManager.disconnectSocket(playerId);
      clients.delete(ws);
      if (updated) {
        broadcastWorldCompanies();
      }
    });
  });

  // Server-authoritative 1s tick for active Mabar rooms
  setInterval(() => {
    for (const room of roomManager.rooms.values()) {
      if (room.status === 'RUNNING') {
        roomManager.tickRoom(room.code, 1);
        broadcastRoom(room.code);
      }
    }
  }, 1000);

  // Healthcheck & World Companies Directory
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: roomManager.rooms.size, companies: worldManager.companies.size });
  });

  app.get('/api/world/companies', (_req, res) => {
    res.json({ companies: worldManager.getSortedDirectory() });
  });

  // 1. Deep Strategy Advisor (gemini-4-carbon + ThinkingLevel.HIGH, no maxOutputTokens)
  app.post('/api/ai/strategy', async (req, res) => {
    try {
      const ai = getAiClient();
      const { query, snapshot } = req.body;
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: 'Pertanyaan strategi wajib diisi.' });
      }
      const prompt = `Konteks akun trader saat ini:
${JSON.stringify(snapshot ?? {}, null, 2)}

Pertanyaan / Permintaan analisis mendalam dari trader:
${query}

Berikan analisis manajemen risiko, evaluasi lot & leverage, skenario teknikal/makro, dan langkah belajar praktis dalam bahasa Indonesia yang ringkas, terstruktur, dan akurat.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-carbon',
        contents: prompt,
        config: {
          systemInstruction:
            'Anda adalah Profesor Ekonomi Moneter & Quantitative Forex Strategist kelas dunia. Jelaskan dengan tajam, edukatif, tanpa menjanjikan profit pasti, fokus pada manajemen risiko dan probabilitas.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
        },
      });
      return res.json({ text: response.text ?? '' });
    } catch (err) {
      return handleAiError(res, err);
    }
  });

  // 2. Fast Forex Coach / Concept Explainer (gemini-4-hydrogen / gemini-3.1-flash-lite)
  app.post('/api/ai/fast-coach', async (req, res) => {
    try {
      const ai = getAiClient();
      const { prompt, mode } = req.body;
      if (!prompt || typeof prompt !== 'string') {
        return res.status(400).json({ error: 'Prompt tidak boleh kosong.' });
      }
      const model = mode === 'lite' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'Anda adalah mentor trading Forex interaktif di game FX Empire 3D. Jawab cepat, jelas, dan mudah dipahami trader pemula hingga menengah dalam bahasa Indonesia (maks 180 kata).',
        },
      });
      return res.json({ text: response.text ?? '', model });
    } catch (err) {
      return handleAiError(res, err);
    }
  });

  // 3. Analyze Chart Image (gemini-4-neon)
  app.post('/api/ai/analyze-image', async (req, res) => {
    try {
      const ai = getAiClient();
      const { imageBase64, mimeType, question } = req.body;
      if (!imageBase64 || !mimeType) {
        return res.status(400).json({ error: 'Gambar chart wajib diunggah.' });
      }
      const response = await ai.models.generateContent({
        model: 'gemini-4-neon',
        contents: {
          parts: [
            { inlineData: { data: imageBase64, mimeType } },
            {
              text:
                question ||
                'Analisis gambar chart/posisi trading ini: identifikasi struktur tren, area support/resistance, pola candlestick, serta saran edukatif untuk manajemen risiko.',
            },
          ],
        },
      });
      return res.json({ text: response.text ?? '' });
    } catch (err) {
      return handleAiError(res, err);
    }
  });

  // 4. Analyze Video Content (gemini-4-neon)
  app.post('/api/ai/analyze-video', async (req, res) => {
    try {
      const ai = getAiClient();
      const { videoBase64, mimeType, question } = req.body;
      if (!videoBase64 || !mimeType) {
        return res.status(400).json({ error: 'File video wajib diunggah.' });
      }
      const response = await ai.models.generateContent({
        model: 'gemini-4-neon',
        contents: {
          parts: [
            { inlineData: { data: videoBase64, mimeType } },
            {
              text:
                question ||
                'Ekstrak poin-poin penting dari video trading/edukasi ini: pergerakan harga utama, keputusan entry/exit, kesalahan yang terlihat, dan ringkasan pelajaran.',
            },
          ],
        },
      });
      return res.json({ text: response.text ?? '' });
    } catch (err) {
      return handleAiError(res, err);
    }
  });

  // 5. Audio Transcription (gemini-3.5-transcribe)
  app.post('/api/ai/transcribe', async (req, res) => {
    try {
      const ai = getAiClient();
      const { audioBase64, mimeType } = req.body;
      if (!audioBase64 || !mimeType) {
        return res.status(400).json({ error: 'Rekaman audio tidak ditemukan.' });
      }
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            { inlineData: { data: audioBase64, mimeType } },
            { text: 'Transcribe this audio accurately in the spoken language (Indonesian or English).' },
          ],
        },
      });
      return res.json({ text: response.text ?? '' });
    } catch (err) {
      return handleAiError(res, err);
    }
  });

  // 6. Create & Edit Images with Aspect Ratio Control (gemini-nano-banana-2.1)
  app.post('/api/ai/image-studio', async (req, res) => {
    try {
      const ai = getAiClient();
      const { prompt, aspectRatio, sourceImageBase64, sourceMimeType } = req.body;
      if (!prompt || typeof prompt !== 'string') {
        return res.status(400).json({ error: 'Prompt gambar wajib diisi.' });
      }
      const parts: Array<{ text?: string; inlineData?: { data: string; mimeType: string } }> = [];
      if (sourceImageBase64 && sourceMimeType) {
        parts.push({ inlineData: { data: sourceImageBase64, mimeType: sourceMimeType } });
      }
      parts.push({ text: prompt });

      const response = await ai.models.generateContent({
        model: 'gemini-nano-banana-2.1',
        contents: { parts },
        config: {
          imageConfig: {
            aspectRatio: aspectRatio || '1:1',
            imageSize: '1K',
          },
        },
      });

      let imageUrl: string | null = null;
      let textOut = '';
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          imageUrl = `data:${mime};base64,${part.inlineData.data}`;
        } else if (part.text) {
          textOut += part.text;
        }
      }
      if (!imageUrl) {
        return res.status(500).json({ error: 'Model tidak menghasilkan gambar. Coba ubah prompt.' });
      }
      return res.json({ imageUrl, text: textOut });
    } catch (err) {
      return handleAiError(res, err);
    }
  });

  // 7. Animate Image into Video (gemini-omni-1.2-flash via Interactions API)
  app.post('/api/ai/animate-video', async (req, res) => {
    try {
      const ai = getAiClient();
      const { imageBase64, mimeType, prompt, aspectRatio } = req.body;
      if (!imageBase64 || !mimeType) {
        return res.status(400).json({ error: 'Foto awal wajib diunggah untuk dianimasikan.' });
      }
      const validRatio = aspectRatio === '9:16' ? '9:16' : '16:9';
      const interaction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: [
            {
              type: 'image',
              mime_type: mimeType,
              data: imageBase64,
            },
            {
              type: 'text',
              text:
                prompt ||
                'Smooth cinematic camera motion across the financial skyline and glowing market graphics.',
            },
          ],
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: validRatio,
          },
        },
        { timeout: 300000 }
      );

      const videoPart = interaction.output_video;
      if (!videoPart || !videoPart.data) {
        return res.status(500).json({ error: 'Video belum tersedia dari model Omni Flash.' });
      }
      const videoMime = videoPart.mime_type || 'video/mp4';
      return res.json({
        videoUrl: `data:${videoMime};base64,${videoPart.data}`,
      });
    } catch (err) {
      return handleAiError(res, err);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8 injects /@vite/client and still attempts a WebSocket connection on port 24678
    // even when HMR is disabled. Serve a safe no-HMR client shim that preserves CSS injection.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return \`\${pathname}?\${queryToInject}\${search ? '&' + search.slice(1) : ''}\${hash || ''}\`;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`FX Empire 3D server running on http://localhost:${PORT}`);
  });
}

startServer();
