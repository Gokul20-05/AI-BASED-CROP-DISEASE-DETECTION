import { ArrowRight, Camera, CloudRain, ShieldAlert, Sprout } from 'lucide-react';
import { PLATFORM_IMAGERY, SUPPORTED_CROPS } from '../data/cropProfiles';
import type { AppPage, FarmerUser } from '../types';

interface LandingPageProps {
  onNavigate: (page: AppPage) => void;
  user: FarmerUser | null;
}

export function LandingPage({ onNavigate, user }: LandingPageProps) {
  return (
    <div className="bg-[#FAFBF7] text-[#14261C]">
      {/* Hero Split Section */}
      <section className="bg-white border-b border-[#E2E8DF]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-sm font-medium text-[#166534] tracking-tight mb-4">
                  Precision Crop Pathology &amp; Field Intelligence
                </p>
                <h1 className="font-display text-[clamp(2.25rem,4vw,3.6rem)] leading-[1.08] font-bold tracking-tight text-[#14261C] max-w-xl [text-wrap:balance]">
                  AI-Based Crop Disease Detection and Early Warning System
                </h1>
                <p className="mt-5 inline-block bg-[#FEF9C3] border border-[#EAB308]/35 px-4 py-2 rounded-lg text-base font-semibold text-[#713F12]">
                  Detect Early, Protect Crops, Save Agriculture.
                </p>
                <p className="mt-6 text-base sm:text-lg leading-relaxed text-[#4B5E52] max-w-[60ch]">
                  Upload a crop leaf photograph to diagnose fungal, bacterial, and viral infections in seconds. Combining visual deep-learning pathology analysis with live local weather risk tracking, farmers receive clear treatment steps and early outbreak warnings before yield loss spreads.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('detect')}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-base font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(user ? 'dashboard' : 'login')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-base font-medium text-[#14261C] bg-white border border-[#CBD5C8] rounded-lg hover:bg-[#FAFBF7] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
                >
                  {user ? 'Open Farmer Dashboard' : 'Farmer Sign In'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] lg:min-h-[430px] rounded-xl overflow-hidden border border-[#E2E8DF] bg-[#ECF2E8]">
                <img
                  src={PLATFORM_IMAGERY.heroField}
                  alt="Sunlit green agricultural crop fields monitored for early leaf disease prevention"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0D1E14]/75 via-[#0D1E14]/15 to-transparent"
                />
                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                  <p className="text-xs font-mono uppercase tracking-wider text-[#FEF08A]">
                    Field Diagnostic Coverage
                  </p>
                  <p className="mt-1 text-base font-medium text-white/95">
                    Supporting {SUPPORTED_CROPS.join(', ')} leaf pathology &amp; canopy risk surveillance.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Capability Strip directly below Hero Split */}
          <div className="mt-10 pt-8 border-t border-[#E2E8DF] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-mono text-2xl font-semibold text-[#166534] tabular-nums">7 Crops</p>
              <p className="mt-1 text-sm text-[#4B5E52]">
                Specialized agronomy guides for Tomato, Potato, Rice, Maize, Cotton, Apple, and Grape.
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#166534] tabular-nums">38+ Classes</p>
              <p className="mt-1 text-sm text-[#4B5E52]">
                Trained pathology taxonomy aligned with PlantVillage leaf disease diagnostic benchmarks.
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#166534] tabular-nums">Live Weather</p>
              <p className="mt-1 text-sm text-[#4B5E52]">
                Real-time humidity, rainfall, and temperature risk scoring for fungal and bacterial outbreaks.
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#166534] tabular-nums">Early Action</p>
              <p className="mt-1 text-sm text-[#4B5E52]">
                Structured symptom breakdown, field prevention, and organic or chemical treatment advice.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities Section */}
      <section className="py-16 lg:py-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#14261C] [text-wrap:balance]">
              How early detection protects every harvest cycle
            </h2>
            <p className="mt-3 text-base text-[#4B5E52] leading-relaxed">
              From single-leaf optical screening to farm-wide weather risk monitoring, every module works together to stop crop loss before it scales.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Primary Marquee Card */}
            <div className="lg:col-span-7 bg-white border border-[#E2E8DF] rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-mono font-medium text-[#166534]">01. AI Leaf Pathology</span>
                  <Camera className="w-5 h-5 text-[#166534]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-display text-2xl font-semibold text-[#14261C]">
                  Instant leaf image diagnosis &amp; confidence scoring
                </h3>
                <p className="mt-3 text-sm sm:text-base text-[#4B5E52] leading-relaxed">
                  Upload any JPG, JPEG, or PNG crop leaf photograph. The vision model inspects concentric rings, chlorotic halos, diamond blast lesions, and powdery textures to classify healthy vs. diseased foliage with structured disease guidance.
                </p>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-lg overflow-hidden border border-[#E2E8DF] bg-[#FAFBF7]">
                  <img
                    src={PLATFORM_IMAGERY.healthyLeaf}
                    alt="Healthy green tomato leaf specimen"
                    referrerPolicy="no-referrer"
                    className="w-full h-36 object-cover"
                  />
                  <div className="px-3 py-2 text-xs text-[#4B5E52]">
                    <span className="font-semibold text-[#166534]">Healthy</span> · Uniform chlorophyll
                  </div>
                </div>
                <div className="rounded-lg overflow-hidden border border-[#E2E8DF] bg-[#FAFBF7]">
                  <img
                    src={PLATFORM_IMAGERY.blightLeaf}
                    alt="Tomato leaf showing early blight concentric spots"
                    referrerPolicy="no-referrer"
                    className="w-full h-36 object-cover"
                  />
                  <div className="px-3 py-2 text-xs text-[#4B5E52]">
                    <span className="font-semibold text-[#B91C1C]">Diseased</span> · Early Blight lesions
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onNavigate('detect')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#166534] hover:text-[#14532D] cursor-pointer"
                >
                  Open AI Disease Scanner
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Secondary Stacked Capabilities */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="bg-white border border-[#E2E8DF] rounded-xl p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-mono font-medium text-[#166534]">02. Early Warning System</span>
                    <ShieldAlert className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
                  </div>
                  <h3 className="mt-2.5 font-display text-xl font-semibold text-[#14261C]">
                    High, Medium &amp; Low risk outbreak alerts
                  </h3>
                  <p className="mt-2 text-sm text-[#4B5E52] leading-relaxed">
                    Every diseased scan and high-humidity weather spike triggers an actionable warning banner with containment steps so neighboring plots stay protected.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#166534] hover:text-[#14532D] cursor-pointer w-fit"
                >
                  View Alerts &amp; Dashboard
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-[#FEF9C3]/75 border border-[#EAB308]/35 rounded-xl p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-mono font-medium text-[#713F12]">03. Weather &amp; Crop Management</span>
                    <CloudRain className="w-5 h-5 text-[#713F12]" aria-hidden="true" />
                  </div>
                  <h3 className="mt-2.5 font-display text-xl font-semibold text-[#14261C]">
                    Microclimate risk &amp; crop-specific protection
                  </h3>
                  <p className="mt-2 text-sm text-[#574518] leading-relaxed">
                    Track real-time temperature, humidity, and rainfall for your farm location alongside tailored disease prevention calendars for all 7 core crops.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('weather')}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#713F12] hover:text-[#14261C] cursor-pointer w-fit"
                >
                  Check Local Crop Weather
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Field Proof & Farmer Workflow Section */}
      <section className="bg-white border-y border-[#E2E8DF] py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-[#E2E8DF] bg-[#ECF2E8]">
              <img
                src={PLATFORM_IMAGERY.fieldSpecialist}
                alt="Agronomist inspecting crop foliage in sunlit green field"
                referrerPolicy="no-referrer"
                className="w-full h-80 object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2 text-sm font-medium text-[#166534]">
              <Sprout className="w-4 h-4" aria-hidden="true" />
              <span>Built for Field Agronomists &amp; Smallholder Farms</span>
            </div>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#14261C] [text-wrap:balance]">
              Stop blind spraying and preserve up to 35% more marketable yield
            </h2>
            <p className="mt-4 text-base text-[#4B5E52] leading-relaxed max-w-[65ch]">
              Traditional visual scouting often misses early fungal spores until 20% or more of a field shows necrotic blight. By logging leaf scans over time and pairing them with humidity thresholds, farmers intervene precisely when treatment is most effective and economical.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="px-5 py-3 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532D] transition-colors cursor-pointer"
              >
                Create Farmer Account
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="px-5 py-3 text-sm font-medium text-[#14261C] bg-[#FAFBF7] border border-[#CBD5C8] rounded-lg hover:bg-[#F1F5EC] transition-colors cursor-pointer"
              >
                Learn About Our Methodology
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
