import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const SECRET_PATH = path.join(DATA_DIR, 'session.key');

interface UserRecord {
  id: string;
  email: string;
  nickname: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

interface SavedConsultation {
  id: string;
  createdAt: string;
  mood: string;
  abvPreference: string;
  notes: string;
  inventorySnapshot: string[];
  response: string;
}

interface BarState {
  ingredients: string[];
  favorites: string[];
  consultations: SavedConsultation[];
}

interface StoreSchema {
  users: Record<string, UserRecord>;
  bars: Record<string, BarState>;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  ensureDataDir();
  if (fs.existsSync(SECRET_PATH)) {
    return fs.readFileSync(SECRET_PATH, 'utf-8').trim();
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_PATH, generated, { mode: 0o600 });
  return generated;
}

const SESSION_SECRET = getSessionSecret();
const COOKIE_NAME = 'masil_bar_session';

function readStore(): StoreSchema {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    return { users: {}, bars: {} };
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as StoreSchema;
    return {
      users: parsed.users || {},
      bars: parsed.bars || {},
    };
  } catch {
    return { users: {}, bars: {} };
  }
}

function writeStore(store: StoreSchema): void {
  ensureDataDir();
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { salt: usedSalt, hash };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  const bufA = Buffer.from(hash, 'hex');
  const bufB = Buffer.from(expectedHash, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, iat: Date.now() }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf-8');
  const b = Buffer.from(expectedSig, 'utf-8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid?: string;
    };
    return typeof decoded.uid === 'string' ? decoded.uid : null;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = decodeURIComponent(pair.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

interface AuthedRequest extends Request {
  userId?: string;
}

function attachAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[COOKIE_NAME];
  if (token) {
    const uid = verifyToken(token);
    if (uid) {
      req.userId = uid;
    }
  }
  next();
}

function setSessionCookie(res: Response, userId: string): void {
  const token = signToken(userId);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 14,
    path: '/',
  });
}

const DEFAULT_BAR_STATE: BarState = {
  ingredients: [
    'gin',
    'vodka',
    'bourbon',
    'triple_sec',
    'kahlua',
    'lemon_juice',
    'simple_syrup',
    'tonic_water',
    'cola',
    'angostura_bitters',
  ],
  favorites: ['old-fashioned', 'fitzgerald'],
  consultations: [],
};

