import { useCallback, useEffect, useState } from 'react';
import { fetchCropPlots, fetchScanHistory, fetchWeatherReport } from './api/client';
import { AboutAndContact } from './components/AboutAndContact';
import { AuthPages } from './components/AuthPages';
import { DiseaseScanner } from './components/DiseaseScanner';
import { FarmerDashboard } from './components/FarmerDashboard';
import { Footer } from './components/Footer';
import { LandingPage } from './components/LandingPage';
import { Navbar } from './components/Navbar';
import { WeatherAndCrops } from './components/WeatherAndCrops';
import type { AppPage, CropPlot, FarmerUser, ScanRecord, WeatherReport } from './types';

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<FarmerUser | null>(null);
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [crops, setCrops] = useState<CropPlot[]>([]);
  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState<string[]>([]);
  const [weather, setWeather] = useState<WeatherReport | null>(null);

  const navigate = useCallback((page: AppPage) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Load initial weather report based on user location or default agricultural region
  useEffect(() => {
    const loc = user?.location || 'Pune, India';
    let cancelled = false;
    fetchWeatherReport(loc)
      .then((res) => {
        if (!cancelled) {
          setWeather(res.weather);
        }
      })
      .catch(() => {
        // Weather page lets user retry manually if network fails
      });
    return () => {
      cancelled = true;
    };
  }, [user?.location]);

  // Load persisted farmer scans & crop plots upon sign-in
  useEffect(() => {
    if (!authToken) {
      setScans([]);
      setCrops([]);
      setAcknowledgedAlerts([]);
      return;
    }

    let cancelled = false;
    Promise.all([fetchScanHistory(authToken), fetchCropPlots(authToken)])
      .then(([scanRes, cropRes]) => {
        if (!cancelled) {
          setScans(scanRes.scans);
          setAcknowledgedAlerts(scanRes.acknowledgedAlerts);
          setCrops(cropRes.crops);
        }
      })
      .catch(() => {
        // Keep empty defaults if fetch fails
      });

    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const handleAuthenticated = (token: string, loggedInUser: FarmerUser) => {
    setAuthToken(token);
    setUser(loggedInUser);
    navigate('dashboard');
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setScans([]);
    setCrops([]);
    setAcknowledgedAlerts([]);
    navigate('home');
  };

  const handleScanSaved = (newScan: ScanRecord) => {
    setScans((prev) => [newScan, ...prev]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF7] text-[#14261C]">
      <Navbar
        currentPage={currentPage}
        onNavigate={navigate}
        user={user}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <LandingPage onNavigate={navigate} user={user} />
        )}

        {currentPage === 'dashboard' && (
          <FarmerDashboard
            user={user}
            token={authToken}
            scans={scans}
            crops={crops}
            weather={weather}
            acknowledgedAlerts={acknowledgedAlerts}
            onScansUpdated={setScans}
            onAcknowledgedUpdated={setAcknowledgedAlerts}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'detect' && (
          <DiseaseScanner
            user={user}
            token={authToken}
            onScanSaved={handleScanSaved}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'weather' && (
          <WeatherAndCrops
            user={user}
            token={authToken}
            weather={weather}
            crops={crops}
            onWeatherUpdated={setWeather}
            onCropsUpdated={setCrops}
          />
        )}

        {currentPage === 'about' && <AboutAndContact />}

        {(currentPage === 'login' || currentPage === 'register') && (
          <AuthPages
            mode={currentPage}
            onSwitchMode={(mode) => navigate(mode)}
            onAuthenticated={handleAuthenticated}
            onNavigate={navigate}
          />
        )}
      </main>

      <Footer onNavigate={navigate} user={user} />
    </div>
  );
}
