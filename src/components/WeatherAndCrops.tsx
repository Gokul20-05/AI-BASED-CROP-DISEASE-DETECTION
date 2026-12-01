import { useState, type FormEvent } from 'react';
import {
  CloudRain,
  Droplets,
  Loader2,
  MapPin,
  Plus,
  ShieldAlert,
  Sprout,
  Thermometer,
  Trash2,
  Wind,
} from 'lucide-react';
import { addCropPlot, deleteCropPlot, fetchWeatherReport, ApiError } from '../api/client';
import { CROP_AGRONOMY_GUIDES, SUPPORTED_CROPS } from '../data/cropProfiles';
import type { CropPlot, FarmerUser, SupportedCrop, WeatherReport } from '../types';

interface WeatherAndCropsProps {
  user: FarmerUser | null;
  token: string | null;
  weather: WeatherReport | null;
  crops: CropPlot[];
  onWeatherUpdated: (report: WeatherReport) => void;
  onCropsUpdated: (crops: CropPlot[]) => void;
}

export function WeatherAndCrops({
  user,
  token,
  weather,
  crops,
  onWeatherUpdated,
  onCropsUpdated,
}: WeatherAndCropsProps) {
  const [locationQuery, setLocationQuery] = useState(weather?.locationName || user?.location || 'Pune, India');
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const [selectedCrop, setSelectedCrop] = useState<SupportedCrop>(user?.primaryCrop || 'Tomato');
  const [plotLocation, setPlotLocation] = useState(user?.location || 'North Block Field');
  const [areaAcres, setAreaAcres] = useState('2.5');
  const [plantingStage, setPlantingStage] = useState('Flowering & Fruit Set');
  const [plotNotes, setPlotNotes] = useState('');
  const [savingPlot, setSavingPlot] = useState(false);
  const [plotError, setPlotError] = useState<string | null>(null);
  const [plotSuccess, setPlotSuccess] = useState<string | null>(null);

  const guide = CROP_AGRONOMY_GUIDES[selectedCrop];

  const handleFetchWeather = async (e: FormEvent) => {
    e.preventDefault();
    if (!locationQuery.trim()) return;
    setLoadingWeather(true);
    setWeatherError(null);
    try {
      const res = await fetchWeatherReport(locationQuery.trim());
      onWeatherUpdated(res.weather);
    } catch (err) {
      setWeatherError(err instanceof ApiError ? err.message : 'Unable to fetch weather data.');
    } finally {
      setLoadingWeather(false);
    }
  };

  const handleAddPlot = async (e: FormEvent) => {
    e.preventDefault();
    setPlotError(null);
    setPlotSuccess(null);

    if (!token) {
      setPlotError('Please sign in to save crop plots to your farm profile.');
      return;
    }

    setSavingPlot(true);
    try {
      const res = await addCropPlot(token, {
        cropType: selectedCrop,
        location: plotLocation.trim() || 'Main Farm Plot',
        areaAcres: Number(areaAcres) || 1,
        plantingStage,
        notes: plotNotes.trim(),
      });
      onCropsUpdated([res.crop, ...crops]);
      setPlotNotes('');
      setPlotSuccess(`Added ${selectedCrop} plot in ${res.crop.location}.`);
    } catch (err) {
      setPlotError(err instanceof ApiError ? err.message : 'Unable to save crop plot.');
    } finally {
      setSavingPlot(false);
    }
  };

  const handleDeletePlot = async (id: string) => {
    if (!token) return;
    try {
      await deleteCropPlot(token, id);
      onCropsUpdated(crops.filter((c) => c.id !== id));
    } catch {
      // Ignore silently or keep existing
    }
  };

  return (
    <section className="py-10 sm:py-12 bg-[#FAFBF7] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Weather Information Dashboard */}
        <div className="bg-white border border-[#E2E8DF] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#E2E8DF]">
            <div>
              <p className="text-sm font-medium text-[#166534]">Microclimate &amp; Outbreak Telemetry</p>
              <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#14261C]">
                Weather Information &amp; Disease Risk
              </h1>
            </div>

            <form onSubmit={handleFetchWeather} className="flex items-center gap-2 w-full lg:w-auto">
              <div className="relative flex-1 lg:w-72">
                <MapPin className="w-4 h-4 text-[#4B5E52] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                  placeholder="Enter city or district..."
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-[#CBD5C8] text-sm text-[#14261C] focus:outline-none focus:border-[#166534]"
                />
              </div>
              <button
                type="submit"
                disabled={loadingWeather}
                className="px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {loadingWeather ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Check Weather'}
              </button>
            </form>
          </div>

          {weatherError && (
            <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
              {weatherError}
            </div>
          )}

          {weather && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5E52]">
                <span>
                  Location: <strong className="text-[#14261C]">{weather.locationName}</strong>
                  {weather.country ? `, ${weather.country}` : ''}
                </span>
                <span
                  className={`font-medium ${
                    weather.source === 'live' ? 'text-[#166534]' : 'text-[#B45309]'
                  }`}
                >
                  Data Source: {weather.sourceLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="p-5 rounded-xl bg-[#FAFBF7] border border-[#E2E8DF]">
                  <div className="flex items-center justify-between text-xs text-[#4B5E52]">
                    <span>Current Temperature</span>
                    <Thermometer className="w-4 h-4 text-[#166534]" />
                  </div>
                  <p className="mt-2 font-mono text-3xl font-semibold text-[#14261C] tabular-nums">
                    {weather.temperatureC}°C
                  </p>
                  <p className="mt-1 text-xs text-[#4B5E52]">{weather.weatherCondition}</p>
                </div>

                <div className="p-5 rounded-xl bg-[#FAFBF7] border border-[#E2E8DF]">
                  <div className="flex items-center justify-between text-xs text-[#4B5E52]">
                    <span>Relative Humidity</span>
                    <Droplets className="w-4 h-4 text-[#166534]" />
                  </div>
                  <p className="mt-2 font-mono text-3xl font-semibold text-[#14261C] tabular-nums">
                    {weather.humidityPercent}%
                  </p>
                  <p className="mt-1 text-xs text-[#4B5E52]">
                    {weather.humidityPercent >= 75 ? 'High fungal moisture threshold' : 'Balanced canopy humidity'}
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-[#FAFBF7] border border-[#E2E8DF]">
                  <div className="flex items-center justify-between text-xs text-[#4B5E52]">
                    <span>Rainfall</span>
                    <CloudRain className="w-4 h-4 text-[#166534]" />
                  </div>
                  <p className="mt-2 font-mono text-3xl font-semibold text-[#14261C] tabular-nums">
                    {weather.rainfallMm} mm
                  </p>
                  <p className="mt-1 text-xs text-[#4B5E52] flex items-center gap-1">
                    <Wind className="w-3.5 h-3.5" /> Wind {weather.windSpeedKmh} km/h
                  </p>
                </div>

                <div
                  className={`p-5 rounded-xl border ${
                    weather.diseaseRiskLevel === 'High'
                      ? 'bg-[#FEF2F2] border-[#FECACA]'
                      : weather.diseaseRiskLevel === 'Medium'
                        ? 'bg-[#FEF9C3] border-[#EAB308]/45'
                        : 'bg-[#F0FDF4] border-[#BBF7D0]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-medium text-[#14261C]">
                    <span>Weather Disease Risk</span>
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <p className="mt-2 font-display text-3xl font-bold text-[#14261C]">
                    {weather.diseaseRiskLevel}
                  </p>
                  <p className="mt-1 text-xs text-[#4B5E52]">Outbreak alert index</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div className="p-5 rounded-xl bg-[#FAFBF7] border border-[#E2E8DF]">
                  <h3 className="text-sm font-semibold text-[#14261C]">Weather-Driven Pathology Threats</h3>
                  <p className="mt-1.5 text-sm text-[#4B5E52] leading-relaxed">
                    {weather.diseaseRiskSummary}
                  </p>
                  <ul className="mt-3 space-y-1.5 text-sm text-[#14261C] list-disc pl-4">
                    {weather.primaryThreats.map((threat, i) => (
                      <li key={i}>{threat}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 rounded-xl bg-[#FEF9C3]/55 border border-[#EAB308]/35">
                  <h3 className="text-sm font-semibold text-[#713F12]">Preventive Field Recommendations</h3>
                  <ul className="mt-2 space-y-2 text-sm text-[#574518] list-disc pl-4">
                    {weather.preventiveRecommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Crop Management Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Crop Guide Selector */}
          <div className="lg:col-span-7 bg-white border border-[#E2E8DF] rounded-xl p-6 sm:p-8 space-y-6">
            <div>
              <p className="text-sm font-medium text-[#166534]">Crop Management &amp; Protection</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#14261C]">
                Select Crop Type &amp; View Health Guidance
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {SUPPORTED_CROPS.map((crop) => (
                <button
                  key={crop}
                  type="button"
                  onClick={() => setSelectedCrop(crop)}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                    selectedCrop === crop
                      ? 'bg-[#166534] text-white border-[#166534]'
                      : 'bg-[#FAFBF7] text-[#14261C] border-[#E2E8DF] hover:border-[#166534]'
                  }`}
                >
                  {crop}
                </button>
              ))}
            </div>

            <div className="pt-4 border-t border-[#E2E8DF] space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#14261C]">{guide.crop}</h3>
                  <p className="text-xs italic text-[#4B5E52]">{guide.botanicalName}</p>
                </div>
                <span className="text-xs font-medium text-[#166534]">
                  {guide.projectedYieldGainWithEarlyDetection}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#FAFBF7] border border-[#E2E8DF]">
                  <p className="text-xs text-[#4B5E52]">Optimal Temperature Range</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#14261C] tabular-nums">
                    {guide.optimalTempRange}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAFBF7] border border-[#E2E8DF]">
                  <p className="text-xs text-[#4B5E52]">Optimal Humidity Range</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#14261C] tabular-nums">
                    {guide.optimalHumidityRange}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-[#14261C]">Major Foliar Diseases Monitored</h4>
                <p className="mt-1 text-sm text-[#4B5E52]">{guide.commonDiseases.join(' · ')}</p>
              </div>

              <div className="p-4 rounded-xl bg-[#FEF9C3]/65 border border-[#EAB308]/35">
                <h4 className="text-sm font-semibold text-[#713F12]">Weather Risk Trigger</h4>
                <p className="mt-1 text-sm text-[#574518]">{guide.criticalWeatherTrigger}</p>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-[#14261C]">Crop Protection Recommendations</h4>
                <ul className="mt-2 space-y-2 text-sm text-[#4B5E52] list-disc pl-4">
                  {guide.protectionRecommendations.map((rec, idx) => (
                    <li key={idx}>{rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Add & Track Farmer Plots */}
          <div className="lg:col-span-5 bg-white border border-[#E2E8DF] rounded-xl p-6 space-y-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#14261C]">
                Registered Farm Crop Plots
              </h2>
              <p className="mt-1 text-sm text-[#4B5E52]">
                Log your active {selectedCrop} plot and location to receive tailored monitoring guidance.
              </p>
            </div>

            {plotError && (
              <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
                {plotError}
              </div>
            )}
            {plotSuccess && (
              <div className="p-3 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534]">
                {plotSuccess}
              </div>
            )}

            <form onSubmit={handleAddPlot} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#14261C] mb-1">Crop Type</label>
                  <select
                    value={selectedCrop}
                    onChange={(e) => setSelectedCrop(e.target.value as SupportedCrop)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CBD5C8] text-sm bg-white"
                  >
                    {SUPPORTED_CROPS.map((crop) => (
                      <option key={crop} value={crop}>
                        {crop}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14261C] mb-1">Area (Acres)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.1"
                    value={areaAcres}
                    onChange={(e) => setAreaAcres(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#CBD5C8] text-sm font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#14261C] mb-1">Field Location</label>
                <input
                  type="text"
                  required
                  value={plotLocation}
                  onChange={(e) => setPlotLocation(e.target.value)}
                  placeholder="e.g., Nashik Valley Sector 4"
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5C8] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#14261C] mb-1">Growth Stage</label>
                <input
                  type="text"
                  value={plantingStage}
                  onChange={(e) => setPlantingStage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5C8] text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={savingPlot}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] cursor-pointer disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                {savingPlot ? 'Adding Plot...' : 'Add Crop Plot'}
              </button>
            </form>

            <div className="pt-4 border-t border-[#E2E8DF] space-y-3">
              <h3 className="text-xs font-semibold text-[#4B5E52]">
                Your Monitored Plots ({crops.length})
              </h3>
              {crops.length === 0 ? (
                <p className="text-xs text-[#4B5E52]">
                  {user
                    ? 'No custom plots saved yet. Add a crop plot above.'
                    : 'Sign in to save and manage your crop plots.'}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {crops.map((plot) => (
                    <div
                      key={plot.id}
                      className="p-3.5 rounded-lg bg-[#FAFBF7] border border-[#E2E8DF] flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Sprout className="w-4 h-4 text-[#166534]" />
                          <span className="text-sm font-semibold text-[#14261C]">
                            {plot.cropType}
                          </span>
                          <span className="font-mono text-xs text-[#4B5E52] tabular-nums">
                            · {plot.areaAcres} ac
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#4B5E52]">
                          {plot.location} · {plot.plantingStage}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeletePlot(plot.id)}
                        aria-label="Remove crop plot"
                        className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
