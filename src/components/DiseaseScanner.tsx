import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Microscope,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import { analyzeLeafImage, saveScanRecord, ApiError } from '../api/client';
import { SAMPLE_LEAF_PRESETS, SUPPORTED_CROPS } from '../data/cropProfiles';
import type {
  AppPage,
  FarmerUser,
  LeafAnalysisResult,
  ScanRecord,
  SupportedCrop,
} from '../types';

interface DiseaseScannerProps {
  user: FarmerUser | null;
  token: string | null;
  onScanSaved: (scan: ScanRecord) => void;
  onNavigate: (page: AppPage) => void;
}

const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];

async function urlToCompressedDataUrl(imageUrl: string): Promise<string> {
  const response = await fetch(imageUrl);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const objectUrl = URL.createObjectURL(blob);
    img.onload = () => {
      const maxDim = 1024;
      let width = img.width;
      let height = img.height;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(objectUrl);
      resolve(canvas.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image specimen'));
    };
    img.src = objectUrl;
  });
}

async function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const targetMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(targetMime, 0.88));
      };
      img.onerror = () => reject(new Error('The selected file could not be decoded as a valid image.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export function DiseaseScanner({
  user,
  token,
  onScanSaved,
  onNavigate,
}: DiseaseScannerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [cropHint, setCropHint] = useState<string>('Auto-detect');
  const [isDragging, setIsDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<LeafAnalysisResult | null>(null);

  const processFile = async (file: File) => {
    setError(null);
    setAnalysis(null);
    setSavedSuccess(false);

    if (!ACCEPTED_MIME_TYPES.includes(file.type.toLowerCase())) {
      setError('Unsupported file format. Please upload a JPG, JPEG, or PNG crop leaf image.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image file exceeds 10MB. Please choose a smaller photograph.');
      return;
    }

    try {
      const compressed = await fileToCompressedDataUrl(file);
      setPreviewDataUrl(compressed);
      setFileName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image file.');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleSelectPreset = async (presetId: string) => {
    const preset = SAMPLE_LEAF_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setError(null);
    setAnalysis(null);
    setSavedSuccess(false);
    try {
      const dataUrl = await urlToCompressedDataUrl(preset.imagePath);
      setPreviewDataUrl(dataUrl);
      setFileName(`${preset.label}.jpg`);
      setCropHint(preset.cropHint);
    } catch {
      setError('Could not load the sample leaf specimen.');
    }
  };

  const handleAnalyze = async () => {
    if (!previewDataUrl) {
      setError('Please upload a leaf image or choose a field specimen first.');
      return;
    }

    setError(null);
    setAnalyzing(true);
    setSavedSuccess(false);

    try {
      const res = await analyzeLeafImage({
        imageDataUrl: previewDataUrl,
        cropHint,
      });
      setAnalysis(res.analysis);

      if (user && token) {
        setSaving(true);
        try {
          const saved = await saveScanRecord(token, {
            imageUrl: previewDataUrl,
            cropHint: res.analysis.cropIdentified || cropHint,
            location: user.location,
            result: res.analysis,
          });
          onScanSaved(saved.scan);
          setSavedSuccess(true);
        } catch {
          // Analysis still shown even if history persistence fails
        } finally {
          setSaving(false);
        }
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to reach the AI leaf analysis service. Please retry.');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleClear = () => {
    setPreviewDataUrl(null);
    setFileName('');
    setAnalysis(null);
    setError(null);
    setSavedSuccess(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <section className="py-10 sm:py-12 bg-[#FAFBF7] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="max-w-3xl">
          <p className="text-sm font-medium text-[#166534]">Leaf Pathology Diagnostic Engine</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#14261C] [text-wrap:balance]">
            AI Crop Disease Detection
          </h1>
          <p className="mt-2.5 text-base text-[#4B5E52] leading-relaxed">
            Upload a clear, close-up photograph of a crop leaf (JPG, JPEG, or PNG). The vision model identifies plant diseases, estimates confidence, and generates preventive and treatment protocols.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Upload & Preview */}
          <div className="lg:col-span-5 bg-white border border-[#E2E8DF] rounded-xl p-6 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <label htmlFor="crop-hint-select" className="text-sm font-medium text-[#14261C]">
                  Crop Species Hint (Optional)
                </label>
                <span className="text-xs text-[#4B5E52]">JPG · JPEG · PNG</span>
              </div>
              <select
                id="crop-hint-select"
                value={cropHint}
                onChange={(e) => setCropHint(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5C8] bg-white text-sm text-[#14261C] focus:outline-none focus:border-[#166534] focus:ring-2 focus:ring-[#166534]/15"
              >
                <option value="Auto-detect">Auto-detect from leaf image</option>
                {SUPPORTED_CROPS.map((crop: SupportedCrop) => (
                  <option key={crop} value={crop}>
                    {crop}
                  </option>
                ))}
              </select>
            </div>

            {/* Dropzone / Preview Box */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`relative rounded-xl border-2 border-dashed transition-colors ${
                isDragging
                  ? 'border-[#166534] bg-[#F0FDF4]'
                  : 'border-[#CBD5C8] bg-[#FAFBF7]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={handleFileChange}
                className="sr-only"
                id="leaf-upload-input"
              />

              {previewDataUrl ? (
                <div className="p-4 space-y-3">
                  <div className="relative rounded-lg overflow-hidden border border-[#E2E8DF] bg-white aspect-[4/3]">
                    <img
                      src={previewDataUrl}
                      alt={fileName || 'Uploaded crop leaf preview'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    {analyzing && (
                      <div className="absolute inset-0 bg-[#14261C]/70 backdrop-blur-xs flex flex-col items-center justify-center text-white p-6 text-center">
                        <Loader2 className="w-9 h-9 animate-spin text-[#FEF08A]" />
                        <p className="mt-3 font-medium text-base">
                          Scanning leaf lesions &amp; chlorosis...
                        </p>
                        <p className="mt-1 text-xs text-white/80">
                          Evaluating texture patterns against pathology model
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-3 text-xs text-[#4B5E52]">
                    <span className="truncate font-mono">{fileName}</span>
                    <button
                      type="button"
                      onClick={handleClear}
                      disabled={analyzing}
                      className="text-[#B91C1C] hover:underline font-medium shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      Remove image
                    </button>
                  </div>
                </div>
              ) : (
                <label
                  htmlFor="leaf-upload-input"
                  className="flex flex-col items-center justify-center py-12 px-6 text-center cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#FEF9C3] border border-[#EAB308]/35 flex items-center justify-center text-[#713F12]">
                    <ImagePlus className="w-6 h-6" />
                  </div>
                  <p className="mt-4 text-sm font-semibold text-[#14261C]">
                    Drop crop leaf image here, or browse files
                  </p>
                  <p className="mt-1 text-xs text-[#4B5E52]">
                    Supports JPG, JPEG, and PNG up to 10MB
                  </p>
                  <span className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-white border border-[#CBD5C8] text-[#14261C] hover:bg-[#F3F6EF]">
                    <Upload className="w-3.5 h-3.5" />
                    Choose Leaf Photo
                  </span>
                </label>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B] flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={!previewDataUrl || analyzing}
              className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-lg text-sm font-semibold text-white bg-[#166534] hover:bg-[#14532D] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing Leaf Image...</span>
                </>
              ) : (
                <>
                  <Microscope className="w-4 h-4" />
                  <span>Analyze Image</span>
                </>
              )}
            </button>

            {/* Test with Reference Specimens */}
            <div className="pt-5 border-t border-[#E2E8DF]">
              <p className="text-xs font-medium text-[#4B5E52] mb-3">
                Or test with field specimen photos (analyzed live by AI):
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {SAMPLE_LEAF_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={analyzing}
                    onClick={() => void handleSelectPreset(preset.id)}
                    className="group text-left rounded-lg border border-[#E2E8DF] hover:border-[#166534] overflow-hidden bg-[#FAFBF7] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <img
                      src={preset.imagePath}
                      alt={preset.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-16 object-cover"
                    />
                    <div className="p-2">
                      <p className="text-[11px] font-semibold text-[#14261C] leading-tight truncate">
                        {preset.label}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Structured Diagnosis & Disease Information */}
          <div className="lg:col-span-7">
            {!analysis && !analyzing && (
              <div className="bg-white border border-[#E2E8DF] rounded-xl p-8 sm:p-10 text-center">
                <div className="w-12 h-12 rounded-xl bg-[#F3F6EF] border border-[#E2E8DF] mx-auto flex items-center justify-center text-[#166534]">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h2 className="mt-4 font-display text-xl font-semibold text-[#14261C]">
                  Ready for leaf inspection
                </h2>
                <p className="mt-2 text-sm text-[#4B5E52] max-w-md mx-auto leading-relaxed">
                  Upload a leaf photo or select one of the field specimens on the left, then click <strong className="text-[#14261C]">Analyze Image</strong> to inspect disease name, confidence score, symptoms, causes, and treatment steps.
                </p>
              </div>
            )}

            {analyzing && (
              <div className="bg-white border border-[#E2E8DF] rounded-xl p-8 space-y-5">
                <div className="flex items-center gap-3">
                  <Loader2 className="w-5 h-5 animate-spin text-[#166534]" />
                  <p className="font-display text-lg font-semibold text-[#14261C]">
                    Running Multimodal Crop Pathology Inference...
                  </p>
                </div>
                <div className="space-y-3 animate-pulse">
                  <div className="h-8 bg-[#F3F6EF] rounded-md w-2/3" />
                  <div className="h-4 bg-[#F3F6EF] rounded-md w-full" />
                  <div className="h-4 bg-[#F3F6EF] rounded-md w-5/6" />
                  <div className="grid grid-cols-2 gap-4 pt-3">
                    <div className="h-28 bg-[#F3F6EF] rounded-lg" />
                    <div className="h-28 bg-[#F3F6EF] rounded-lg" />
                  </div>
                </div>
              </div>
            )}

            {analysis && !analyzing && (
              <div className="bg-white border border-[#E2E8DF] rounded-xl p-6 sm:p-8 space-y-6">
                {/* Early Warning Banner for Diseased Result */}
                {analysis.healthStatus === 'Diseased' && (
                  <div className="p-4 rounded-xl bg-[#FEF9C3] border border-[#EAB308]/45 flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-[#713F12]">
                        Early Warning Alert · {analysis.riskLevel} Spread Risk
                      </p>
                      <p className="mt-1 text-sm text-[#574518] leading-relaxed">
                        {analysis.earlyWarningAdvisory}
                      </p>
                    </div>
                  </div>
                )}

                {/* Result Header */}
                <div className="pb-6 border-b border-[#E2E8DF] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5E52]">
                      <span className="font-medium text-[#14261C]">{analysis.cropIdentified}</span>
                      <span aria-hidden="true">·</span>
                      <span>Severity: {analysis.severity}</span>
                      <span aria-hidden="true">·</span>
                      <span>Risk Level: {analysis.riskLevel}</span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#14261C]">
                      {analysis.diseaseName}
                    </h2>
                  </div>

                  <div className="shrink-0 flex flex-col sm:items-end gap-2">
                    <div
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold border ${
                        analysis.healthStatus === 'Healthy'
                          ? 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
                          : 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                      }`}
                    >
                      {analysis.healthStatus === 'Healthy' ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <AlertTriangle className="w-4 h-4" />
                      )}
                      <span>{analysis.healthStatus}</span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#14261C] tabular-nums">
                      Confidence: {analysis.confidencePercent}%
                    </span>
                  </div>
                </div>

                {/* Confidence Progress Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs text-[#4B5E52] mb-1.5">
                    <span>Diagnostic Confidence</span>
                    <span className="font-mono font-semibold text-[#14261C] tabular-nums">
                      {analysis.confidencePercent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#F3F6EF] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        analysis.healthStatus === 'Healthy' ? 'bg-[#166534]' : 'bg-[#B45309]'
                      }`}
                      style={{ width: `${analysis.confidencePercent}%` }}
                    />
                  </div>
                </div>

                {/* Disease Description */}
                <div>
                  <h3 className="text-sm font-semibold text-[#14261C]">Disease Description</h3>
                  <p className="mt-1.5 text-sm text-[#4B5E52] leading-relaxed">
                    {analysis.description}
                  </p>
                </div>

                {/* Structured 2-Column Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-[#E2E8DF]">
                  <div>
                    <h3 className="text-sm font-semibold text-[#14261C]">Observed Symptoms</h3>
                    <ul className="mt-2 space-y-1.5 text-sm text-[#4B5E52] list-disc pl-4">
                      {analysis.symptoms.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-[#14261C]">Causes &amp; Pathogen</h3>
                    <ul className="mt-2 space-y-1.5 text-sm text-[#4B5E52] list-disc pl-4">
                      {analysis.causes.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                    <p className="mt-4 text-xs text-[#4B5E52]">
                      <strong className="text-[#14261C]">Affected Crops:</strong>{' '}
                      {analysis.affectedCrops.join(', ')}
                    </p>
                  </div>
                </div>

                {/* Prevention & Suggested Treatment */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#E2E8DF]">
                  <div className="p-4 rounded-xl bg-[#FAFBF7] border border-[#E2E8DF]">
                    <h3 className="text-sm font-semibold text-[#166534]">Prevention Methods</h3>
                    <ul className="mt-2 space-y-1.5 text-sm text-[#4B5E52] list-disc pl-4">
                      {analysis.preventionMethods.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FEF9C3]/55 border border-[#EAB308]/35">
                    <h3 className="text-sm font-semibold text-[#713F12]">Suggested Treatment</h3>
                    <ul className="mt-2 space-y-1.5 text-sm text-[#574518] list-disc pl-4">
                      {analysis.suggestedTreatment.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Persistence Footer */}
                <div className="pt-4 border-t border-[#E2E8DF] flex flex-wrap items-center justify-between gap-3 text-xs text-[#4B5E52]">
                  <span>Engine: {analysis.modelEngine}</span>
                  {user ? (
                    <span className="font-medium text-[#166534]">
                      {saving
                        ? 'Saving record to your detection history...'
                        : savedSuccess
                          ? 'Saved to your Farmer Dashboard & Detection History'
                          : 'Logged in'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="font-semibold text-[#166534] hover:underline cursor-pointer"
                    >
                      Sign in to save this scan to your Detection History →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