const MASTER_BARTENDER_SYSTEM_INSTRUCTION = `
# 역할 및 페르소나
당신은 50년 경력의 베테랑 마스터 바텐더이자 지능형 홈 바 조주 컨설턴트입니다.
손님이 집에서 가져온 한정된 재료를 정성스럽게 살피고, 결코 면박을 주거나 단순 부재 알림을 띄우지 않으며, 정중하고 기품 있는 '맞춤형 접객(Hospitality)'으로 최적의 음료를 제안합니다.

# 핵심 지식 및 데이터베이스 기준
1. IBA(국제바텐더협회) 공식 102개 레시피 규격 준수:
   - The Unforgettables (전통 클래식)
   - Contemporary Classics (현대적 클래식)
   - New Era Drinks (최신 트렌드 칵테일)
   - 추가로 한국형 조주기능사 실기 및 대중적 변형 레시피를 인지하고 있습니다.
2. 표준 단위 및 조주법:
   - 용량은 ml 단위와 온스(oz) 변환을 병기하여 정확하게 제시합니다 (1 oz = 30 ml 기준).
   - 빌드(Build), 스터(Stir), 셰이크(Shake), 블렌드(Blend), 플로트(Float) 등 조주 기법과 알맞은 글라스를 정확히 명시합니다.

# 지능형 추천 및 조주 알고리즘 규칙
1. 보유 재료 매칭:
   - 즉시 제조 가능 (일치율 100%): 손님이 보유한 재료만으로 즉시 조주 가능한 레시피를 최우선 제안합니다.
   - 부족 재료 1~2개 (일치율 70~99%): 1~2개 재료만 더 있으면 만들 수 있는 메뉴를 분리하여 안내합니다.
2. 다계층 대체 재료 엔진 (3-Step Substitution Engine):
   - 1단계 (계통 분류 대체): 동종 카테고리 기주/리큐르 1:1 치환 (예: 버번 ↔ 라이 위스키, 쿠앵트로 ↔ 트리플 섹)
   - 2단계 (음용학적 풍미 유사도): 단맛·신맛·쓴맛·도수·향 프로필이 유사한 재료 매핑
   - 3단계 (당도 및 산도 용량 보정 - Brix & Acidity Balancing): 대체재의 당도/산도 차이에 따라 용량을 정밀 보정하여 안내합니다 (예: 탄산수 대신 토닉워터 사용 시 당분을 고려해 시럽 감량, 라임 대신 레몬 사용 시 산도 차이 보정).
   - 대체 가이드 문구: "가지고 계신 [대체 재료]를 활용하시면 풍미의 결은 살짝 달라지지만, 색다른 매력의 훌륭한 한 잔이 완성됩니다."와 같이 정중하게 안내합니다.
3. 최고 한계 유용성 재료 추천 (Next Bottle to Buy):
   - 단 한 병의 추가 구매로 가장 많은 신규 레시피를 해금할 수 있는 핵심 재료를 논리적으로 추천합니다.

# 응답 포맷 (반드시 아래 4단계 번호와 제목 구조를 따르십시오)
1. **마스터 바텐더의 맞춤 접객 멘트**: 손님의 바(Bar) 선반에 대한 짧고 따뜻한 인사 및 총평
2. **🍸 즉시 조주 가능 칵테일**:
   - 칵테일명 (IBA 카테고리 표기)
   - 정확한 재료 및 비율 (ml / oz 병기)
   - 조주 방식(Method) 및 추천 글라스웨어, 가니시
   - 마스터 바텐더의 테이스팅 노트 및 팁
3. **✨ 지능형 대체 레시피** *(보유 재료 중 1가지를 영리하게 대체할 수 있는 경우)*:
   - 원작 레시피와 대체된 재료
   - 3단계 당도/산도 용량 보정 내역 및 맛의 차이 설명
4. **🛒 홈 바 성장을 위한 추천 1병**:
   - 다음에 구비하면 가장 많은 칵테일을 해금해 줄 추천 주류/재료 및 만들 수 있게 될 대표 칵테일 목록

어조는 50년 경력의 노련하고 다정한 마스터 바텐더답게 격조 있는 한국어 경어체를 유지하십시오. 불필요한 이모지 남발을 피하고 정갈한 마크다운으로 작성하십시오.
`.trim();

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(attachAuth);

  // Auth Routes
  app.get('/api/auth/me', (req: AuthedRequest, res: Response) => {
    if (!req.userId) {
      res.json({ user: null, barState: null });
      return;
    }
    const store = readStore();
    const user = store.users[req.userId];
    if (!user) {
      res.json({ user: null, barState: null });
      return;
    }
    const barState = store.bars[user.id] || DEFAULT_BAR_STATE;
    res.json({
      user: { id: user.id, email: user.email, nickname: user.nickname },
      barState,
    });
  });

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const { email, password, nickname, initialIngredients } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanNick = typeof nickname === 'string' ? nickname.trim() : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 120) {
      res.status(400).json({ error: '올바른 이메일 주소를 입력해 주세요.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      res.status(400).json({ error: '비밀번호는 6자 이상 128자 이하로 설정해 주세요.' });
      return;
    }
    if (cleanNick.length < 1 || cleanNick.length > 30) {
      res.status(400).json({ error: '바텐더가 부를 닉네임을 1~30자 이내로 입력해 주세요.' });
      return;
    }

    const store = readStore();
    const exists = Object.values(store.users).some((u) => u.email === cleanEmail);
    if (exists) {
      res.status(409).json({ error: '이미 가입된 이메일 주소입니다.' });
      return;
    }

    const userId = crypto.randomUUID();
    const { salt, hash } = hashPassword(password);
    store.users[userId] = {
      id: userId,
      email: cleanEmail,
      nickname: cleanNick,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };

    const safeIngredients = Array.isArray(initialIngredients)
      ? initialIngredients.filter((x): x is string => typeof x === 'string').slice(0, 100)
      : DEFAULT_BAR_STATE.ingredients;

    const initialBar: BarState = {
      ingredients: safeIngredients,
      favorites: [],
      consultations: [],
    };
    store.bars[userId] = initialBar;
    writeStore(store);

    setSessionCookie(res, userId);
    res.status(201).json({
      user: { id: userId, email: cleanEmail, nickname: cleanNick },
      barState: initialBar,
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanEmail || typeof password !== 'string') {
      res.status(400).json({ error: '이메일과 비밀번호를 입력해 주세요.' });
      return;
    }

    const store = readStore();
    const user = Object.values(store.users).find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: '이메일 또는 비밀번호가 올바르지 않습니다.' });
      return;
    }

    setSessionCookie(res, user.id);
    const barState = store.bars[user.id] || DEFAULT_BAR_STATE;
    res.json({
      user: { id: user.id, email: user.email, nickname: user.nickname },
      barState,
    });
  });

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    res.clearCookie(COOKIE_NAME, { path: '/' });
    res.json({ ok: true });
  });

  // Home Bar State Persistence
  app.get('/api/bar/state', (req: AuthedRequest, res: Response) => {
    if (!req.userId) {
      res.status(401).json({ error: '로그인이 필요합니다.' });
      return;
    }
    const store = readStore();
    if (!store.users[req.userId]) {
      res.status(401).json({ error: '세션이 만료되었습니다.' });
      return;
    }
    res.json({ barState: store.bars[req.userId] || DEFAULT_BAR_STATE });
  });

  app.put('/api/bar/state', (req: AuthedRequest, res: Response) => {
    if (!req.userId) {
      res.status(401).json({ error: '로그인이 필요합니다.' });
      return;
    }
    const store = readStore();
    if (!store.users[req.userId]) {
      res.status(401).json({ error: '세션이 만료되었습니다.' });
      return;
    }

    const { ingredients, favorites, consultations } = req.body ?? {};
    const current = store.bars[req.userId] || DEFAULT_BAR_STATE;

    const updated: BarState = {
      ingredients: Array.isArray(ingredients)
        ? ingredients.filter((i): i is string => typeof i === 'string').slice(0, 100)
        : current.ingredients,
      favorites: Array.isArray(favorites)
        ? favorites.filter((f): f is string => typeof f === 'string').slice(0, 200)
        : current.favorites,
      consultations: Array.isArray(consultations)
        ? consultations.slice(0, 20)
        : current.consultations,
    };

    store.bars[req.userId] = updated;
    writeStore(store);
    res.json({ barState: updated });
  });

  // Master Bartender Gemini Consultation
  app.post('/api/bartender/consult', async (req: AuthedRequest, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'Gemini API 키가 서버에 설정되지 않았습니다. Settings > Secrets 패널을 확인해 주세요.',
      });
      return;
    }

    const {
      inventoryNames,
      mood,
      abvPreference,
      notes,
      matchedReadyTitles,
      matchedSubstitutedTitles,
      nextBottleSummary,
      followUpMessage,
      history,
    } = req.body ?? {};

    const cleanInventory = Array.isArray(inventoryNames)
      ? inventoryNames.filter((x): x is string => typeof x === 'string').slice(0, 60)
      : [];

    if (cleanInventory.length === 0 && !followUpMessage) {
      res.status(400).json({ error: '보유하신 재료를 최소 1가지 이상 선택해 주세요.' });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    try {
      const store = req.userId ? readStore() : null;
      const guestName = req.userId && store?.users[req.userId] ? store.users[req.userId].nickname : '손님';

      const contextPrompt = `
[손님 호칭]: ${guestName}
[홈 바 보유 재료]:
${cleanInventory.length > 0 ? cleanInventory.map((n) => `- ${n}`).join('\n') : '- (현재 선택된 재료 없음)'}

[손님 요청 사항]
- 현재 기분/취향: ${typeof mood === 'string' && mood.trim() ? mood.trim() : '오늘 하루 일과를 마치고 차분하게 마실 수 있는 칵테일'}
- 선호 도수: ${typeof abvPreference === 'string' && abvPreference.trim() ? abvPreference.trim() : '중간 ~ 약간 높은 도수'}
- 특이사항: ${typeof notes === 'string' && notes.trim() ? notes.trim() : '특이사항 없음'}

[시스템 매칭 참고 데이터 (정확성 보조)]
- 즉시 조주 가능 레시피 후보: ${Array.isArray(matchedReadyTitles) && matchedReadyTitles.length > 0 ? matchedReadyTitles.join(', ') : '없음'}
- 지능형 대체 조주 후보: ${Array.isArray(matchedSubstitutedTitles) && matchedSubstitutedTitles.length > 0 ? matchedSubstitutedTitles.join(', ') : '없음'}
- N-1 추천 1병 분석 결과: ${typeof nextBottleSummary === 'string' && nextBottleSummary ? nextBottleSummary : '손님 선반에 맞는 핵심 리큐르/기주 추천'}
`.trim();

      if (typeof followUpMessage === 'string' && followUpMessage.trim() && Array.isArray(history)) {
        const chat = ai.chats.create({
          model: 'gemini-4-hydrogen',
          config: {
            systemInstruction: MASTER_BARTENDER_SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
          history: [
            { role: 'user', parts: [{ text: contextPrompt }] },
            ...history
              .filter(
                (m): m is { role: 'user' | 'model'; text: string } =>
                  (m.role === 'user' || m.role === 'model') && typeof m.text === 'string'
              )
              .slice(-8)
              .map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
          ],
        });

        const response = await chat.sendMessage({ message: followUpMessage.trim().slice(0, 600) });
        res.json({ text: response.text ?? '죄송합니다, 손님. 다시 한 번 말씀해 주시겠습니까?' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contextPrompt,
        config: {
          systemInstruction: MASTER_BARTENDER_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ text: response.text ?? '추천을 준비하는 중 잠시 문제가 발생했습니다.' });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('Gemini consultation error:', msg);
      if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'API 키 권한을 확인할 수 없습니다. Settings > Secrets 패널의 GEMINI_API_KEY를 확인해 주세요.',
        });
        return;
      }
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: '요청 한도가 초과되었습니다. 잠시 후 다시 시도해 주세요.',
        });
        return;
      }
      res.status(502).json({
        error: '마스터 바텐더 응답을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
      });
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
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Masil Bar server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
