import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

interface StoredUser {
  id: string;
  name: string;
  email: string;
  location: string;
  primaryCrop: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

interface StoredScan {
  id: string;
  userId: string;
  imageUrl: string;
  cropHint: string;
  location: string;
  createdAt: string;
  result: Record<string, unknown>;
}

interface StoredCropPlot {
  id: string;
  userId: string;
  cropType: string;
  location: string;
  areaAcres: number;
  plantingStage: string;
  healthStatus: 'Optimal' | 'Monitor' | 'At Risk';
  notes: string;
  createdAt: string;
}

interface StoredContact {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

interface StoreData {
  users: StoredUser[];
  scans: StoredScan[];
  crops: StoredCropPlot[];
  contacts: StoredContact[];
  acknowledgedAlerts: Record<string, string[]>;
}

const DEFAULT_STORE: StoreData = {
  users: [],
  scans: [],
  crops: [],
  contacts: [],
  acknowledgedAlerts: {},
};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStore(): StoreData {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2), 'utf8');
    return { ...DEFAULT_STORE };
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      scans: Array.isArray(parsed.scans) ? parsed.scans : [],
      crops: Array.isArray(parsed.crops) ? parsed.crops : [],
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      acknowledgedAlerts: parsed.acknowledgedAlerts && typeof parsed.acknowledgedAlerts === 'object'
        ? parsed.acknowledgedAlerts
        : {},
    };
  } catch {
    return { ...DEFAULT_STORE };
  }
}

