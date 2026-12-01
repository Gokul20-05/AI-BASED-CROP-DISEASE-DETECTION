export type AppPage =
  | 'home'
  | 'dashboard'
  | 'detect'
  | 'weather'
  | 'about'
  | 'login'
  | 'register';

export type DashboardTab = 'overview' | 'history' | 'warnings';

export type RiskLevel = 'Low' | 'Medium' | 'High';
export type HealthStatus = 'Healthy' | 'Diseased';
export type SeverityLevel = 'None' | 'Low' | 'Moderate' | 'Severe';

export type SupportedCrop =
  | 'Tomato'
  | 'Potato'
  | 'Rice'
  | 'Maize'
  | 'Cotton'
  | 'Apple'
  | 'Grape';

export interface FarmerUser {
  id: string;
  name: string;
  email: string;
  location: string;
  primaryCrop: SupportedCrop;
  createdAt: string;
}

export interface LeafAnalysisResult {
  isPlantLeaf: boolean;
  cropIdentified: string;
  healthStatus: HealthStatus;
  diseaseName: string;
  confidencePercent: number;
  severity: SeverityLevel;
  riskLevel: RiskLevel;
  description: string;
  symptoms: string[];
  causes: string[];
  affectedCrops: string[];
  preventionMethods: string[];
  suggestedTreatment: string[];
  earlyWarningAdvisory: string;
  analyzedAt: string;
  modelEngine: string;
}

export interface ScanRecord {
  id: string;
  userId: string;
  imageUrl: string;
  cropHint: string;
  location: string;
  createdAt: string;
  result: LeafAnalysisResult;
}

export interface CropPlot {
  id: string;
  userId: string;
  cropType: SupportedCrop;
  location: string;
  areaAcres: number;
  plantingStage: string;
  healthStatus: 'Optimal' | 'Monitor' | 'At Risk';
  notes: string;
  createdAt: string;
}

export interface WeatherReport {
  locationName: string;
  country: string;
  latitude: number;
  longitude: number;
  temperatureC: number;
  humidityPercent: number;
  rainfallMm: number;
  windSpeedKmh: number;
  weatherCondition: string;
  diseaseRiskLevel: RiskLevel;
  diseaseRiskSummary: string;
  primaryThreats: string[];
  preventiveRecommendations: string[];
  source: 'live' | 'sample';
  sourceLabel: string;
  updatedAt: string;
}

export interface EarlyWarningAlert {
  id: string;
  title: string;
  crop: string;
  riskLevel: RiskLevel;
  source: 'Leaf Scan' | 'Weather Advisory';
  message: string;
  recommendation: string;
  createdAt: string;
  acknowledged?: boolean;
}
