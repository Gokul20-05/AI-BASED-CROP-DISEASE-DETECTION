import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Microscope,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { acknowledgeAlert, deleteScanRecord } from '../api/client';
import type {
  AppPage,
  CropPlot,
  DashboardTab,
  EarlyWarningAlert,
  FarmerUser,
  RiskLevel,
  ScanRecord,
  WeatherReport,
} from '../types';

interface FarmerDashboardProps {
  user: FarmerUser | null;
  token: string | null;
  scans: ScanRecord[];
  crops: CropPlot[];
  weather: WeatherReport | null;
  acknowledgedAlerts: string[];
  onScansUpdated: (scans: ScanRecord[]) => void;
  onAcknowledgedUpdated: (acked: string[]) => void;
  onNavigate: (page: AppPage) => void;
}

function RiskBadge({ level }: { level: RiskLevel }) {
  const styles =
    level === 'High'
      ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
      : level === 'Medium'
        ? 'bg-[#FEF9C3] text-[#713F12] border-[#EAB308]/45'
        : 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]';
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${styles}`}>
      {level} Risk
    </span>
  );
}

export function FarmerDashboard({
  user,
  token,
  scans,
  crops,
  weather,
  acknowledgedAlerts,
  onScansUpdated,
  onAcknowledgedUpdated,
  onNavigate,
}: FarmerDashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Healthy' | 'Diseased'>('All');
  const [selectedScan, setSelectedScan] = useState<ScanRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const total = scans.length;
    const healthy = scans.filter((s) => s.result.healthStatus === 'Healthy').length;
    const diseased = scans.filter((s) => s.result.healthStatus === 'Diseased').length;
    const healthyRatio = total > 0 ? Math.round((healthy / total) * 100) : 100;
    return { total, healthy, diseased, healthyRatio };
  }, [scans]);

  const alerts: EarlyWarningAlert[] = useMemo(() => {
    const list: EarlyWarningAlert[] = [];

    if (weather) {
      list.push({
        id: `weather-${weather.locationName}-${weather.diseaseRiskLevel}`,
        title: `${weather.diseaseRiskLevel} Weather-Driven Disease Risk in ${weather.locationName}`,
        crop: user?.primaryCrop || 'Monitored Crops',
        riskLevel: weather.diseaseRiskLevel,
        source: 'Weather Advisory',
        message: `${weather.weatherCondition} (${weather.temperatureC}°C, ${weather.humidityPercent}% humidity, ${weather.rainfallMm} mm rainfall). ${weather.diseaseRiskSummary}`,
        recommendation: weather.preventiveRecommendations[0] || 'Inspect lower foliage for moisture lesions.',
        createdAt: weather.updatedAt,
        acknowledged: acknowledgedAlerts.includes(`weather-${weather.locationName}-${weather.diseaseRiskLevel}`),
      });
    }

    scans
      .filter((s) => s.result.healthStatus === 'Diseased')
      .forEach((scan) => {
        const alertId = `scan-${scan.id}`;
        list.push({
          id: alertId,
          title: `${scan.result.diseaseName} Detected (${scan.result.cropIdentified})`,
          crop: scan.result.cropIdentified,
          riskLevel: scan.result.riskLevel,
          source: 'Leaf Scan',
          message: scan.result.earlyWarningAdvisory,
          recommendation:
            scan.result.suggestedTreatment[0] || 'Isolate affected leaves and apply targeted treatment.',
          createdAt: scan.createdAt,
          acknowledged: acknowledgedAlerts.includes(alertId),
        });
      });

    return list;
  }, [scans, weather, user, acknowledgedAlerts]);

  const activeAlertsCount = alerts.filter((a) => !a.acknowledged && a.riskLevel !== 'Low').length;

  const filteredScans = useMemo(() => {
    return scans.filter((scan) => {
      if (statusFilter !== 'All' && scan.result.healthStatus !== statusFilter) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        scan.result.diseaseName.toLowerCase().includes(q) ||
        scan.result.cropIdentified.toLowerCase().includes(q) ||
        scan.location.toLowerCase().includes(q)
      );
    });
  }, [scans, statusFilter, searchQuery]);

  // Crop breakdown for SVG Crop Health Overview chart
  const cropSummary = useMemo(() => {
    const map = new Map<string, { healthy: number; diseased: number }>();
    for (const scan of scans) {
      const cropName = scan.result.cropIdentified || scan.cropHint || 'Unknown';
      const entry = map.get(cropName) || { healthy: 0, diseased: 0 };
      if (scan.result.healthStatus === 'Healthy') {
        entry.healthy += 1;
      } else {
        entry.diseased += 1;
      }
      map.set(cropName, entry);
    }
    return Array.from(map.entries()).slice(0, 6);
  }, [scans]);

  const handleDeleteScan = async (id: string) => {
    if (!token) return;
    setDeletingId(id);
    try {
      await deleteScanRecord(token, id);
      onScansUpdated(scans.filter((s) => s.id !== id));
      if (selectedScan?.id === id) {
        setSelectedScan(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleAcknowledge = async (alertId: string) => {
    if (!token) {
      onAcknowledgedUpdated([...acknowledgedAlerts, alertId]);
      return;
    }
    try {
      const res = await acknowledgeAlert(token, alertId);
      onAcknowledgedUpdated(res.acknowledgedAlerts);
    } catch {
      onAcknowledgedUpdated([...acknowledgedAlerts, alertId]);
    }
  };

  return (
    <section className="py-10 sm:py-12 bg-[#FAFBF7] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header & Segmented Sub-Navigation */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E8DF]">
          <div>
            <p className="text-sm font-medium text-[#166534]">
              {user ? `${user.name} · ${user.location}` : 'Farmer Monitoring Workspace'}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#14261C]">
              Farmer Dashboard &amp; Early Warning System
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex p-1 bg-[#F3F6EF] border border-[#E2E8DF] rounded-lg">
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  { id: 'history', label: `Detection History (${scans.length})` },
                  { id: 'warnings', label: `Early Warnings (${alerts.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white text-[#14261C] shadow-xs'
                      : 'text-[#4B5E52] hover:text-[#14261C]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('detect')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Microscope className="w-4 h-4" />
              Scan New Leaf
            </button>
          </div>
        </div>

        {/* Guest Prompt Banner if not signed in */}
        {!user && (
          <div className="p-5 rounded-xl bg-[#FEF9C3] border border-[#EAB308]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#713F12]">
                Sign in to save crop scans and track farm history across sessions
              </p>
              <p className="mt-0.5 text-sm text-[#574518]">
                Create a free farmer account or sign in to persist your leaf pathology logs, alerts, and monitored plots.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] cursor-pointer whitespace-nowrap"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="px-4 py-2 text-sm font-semibold text-[#14261C] bg-white border border-[#CBD5C8] rounded-lg hover:bg-[#FAFBF7] cursor-pointer whitespace-nowrap"
              >
                Register
              </button>
            </div>
          </div>
        )}

        {/* KPI Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white border border-[#E2E8DF] rounded-xl p-5">
            <p className="text-xs font-medium text-[#4B5E52]">Total Crop Scans</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#14261C] tabular-nums">
              {stats.total}
            </p>
            <p className="mt-1 text-xs text-[#4B5E52]">
              Across {crops.length > 0 ? `${crops.length} registered plots` : 'all scanned leaves'}
            </p>
          </div>

          <div className="bg-white border border-[#E2E8DF] rounded-xl p-5">
            <p className="text-xs font-medium text-[#4B5E52]">Healthy Crops</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#166534] tabular-nums">
              {stats.healthy}
            </p>
            <p className="mt-1 text-xs text-[#166534]">
              {stats.total > 0 ? `${stats.healthyRatio}% healthy scan rate` : 'No scans logged yet'}
            </p>
          </div>

          <div className="bg-white border border-[#E2E8DF] rounded-xl p-5">
            <p className="text-xs font-medium text-[#4B5E52]">Diseased Crops</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#B91C1C] tabular-nums">
              {stats.diseased}
            </p>
            <p className="mt-1 text-xs text-[#4B5E52]">
              {stats.diseased > 0 ? 'Requires targeted field treatment' : 'Zero active leaf infections'}
            </p>
          </div>

          <div className="bg-[#FEF9C3]/65 border border-[#EAB308]/35 rounded-xl p-5">
            <p className="text-xs font-medium text-[#713F12]">Active Risk Alerts</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#713F12] tabular-nums">
              {activeAlertsCount}
            </p>
            <p className="mt-1 text-xs text-[#574518]">
              {weather ? `Weather risk: ${weather.diseaseRiskLevel}` : 'Weather & scan alerts'}
            </p>
          </div>
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Crop Health Overview & Predictive Yield Analytics */}
            <div className="lg:col-span-7 bg-white border border-[#E2E8DF] rounded-xl p-6 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#14261C]">
                    Crop Health Overview &amp; Predictive Yield Impact
                  </h2>
                  <p className="mt-1 text-sm text-[#4B5E52]">
                    Healthy vs. diseased scan distribution and estimated yield preservation from early action.
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold text-[#166534] tabular-nums">
                  {stats.healthyRatio}% Healthy
                </span>
              </div>

              {scans.length === 0 ? (
                <div className="py-10 px-6 rounded-xl bg-[#FAFBF7] border border-[#E2E8DF] text-center">
                  <p className="text-sm font-medium text-[#14261C]">
                    No leaf scans recorded yet
                  </p>
                  <p className="mt-1 text-xs text-[#4B5E52] max-w-sm mx-auto">
                    Run your first AI crop leaf analysis to populate crop health charts and predictive yield metrics.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('detect')}
                    className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] cursor-pointer"
                  >
                    Launch Disease Scanner
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Horizontal stacked health bar */}
                  <div>
                    <div className="flex justify-between text-xs text-[#4B5E52] mb-2">
                      <span>Healthy ({stats.healthy})</span>
                      <span>Diseased ({stats.diseased})</span>
                    </div>
                    <div className="h-4 w-full rounded-lg bg-[#FEE2E2] overflow-hidden flex">
                      <div
                        className="h-full bg-[#166534] transition-all duration-300"
                        style={{ width: `${stats.healthyRatio}%` }}
                      />
                    </div>
                  </div>

                  {/* Per-Crop Breakdown */}
                  <div className="space-y-3 pt-2">
                    <h3 className="text-xs font-medium text-[#4B5E52]">Breakdown by Crop Type</h3>
                    {cropSummary.map(([cropName, counts]) => {
                      const totalCrop = counts.healthy + counts.diseased;
                      const pctHealthy = Math.round((counts.healthy / totalCrop) * 100);
                      return (
                        <div key={cropName} className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium text-[#14261C]">{cropName}</span>
                            <span className="font-mono text-xs text-[#4B5E52] tabular-nums">
                              {counts.healthy} healthy · {counts.diseased} diseased
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[#FECACA] overflow-hidden">
                            <div
                              className="h-full bg-[#166534]"
                              style={{ width: `${pctHealthy}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Predictive Yield Insight */}
                  <div className="p-4 rounded-xl bg-[#FAFBF7] border border-[#E2E8DF] grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[#4B5E52]">Estimated Yield Protection</p>
                      <p className="mt-1 font-mono text-xl font-semibold text-[#166534] tabular-nums">
                        {stats.diseased > 0 ? '28% – 35% Saved' : '96% – 100% Optimal'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#4B5E52]">Recommended Scouting Cadence</p>
                      <p className="mt-1 font-mono text-xl font-semibold text-[#14261C] tabular-nums">
                        {stats.diseased > 0 || weather?.diseaseRiskLevel === 'High'
                          ? 'Every 48 Hours'
                          : 'Every 7 Days'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Recent Scans Preview */}
              <div className="pt-4 border-t border-[#E2E8DF]">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-[#14261C]">Recent Disease Detection History</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className="text-xs font-semibold text-[#166534] hover:underline cursor-pointer"
                  >
                    View all →
                  </button>
                </div>
                {scans.length === 0 ? (
                  <p className="text-sm text-[#4B5E52]">No recent detections available.</p>
                ) : (
                  <div className="divide-y divide-[#E2E8DF]">
                    {scans.slice(0, 4).map((scan) => (
                      <div
                        key={scan.id}
                        className="py-3 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {scan.imageUrl && (
                            <img
                              src={scan.imageUrl}
                              alt={scan.result.diseaseName}
                              referrerPolicy="no-referrer"
                              className="w-11 h-11 rounded-lg object-cover border border-[#E2E8DF] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#14261C] truncate">
                              {scan.result.diseaseName}
                            </p>
                            <p className="text-xs text-[#4B5E52] truncate">
                              {scan.result.cropIdentified} ·{' '}
                              {new Date(scan.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-xs font-medium text-[#14261C] tabular-nums">
                            {scan.result.confidencePercent}%
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedScan(scan)}
                            className="text-xs font-medium text-[#166534] hover:underline cursor-pointer"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Recent Early Warning Alerts Column */}
            <div className="lg:col-span-5 bg-white border border-[#E2E8DF] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-[#14261C]">
                  Recent Alerts
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('warnings')}
                  className="text-xs font-semibold text-[#166534] hover:underline cursor-pointer"
                >
                  Open Warning Center →
                </button>
              </div>

              {alerts.length === 0 ? (
                <p className="text-sm text-[#4B5E52]">
                  No active disease or weather alerts right now.
                </p>
              ) : (
                <div className="space-y-3">
                  {alerts.slice(0, 4).map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-4 rounded-xl border ${
                        alert.acknowledged
                          ? 'bg-[#FAFBF7] border-[#E2E8DF] opacity-75'
                          : 'bg-white border-[#E2E8DF]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-[#4B5E52]">{alert.source}</span>
                        <RiskBadge level={alert.riskLevel} />
                      </div>
                      <p className="mt-2 text-sm font-semibold text-[#14261C]">{alert.title}</p>
                      <p className="mt-1 text-xs text-[#4B5E52] leading-relaxed">
                        {alert.recommendation}
                      </p>
                      {!alert.acknowledged && (
                        <button
                          type="button"
                          onClick={() => void handleAcknowledge(alert.id)}
                          className="mt-2.5 text-xs font-semibold text-[#166534] hover:underline cursor-pointer"
                        >
                          Mark as reviewed
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* DETECTION HISTORY TAB */}
        {activeTab === 'history' && (
          <div className="bg-white border border-[#E2E8DF] rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-[#14261C]">
                Crop Disease Detection History
              </h2>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#4B5E52] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search crop or disease..."
                    className="pl-9 pr-3.5 py-2 rounded-lg border border-[#CBD5C8] text-sm text-[#14261C] focus:outline-none focus:border-[#166534]"
                  />
                </div>
                <div className="inline-flex p-1 bg-[#F3F6EF] border border-[#E2E8DF] rounded-lg">
                  {(['All', 'Healthy', 'Diseased'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                        statusFilter === status
                          ? 'bg-white text-[#14261C] shadow-xs'
                          : 'text-[#4B5E52]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredScans.length === 0 ? (
              <div className="py-12 text-center border border-[#E2E8DF] rounded-xl bg-[#FAFBF7]">
                <p className="text-sm font-medium text-[#14261C]">
                  {scans.length === 0
                    ? 'Your detection history is empty.'
                    : 'No scans match the selected filter.'}
                </p>
                <p className="mt-1 text-xs text-[#4B5E52]">
                  Upload a leaf image in the Disease Scan page to generate your first recorded diagnosis.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2E8DF] text-xs font-medium text-[#4B5E52]">
                      <th className="py-3 pr-4">Leaf Image</th>
                      <th className="py-3 px-4">Detection Date</th>
                      <th className="py-3 px-4">Crop</th>
                      <th className="py-3 px-4">Predicted Disease</th>
                      <th className="py-3 px-4 text-right">Confidence</th>
                      <th className="py-3 px-4">Result</th>
                      <th className="py-3 pl-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8DF] text-sm">
                    {filteredScans.map((scan) => (
                      <tr key={scan.id} className="hover:bg-[#FAFBF7] transition-colors">
                        <td className="py-3 pr-4">
                          {scan.imageUrl ? (
                            <img
                              src={scan.imageUrl}
                              alt={scan.result.diseaseName}
                              referrerPolicy="no-referrer"
                              className="w-12 h-12 rounded-lg object-cover border border-[#E2E8DF]"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-[#F3F6EF] border border-[#E2E8DF]" />
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#4B5E52] tabular-nums whitespace-nowrap">
                          {new Date(scan.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#14261C]">
                          {scan.result.cropIdentified}
                        </td>
                        <td className="py-3 px-4 text-[#14261C] font-medium">
                          {scan.result.diseaseName}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-[#14261C] tabular-nums">
                          {scan.result.confidencePercent}%
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
                              scan.result.healthStatus === 'Healthy'
                                ? 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
                                : 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                            }`}
                          >
                            {scan.result.healthStatus === 'Healthy' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5" />
                            )}
                            {scan.result.healthStatus}
                          </span>
                        </td>
                        <td className="py-3 pl-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedScan(scan)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#166534] hover:bg-[#F0FDF4] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View
                            </button>
                            {token && (
                              <button
                                type="button"
                                disabled={deletingId === scan.id}
                                onClick={() => void handleDeleteScan(scan.id)}
                                aria-label="Delete scan record"
                                className="p-1.5 rounded-md text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* EARLY WARNING SYSTEM TAB */}
        {activeTab === 'warnings' && (
          <div className="bg-white border border-[#E2E8DF] rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8DF]">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#14261C]">
                  Early Warning System &amp; Risk Notifications
                </h2>
                <p className="mt-1 text-sm text-[#4B5E52]">
                  Combined alerts generated from infected leaf diagnoses and regional weather humidity/rainfall thresholds.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('weather')}
                className="px-4 py-2 text-xs font-semibold text-[#14261C] bg-[#FEF9C3] border border-[#EAB308]/40 rounded-lg hover:bg-[#FEF08A] cursor-pointer whitespace-nowrap"
              >
                Inspect Weather Risk →
              </button>
            </div>

            {alerts.length === 0 ? (
              <p className="text-sm text-[#4B5E52]">
                No risk notifications at this time.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-5 rounded-xl border space-y-3 ${
                      alert.riskLevel === 'High'
                        ? 'bg-[#FEF2F2]/60 border-[#FECACA]'
                        : alert.riskLevel === 'Medium'
                          ? 'bg-[#FEF9C3]/60 border-[#EAB308]/40'
                          : 'bg-[#FAFBF7] border-[#E2E8DF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5E52]">
                        <ShieldAlert className="w-4 h-4 text-[#B45309]" />
                        {alert.source} · {alert.crop}
                      </span>
                      <RiskBadge level={alert.riskLevel} />
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#14261C]">
                      {alert.title}
                    </h3>
                    <p className="text-sm text-[#4B5E52] leading-relaxed">{alert.message}</p>
                    <div className="pt-2 border-t border-black/10">
                      <p className="text-xs font-semibold text-[#14261C]">Preventive Recommendation:</p>
                      <p className="mt-0.5 text-xs text-[#4B5E52]">{alert.recommendation}</p>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="font-mono text-[#4B5E52] tabular-nums">
                        {new Date(alert.createdAt).toLocaleDateString()}
                      </span>
                      {alert.acknowledged ? (
                        <span className="font-medium text-[#166534]">Reviewed</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleAcknowledge(alert.id)}
                          className="font-semibold text-[#166534] hover:underline cursor-pointer"
                        >
                          Acknowledge Warning
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Scan Detail Modal */}
      {selectedScan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Scan diagnostic report"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E2E8DF] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8DF]">
              <div>
                <p className="text-xs text-[#4B5E52]">
                  {selectedScan.result.cropIdentified} ·{' '}
                  {new Date(selectedScan.createdAt).toLocaleString()}
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-[#14261C]">
                  {selectedScan.result.diseaseName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedScan(null)}
                aria-label="Close report"
                className="p-2 rounded-lg border border-[#E2E8DF] text-[#4B5E52] hover:text-[#14261C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedScan.imageUrl && (
              <img
                src={selectedScan.imageUrl}
                alt={selectedScan.result.diseaseName}
                referrerPolicy="no-referrer"
                className="w-full h-56 object-cover rounded-xl border border-[#E2E8DF]"
              />
            )}

            <div className="flex flex-wrap items-center gap-4 text-sm">
              <span className="font-mono font-semibold text-[#14261C] tabular-nums">
                Confidence: {selectedScan.result.confidencePercent}%
              </span>
              <span>·</span>
              <span>Status: {selectedScan.result.healthStatus}</span>
              <span>·</span>
              <span>Severity: {selectedScan.result.severity}</span>
              <span>·</span>
              <RiskBadge level={selectedScan.result.riskLevel} />
            </div>

            <p className="text-sm text-[#4B5E52] leading-relaxed">
              {selectedScan.result.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[#FAFBF7] border border-[#E2E8DF]">
                <h4 className="text-xs font-semibold text-[#166534]">Prevention Methods</h4>
                <ul className="mt-2 space-y-1 text-xs text-[#4B5E52] list-disc pl-4">
                  {selectedScan.result.preventionMethods.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-[#FEF9C3]/60 border border-[#EAB308]/35">
                <h4 className="text-xs font-semibold text-[#713F12]">Suggested Treatment</h4>
                <ul className="mt-2 space-y-1 text-xs text-[#574518] list-disc pl-4">
                  {selectedScan.result.suggestedTreatment.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
