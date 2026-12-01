import type {
  CropPlot,
  FarmerUser,
  LeafAnalysisResult,
  ScanRecord,
  SupportedCrop,
  WeatherReport,
} from '../types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new ApiError(data.error || `Request failed with status ${res.status}`, res.status);
  }
  return data;
}

export async function registerFarmer(payload: {
  name: string;
  email: string;
  password: string;
  location: string;
  primaryCrop: SupportedCrop;
}): Promise<{ token: string; user: FarmerUser }> {
  return requestJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginFarmer(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; user: FarmerUser }> {
  return requestJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function analyzeLeafImage(payload: {
  imageDataUrl: string;
  cropHint?: string;
}): Promise<{ analysis: LeafAnalysisResult }> {
  return requestJson('/api/analyze-leaf', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchScanHistory(
  token: string
): Promise<{ scans: ScanRecord[]; acknowledgedAlerts: string[] }> {
  return requestJson('/api/scans', { method: 'GET' }, token);
}

export async function saveScanRecord(
  token: string,
  payload: {
    imageUrl: string;
    cropHint: string;
    location: string;
    result: LeafAnalysisResult;
  }
): Promise<{ scan: ScanRecord }> {
  return requestJson(
    '/api/scans',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export async function deleteScanRecord(token: string, id: string): Promise<{ deleted: boolean }> {
  return requestJson(`/api/scans/${encodeURIComponent(id)}`, { method: 'DELETE' }, token);
}

export async function acknowledgeAlert(
  token: string,
  alertId: string
): Promise<{ acknowledgedAlerts: string[] }> {
  return requestJson(
    '/api/alerts/acknowledge',
    {
      method: 'POST',
      body: JSON.stringify({ alertId }),
    },
    token
  );
}

export async function fetchCropPlots(token: string): Promise<{ crops: CropPlot[] }> {
  return requestJson('/api/crops', { method: 'GET' }, token);
}

export async function addCropPlot(
  token: string,
  payload: {
    cropType: SupportedCrop;
    location: string;
    areaAcres: number;
    plantingStage: string;
    notes: string;
  }
): Promise<{ crop: CropPlot }> {
  return requestJson(
    '/api/crops',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export async function deleteCropPlot(token: string, id: string): Promise<{ deleted: boolean }> {
  return requestJson(`/api/crops/${encodeURIComponent(id)}`, { method: 'DELETE' }, token);
}

export async function fetchWeatherReport(location: string): Promise<{ weather: WeatherReport }> {
  const qs = new URLSearchParams({ location });
  return requestJson(`/api/weather?${qs.toString()}`, { method: 'GET' });
}

export async function submitContactForm(payload: {
  name: string;
  email: string;
  message: string;
}): Promise<{ submitted: boolean; ticketId: string; createdAt: string }> {
  return requestJson('/api/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