function writeStore(data: StoreData): void {
  ensureDataDir();
  const tempPath = path.join(DATA_DIR, `store.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

function verifyPassword(password: string, storedHash: string, storedSalt: string): boolean {
  const { hash } = hashPassword(password, storedSalt);
  const hashBuf = Buffer.from(hash, 'hex');
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (hashBuf.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(hashBuf, storedBuf);
}

interface TokenPayload {
  sub: string;
  email: string;
  exp: number;
}

function signToken(user: StoredUser): string {
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.sub || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    location: user.location,
    primaryCrop: user.primaryCrop,
    createdAt: user.createdAt,
  };
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  const store = readStore();
  const user = store.users.find((u) => u.id === payload.sub);
  if (!user) {
    res.status(401).json({ error: 'Account not found. Please sign in again.' });
    return;
  }
  req.authUser = user;
  next();
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

function mapWmoWeatherCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code >= 1 && code <= 3) return 'Partly Cloudy';
  if (code === 45 || code === 48) return 'Foggy & Mist';
  if (code >= 51 && code <= 57) return 'Light Drizzle';
  if (code >= 61 && code <= 67) return 'Rain Showers';
  if (code >= 71 && code <= 77) return 'Snow / Cold Frost';
  if (code >= 80 && code <= 82) return 'Heavy Rain Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Overcast Conditions';
}

function computeWeatherDiseaseRisk(tempC: number, humidity: number, rainfallMm: number) {
  let score = 0;
  const threats: string[] = [];
  const recommendations: string[] = [];

  if (humidity >= 80) {
    score += 2;
    threats.push('Late Blight & Downy Mildew (high foliar moisture)');
    recommendations.push('Avoid overhead sprinkler irrigation during late afternoon and evening.');
  } else if (humidity >= 65) {
    score += 1;
    threats.push('Early Blight & Powdery Mildew');
    recommendations.push('Increase spacing or prune dense lower canopy leaves to improve airflow.');
  }

  if (rainfallMm >= 5) {
    score += 2;
    threats.push('Rice Blast & Bacterial Leaf Spot (rain splash dispersal)');
    recommendations.push('Inspect low-lying drainage channels and scout lower leaves within 24 hours after rain.');
  } else if (rainfallMm > 0) {
    score += 1;
    threats.push('Fungal spore germination on damp foliage');
    recommendations.push('Apply preventive bio-fungicide or copper-based protectant if rain persists.');
  }

  if (tempC >= 18 && tempC <= 30) {
    score += 1;
  } else if (tempC > 34) {
    threats.push('Heat & moisture stress susceptibility');
    recommendations.push('Schedule drip irrigation early morning to maintain root zone vigor.');
  }

  if (threats.length === 0) {
    threats.push('Low fungal pressure under current dry-moderate conditions');
  }
  if (recommendations.length === 0) {
    recommendations.push('Maintain routine weekly leaf scouting across field borders.');
    recommendations.push('Keep soil moisture balanced and remove senescent lower leaves.');
  }

  let diseaseRiskLevel: 'Low' | 'Medium' | 'High' = 'Low';
  let diseaseRiskSummary = 'Favorable dry-moderate canopy conditions with low pathogen spread velocity.';
  if (score >= 4) {
    diseaseRiskLevel = 'High';
    diseaseRiskSummary =
      'High foliar humidity and moisture create prime conditions for rapid fungal blight, mildew, and blast outbreaks.';
  } else if (score >= 2) {
    diseaseRiskLevel = 'Medium';
    diseaseRiskSummary =
      'Moderate moisture levels elevate risk for Early Blight, Leaf Spot, and Septoria lesions; inspect crops every 48 hours.';
  }

  return {
    diseaseRiskLevel,
    diseaseRiskSummary,
    primaryThreats: threats,
    preventiveRecommendations: recommendations,
  };
}

const VALID_CROPS = ['Tomato', 'Potato', 'Rice', 'Maize', 'Cotton', 'Apple', 'Grape'];

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // --- Auth Routes ---
  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, location, primaryCrop } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      res.status(400).json({ error: 'Please enter your full name (2–80 characters).' });
      return;
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanLocation =
      typeof location === 'string' && location.trim().length > 0
        ? location.trim().slice(0, 100)
        : 'Central Valley';
    const cleanCrop =
      typeof primaryCrop === 'string' && VALID_CROPS.includes(primaryCrop)
        ? primaryCrop
        : 'Tomato';

    const store = readStore();
    if (store.users.some((u) => u.email === cleanEmail)) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      name: name.trim(),
      email: cleanEmail,
      location: cleanLocation,
      primaryCrop: cleanCrop,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: new Date().toISOString(),
    };

    store.users.push(newUser);
    // Create starter crop plot for the newly registered farmer's primary crop
    store.crops.push({
      id: crypto.randomUUID(),
      userId: newUser.id,
      cropType: cleanCrop,
      location: cleanLocation,
      areaAcres: 4.5,
      plantingStage: 'Vegetative Growth',
      healthStatus: 'Optimal',
      notes: 'Primary monitored plot configured during farmer registration.',
      createdAt: new Date().toISOString(),
    });
    writeStore(store);

    const token = signToken(newUser);
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const store = readStore();
    const user = store.users.find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    res.json({ user: sanitizeUser(req.authUser) });
  });

  // --- AI Crop Leaf Analysis Route ---
  app.post('/api/analyze-leaf', async (req, res) => {
    const { imageDataUrl, cropHint } = req.body ?? {};
    if (typeof imageDataUrl !== 'string') {
      res.status(400).json({ error: 'Image payload is required.' });
      return;
    }

    const match = /^data:image\/(png|jpeg|jpg);base64,([A-Za-z0-9+/=\s]+)$/.exec(imageDataUrl);
    if (!match) {
      res.status(400).json({ error: 'Unsupported image format. Please upload JPG, JPEG, or PNG.' });
      return;
    }

    const mimeSubtype = match[1] === 'jpg' ? 'jpeg' : match[1];
    const base64Data = match[2].replace(/\s+/g, '');
    const approxBytes = Math.floor((base64Data.length * 3) / 4);
    if (approxBytes > 8 * 1024 * 1024) {
      res.status(413).json({ error: 'Image exceeds 8MB size limit. Please upload a smaller image.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'AI diagnostic engine is not configured. Ensure GEMINI_API_KEY is available in the server environment.',
      });
      return;
    }

    const safeHint =
      typeof cropHint === 'string' && cropHint.trim().length > 0 && cropHint.trim() !== 'Auto-detect'
        ? cropHint.trim().slice(0, 40)
        : '';

    const promptText = [
      'You are an expert agricultural plant pathologist analyzing a crop leaf photograph for an AI-Based Crop Disease Detection and Early Warning System.',
      safeHint ? `The farmer indicated the crop may be: ${safeHint}. Verify visually.` : 'Identify the crop species visually from the leaf.',
      'First check whether the image genuinely shows a plant or crop leaf (set isPlantLeaf=true only if a plant/leaf is clearly visible; otherwise set isPlantLeaf=false).',
      'If isPlantLeaf is true, examine lesions, chlorosis, necrosis, powdery coatings, rust pustules, concentric rings, diamond lesions, or healthy uniform green tissue.',
      'Provide accurate, practical agronomy guidance suitable for farmers: diseaseName, confidencePercent (0-100 integer), healthStatus ("Healthy" or "Diseased"), severity ("None", "Low", "Moderate", or "Severe"), riskLevel ("Low", "Medium", or "High"), description, symptoms, causes, affectedCrops, preventionMethods, suggestedTreatment, and earlyWarningAdvisory.',
      'If the leaf is completely healthy, set healthStatus to "Healthy", diseaseName to "Healthy Leaf — No Disease Detected", severity to "None", riskLevel to "Low", and provide preventive maintenance recommendations.',
    ].join(' ');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: `image/${mimeSubtype}`,
                data: base64Data,
              },
            },
            { text: promptText },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isPlantLeaf: { type: Type.BOOLEAN },
              cropIdentified: { type: Type.STRING },
              healthStatus: { type: Type.STRING, enum: ['Healthy', 'Diseased'] },
              diseaseName: { type: Type.STRING },
              confidencePercent: { type: Type.INTEGER },
              severity: { type: Type.STRING, enum: ['None', 'Low', 'Moderate', 'Severe'] },
              riskLevel: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
              description: { type: Type.STRING },
              symptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
              causes: { type: Type.ARRAY, items: { type: Type.STRING } },
              affectedCrops: { type: Type.ARRAY, items: { type: Type.STRING } },
              preventionMethods: { type: Type.ARRAY, items: { type: Type.STRING } },
              suggestedTreatment: { type: Type.ARRAY, items: { type: Type.STRING } },
              earlyWarningAdvisory: { type: Type.STRING },
            },
            required: [
              'isPlantLeaf',
              'cropIdentified',
              'healthStatus',
              'diseaseName',
              'confidencePercent',
              'severity',
              'riskLevel',
              'description',
              'symptoms',
              'causes',
              'affectedCrops',
              'preventionMethods',
              'suggestedTreatment',
              'earlyWarningAdvisory',
            ],
          },
        },
      });

      const rawText = (response.text || '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'AI model returned an empty diagnostic response. Please retry.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      if (!parsed.isPlantLeaf) {
        res.status(422).json({
          error:
            'The uploaded image does not appear to show a crop or plant leaf. Please upload a clear close-up leaf photo.',
        });
        return;
      }

      const confidence = Math.min(100, Math.max(1, Number(parsed.confidencePercent) || 85));
      res.json({
        analysis: {
          ...parsed,
          confidencePercent: confidence,
          analyzedAt: new Date().toISOString(),
          modelEngine: 'Multimodal Leaf Pathology Vision (gemini-4-hydrogen)',
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to analyze leaf image.';
      console.error('Analyze leaf error:', message);
      res.status(502).json({
        error: `AI leaf analysis could not be completed: ${message}`,
      });
    }
  });

  // --- Detection History & Scans ---
  app.get('/api/scans', requireAuth, (req: AuthedRequest, res) => {
    const store = readStore();
    const userScans = store.scans
      .filter((s) => s.userId === req.authUser!.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const acked = store.acknowledgedAlerts[req.authUser!.id] || [];
    res.json({ scans: userScans, acknowledgedAlerts: acked });
  });

  app.post('/api/scans', requireAuth, (req: AuthedRequest, res) => {
    const { imageUrl, cropHint, location, result } = req.body ?? {};
    if (typeof imageUrl !== 'string' || !result || typeof result !== 'object') {
      res.status(400).json({ error: 'Invalid scan record payload.' });
      return;
    }

    const safeImageUrl =
      imageUrl.startsWith('data:image/') || imageUrl.startsWith('/src/assets/images/')
        ? imageUrl.slice(0, 1_500_000)
        : '';

    const newScan: StoredScan = {
      id: crypto.randomUUID(),
      userId: req.authUser!.id,
      imageUrl: safeImageUrl,
      cropHint: typeof cropHint === 'string' ? cropHint.slice(0, 40) : 'Auto-detect',
      location:
        typeof location === 'string' && location.trim().length > 0
          ? location.trim().slice(0, 100)
          : req.authUser!.location,
      createdAt: new Date().toISOString(),
      result: result as Record<string, unknown>,
    };

    const store = readStore();
    store.scans.unshift(newScan);
    // Keep up to 100 recent scans per user to avoid unbounded file growth
    const userScanCount = store.scans.filter((s) => s.userId === req.authUser!.id).length;
    if (userScanCount > 100) {
      let seen = 0;
      store.scans = store.scans.filter((s) => {
        if (s.userId !== req.authUser!.id) return true;
        seen += 1;
        return seen <= 100;
      });
    }
    writeStore(store);

    res.status(201).json({ scan: newScan });
  });

  app.delete('/api/scans/:id', requireAuth, (req: AuthedRequest, res) => {
    const scanId = req.params.id;
    const store = readStore();
    const target = store.scans.find((s) => s.id === scanId);
    if (!target) {
      res.status(404).json({ error: 'Scan record not found.' });
      return;
    }
    if (target.userId !== req.authUser!.id) {
      res.status(403).json({ error: 'You do not have permission to delete this record.' });
      return;
    }
    store.scans = store.scans.filter((s) => s.id !== scanId);
    writeStore(store);
    res.json({ deleted: true });
  });

  app.post('/api/alerts/acknowledge', requireAuth, (req: AuthedRequest, res) => {
    const { alertId } = req.body ?? {};
    if (typeof alertId !== 'string' || alertId.length > 100) {
      res.status(400).json({ error: 'Invalid alert ID.' });
      return;
    }
    const store = readStore();
    const uid = req.authUser!.id;
    const existing = store.acknowledgedAlerts[uid] || [];
    if (!existing.includes(alertId)) {
      store.acknowledgedAlerts[uid] = [...existing, alertId];
      writeStore(store);
    }
    res.json({ acknowledgedAlerts: store.acknowledgedAlerts[uid] });
  });

  // --- Crop Management Plots ---
  app.get('/api/crops', requireAuth, (req: AuthedRequest, res) => {
    const store = readStore();
    const plots = store.crops
      .filter((c) => c.userId === req.authUser!.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ crops: plots });
  });

  app.post('/api/crops', requireAuth, (req: AuthedRequest, res) => {
    const { cropType, location, areaAcres, plantingStage, notes } = req.body ?? {};
    if (typeof cropType !== 'string' || !VALID_CROPS.includes(cropType)) {
      res.status(400).json({ error: 'Please select a valid supported crop type.' });
      return;
    }
    if (typeof location !== 'string' || location.trim().length < 2) {
      res.status(400).json({ error: 'Please enter the crop field location.' });
      return;
    }

    const newPlot: StoredCropPlot = {
      id: crypto.randomUUID(),
      userId: req.authUser!.id,
      cropType,
      location: location.trim().slice(0, 100),
      areaAcres: Math.min(50000, Math.max(0.1, Number(areaAcres) || 1)),
      plantingStage:
        typeof plantingStage === 'string' && plantingStage.trim().length > 0
          ? plantingStage.trim().slice(0, 60)
          : 'Vegetative Growth',
      healthStatus: 'Optimal',
      notes: typeof notes === 'string' ? notes.trim().slice(0, 300) : '',
      createdAt: new Date().toISOString(),
    };

    const store = readStore();
    store.crops.unshift(newPlot);
    writeStore(store);
    res.status(201).json({ crop: newPlot });
  });

  app.delete('/api/crops/:id', requireAuth, (req: AuthedRequest, res) => {
    const plotId = req.params.id;
    const store = readStore();
    const target = store.crops.find((c) => c.id === plotId);
    if (!target) {
      res.status(404).json({ error: 'Crop plot not found.' });
      return;
    }
    if (target.userId !== req.authUser!.id) {
      res.status(403).json({ error: 'Not authorized to remove this crop plot.' });
      return;
    }
    store.crops = store.crops.filter((c) => c.id !== plotId);
    writeStore(store);
    res.json({ deleted: true });
  });

  // --- Live Weather & Disease Risk Route ---
  app.get('/api/weather', async (req, res) => {
    const rawLocation = typeof req.query.location === 'string' ? req.query.location.trim() : '';
    const queryLocation = rawLocation.length >= 2 ? rawLocation.slice(0, 80) : 'Pune, India';

    try {
      const geoUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
      geoUrl.searchParams.set('name', queryLocation.split(',')[0].trim());
      geoUrl.searchParams.set('count', '1');
      geoUrl.searchParams.set('language', 'en');
      geoUrl.searchParams.set('format', 'json');

      const geoRes = await fetch(geoUrl.toString(), {
        signal: AbortSignal.timeout(5000),
      });
      if (!geoRes.ok) {
        throw new Error('Geocoding API unavailable');
      }
      const geoJson = (await geoRes.json()) as {
        results?: Array<{ name: string; country?: string; latitude: number; longitude: number }>;
      };

      const place = geoJson.results?.[0];
      if (!place) {
        throw new Error('Location not found');
      }

      const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
      forecastUrl.searchParams.set('latitude', String(place.latitude));
      forecastUrl.searchParams.set('longitude', String(place.longitude));
      forecastUrl.searchParams.set(
        'current',
        'temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m'
      );

      const wxRes = await fetch(forecastUrl.toString(), {
        signal: AbortSignal.timeout(5000),
      });
      if (!wxRes.ok) {
        throw new Error('Forecast API unavailable');
      }

      const wxJson = (await wxRes.json()) as {
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          precipitation?: number;
          rain?: number;
          weather_code?: number;
          wind_speed_10m?: number;
        };
      };

      const current = wxJson.current;
      if (!current || typeof current.temperature_2m !== 'number') {
        throw new Error('Incomplete forecast payload');
      }

      const temperatureC = Number(current.temperature_2m.toFixed(1));
      const humidityPercent = Math.round(current.relative_humidity_2m ?? 65);
      const rainfallMm = Number((current.rain ?? current.precipitation ?? 0).toFixed(1));
      const windSpeedKmh = Number((current.wind_speed_10m ?? 8).toFixed(1));
      const weatherCondition = mapWmoWeatherCode(current.weather_code ?? 1);
      const risk = computeWeatherDiseaseRisk(temperatureC, humidityPercent, rainfallMm);

      res.json({
        weather: {
          locationName: place.name,
          country: place.country || '',
          latitude: place.latitude,
          longitude: place.longitude,
          temperatureC,
          humidityPercent,
          rainfallMm,
          windSpeedKmh,
          weatherCondition,
          ...risk,
          source: 'live',
          sourceLabel: 'Live Weather API (Open-Meteo)',
          updatedAt: new Date().toISOString(),
        },
      });
    } catch {
      // Clearly labeled sample fallback data when live weather API is offline or location lookup fails
      const sampleTemp = 24.6;
      const sampleHumidity = 82;
      const sampleRain = 6.4;
      const risk = computeWeatherDiseaseRisk(sampleTemp, sampleHumidity, sampleRain);

      res.json({
        weather: {
          locationName: queryLocation,
          country: 'Sample Telemetry Region',
          latitude: 18.52,
          longitude: 73.85,
          temperatureC: sampleTemp,
          humidityPercent: sampleHumidity,
          rainfallMm: sampleRain,
          windSpeedKmh: 11.2,
          weatherCondition: 'Humid Overcast & Light Showers',
          ...risk,
          source: 'sample',
          sourceLabel: 'Sample Weather Data (Live API unreachable or location fallback)',
          updatedAt: new Date().toISOString(),
        },
      });
    }
  });

  // --- Contact Form ---
  app.post('/api/contact', (req, res) => {
    const { name, email, message } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      res.status(400).json({ error: 'Please enter your name (2–100 characters).' });
      return;
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (typeof message !== 'string' || message.trim().length < 10 || message.trim().length > 2000) {
      res.status(400).json({ error: 'Please write a message between 10 and 2000 characters.' });
      return;
    }

    const store = readStore();
    const record: StoredContact = {
      id: crypto.randomUUID(),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      message: message.trim(),
      createdAt: new Date().toISOString(),
    };
    store.contacts.unshift(record);
    writeStore(store);

    res.status(201).json({
      submitted: true,
      ticketId: record.id.slice(0, 8).toUpperCase(),
      createdAt: record.createdAt,
    });
  });

  // --- Vite Dev Middleware / Production Static Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgriGuard AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
