import { useState, useEffect, Component } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
// import { AnimatePresence } from 'framer-motion';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { BuilderProvider, useBuilder } from './context/BuilderContext';
import Header from './components/common/Header';
import Sidebar from './components/common/Sidebar';
import OverviewPage from './components/overview/OverviewPage';
import ProjectsPage from './components/projects/ProjectsPage';
import DashboardBuilder from './components/dashboard/DashboardBuilder';
import DashboardView from './components/dashboard/DashboardView';
import ProjectSettingsPage from './components/governance/ProjectSettingsPage';
import ModelReviewPage from './components/governance/ModelReviewPage';
import apsService from './services/apsService';

import { Zap, LogIn, AlertCircle } from 'lucide-react';

class GlobalErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px', color: 'red', background: 'white', height: '100vh', overflow: 'auto' }}>
          <h1>Something went wrong.</h1>
          <details style={{ whiteSpace: 'pre-wrap' }}>
            {this.state.error && this.state.error.toString()}
            <br />
            {this.state.errorInfo && this.state.errorInfo.componentStack}
          </details>
          <button onClick={() => window.location.href = '/'} style={{ marginTop: '20px', padding: '10px' }}>
            Go Home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function LoginLogo() {
  const { theme } = useTheme();
  const src = theme === 'dark'
    ? '/Company_primary_lock-up_light_grey_RGB.svg'
    : '/Company_primary_lock-up_black_CMYK.svg';
  return (
    <img src={src} alt="Company" className="w-44 mb-10 object-contain" />
  );
}

function LoginScreen({ directToken, setDirectToken, handleDirectTokenSubmit, isExpired, handleClearToken }) {
  const { theme } = useTheme();

  // Light mode → indigo, dark mode → lime/cyan
  const accent = theme === 'light' ? {
    iconBg: 'linear-gradient(135deg,#3F32F1,#6B5FFE)',
    iconShadow: '0 0 40px rgba(63,50,241,0.4)',
    headingBg: 'linear-gradient(90deg,#3F32F1,#6B5FFE)',
    tagline: 'rgba(63,50,241,0.9)',
    glow: 'rgba(63,50,241,0.12)',
    dot: '#3F32F1',
    btnBg: '#3F32F1',
    btnColor: '#ffffff',
    btnShadow: '0 0 20px rgba(63,50,241,0.35)',
    zapColor: '#ffffff',
    goBg: '#3F32F1',
    goText: '#ffffff',
  } : {
    iconBg: 'linear-gradient(135deg,#a3e635,#22d3ee)',
    iconShadow: '0 0 40px rgba(204,246,85,0.3)',
    headingBg: 'linear-gradient(90deg,#bef264,#67e8f9)',
    tagline: 'rgba(204,246,85,0.8)',
    glow: 'rgba(204,246,85,0.1)',
    dot: '#a3e635',
    btnBg: null,
    btnColor: null,
    btnShadow: '0 0 20px rgba(204,246,85,0.2)',
    zapColor: null,
    goBg: null,
    goText: null,
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] text-center max-w-2xl mx-auto animate-fade-in relative z-10">

      {/* Company Logo */}
      <LoginLogo />

      {/* Hero Icon */}
      <div className="w-24 h-24 mb-8 rounded-3xl flex items-center justify-center animate-scale-in"
        style={{ background: accent.iconBg, boxShadow: accent.iconShadow }}>
        <span style={{ color: accent.zapColor ?? undefined }} className="text-4xl flex items-center justify-center w-full h-full">
          <span><Zap className="w-12 h-12" /></span>
        </span>
      </div>

      <h1 className="text-5xl md:text-6xl font-black mb-4 tracking-tighter">
        Design Insights{' '}
        <span className="text-transparent bg-clip-text" style={{ backgroundImage: accent.headingBg }}>Hub</span>
      </h1>

      <p className="text-gray-400 mb-10 text-lg max-w-lg leading-relaxed">
        Visualize data-driven insights from your Autodesk projects.
        <span className="block mt-2 text-sm font-mono" style={{ color: accent.tagline }}>Connect. Analyze. Optimize.</span>
      </p>

      <div className="w-full rounded-2xl p-8 border border-[var(--color-border)] bg-[var(--color-bg-elevated)] relative overflow-hidden group shadow-2xl">
        {/* Glow Effect */}
        <div className="absolute top-0 right-0 w-64 h-64 blur-[80px] rounded-full pointer-events-none transition-all duration-700"
          style={{ background: accent.glow }}></div>

        {/* Option 1: Standard Login */}
        <div className="mb-8 relative z-10">
          <div className="text-xs font-mono text-gray-500 mb-3 uppercase tracking-widest flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: accent.dot }}></span> Recommended
          </div>
          <button
            onClick={() => apsService.login()}
            className="btn btn-primary w-full py-4 text-lg flex items-center justify-center gap-3"
            style={{
              boxShadow: accent.btnShadow,
              ...(accent.btnBg && { background: accent.btnBg, color: accent.btnColor, borderColor: accent.btnBg })
            }}
          >
            <span><LogIn className="w-5 h-5" style={{ color: accent.btnColor ?? undefined }} /></span>
            Login with Autodesk
          </button>
        </div>

        <div className="flex items-center gap-4 my-6 opacity-30">
          <div className="h-px bg-white flex-1"></div>
          <span className="text-xs font-mono uppercase">Or via Token</span>
          <div className="h-px bg-white flex-1"></div>
        </div>

        {/* Option 2: Direct Token */}
        <form onSubmit={handleDirectTokenSubmit} className="text-left relative z-10">
          <div className="flex gap-3">
            <input
              type="password"
              placeholder="Paste Access Token..."
              value={directToken}
              onChange={(e) => setDirectToken(e.target.value)}
              className="flex-1 bg-[var(--color-bg-highlight)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-[var(--color-text-base)] placeholder-[var(--color-text-subdued)] focus:outline-none focus:border-[var(--color-text-base)] transition-all"
            />
            <button
              type="submit"
              className="px-6 py-3 rounded-xl font-medium transition-all hover:scale-105 active:scale-95"
              style={accent.goBg
                ? { background: accent.goBg, color: accent.goText, border: `1px solid ${accent.goBg}` }
                : { background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }
              }
            >
              Go
            </button>
            {isExpired && (
              <button
                type="button"
                onClick={handleClearToken}
                className="px-4 py-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 font-medium transition-all"
                title="Clear Token"
              >
                Clear
              </button>
            )}
          </div>
          <p className={`mt-3 text-xs flex items-center gap-1 ${isExpired ? 'text-red-400 animate-pulse' : 'text-gray-500'}`}>
            <span>{isExpired ? <AlertCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}</span>
            {isExpired ? 'Token Expired - Please provide a new one' : 'Direct tokens expire in 60 minutes'}
          </p>
        </form>
      </div>
    </div>
  );
}


// Sidebar wrapper that uses builder context
function SidebarWithBuilder({ user, isCollapsed, toggleCollapse }) {
  const builder = useBuilder();

  return (
    <Sidebar
      user={user}
      isCollapsed={isCollapsed}
      toggleCollapse={toggleCollapse}
      builderPages={builder.pages}
      onSave={builder.callbacks.onSave}
      onPreview={builder.callbacks.onPreview}
      onPublish={builder.callbacks.onPublish}
      // New Builder Props
      activeTab={builder.activeTab}
      onTabSelect={builder.setBuilderActiveTab}
      onAddComponent={builder.callbacks.onAddComponent}
      onOpenSources={builder.callbacks.onOpenSources}
      onOpenSettings={builder.callbacks.onOpenSettings}
      componentTypes={builder.callbacks.componentTypes}
      onExit={builder.callbacks.onExit}
      onSyncToCloud={builder.callbacks.onSyncToCloud}
      onLoadFromCloud={builder.callbacks.onLoadFromCloud}
      onCreateDashboard={builder.callbacks.onCreateDashboard}
    />
  );
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [directToken, setDirectToken] = useState('');
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const initAuth = async () => {
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.substring(1));

      // The backend drops the token in the URL hash instead of the search query
      if (hashParams.has('access_token')) {
        const success = await apsService.handleCallback();
        if (success) {
          setIsAuthenticated(true);
          const profile = await apsService.getUserProfile();
          setUser(profile || { userName: "Design Team", emailId: "Workspace Member" });
        }
      } else if (searchParams.has('token')) {
        const success = await apsService.setDirectToken(searchParams.get('token'));
        if (success) {
          setIsAuthenticated(true);
          const profile = await apsService.getUserProfile();
          setUser(profile || { userName: "Design Team", emailId: "Workspace Member" });
          window.history.replaceState(null, null, '/');
        }
      } else {
        if (apsService.accessToken) {
          if (apsService.isTokenExpired()) {
            console.log("Token found but expired.");
            setIsExpired(true);
            setDirectToken(apsService.accessToken);
          } else {
            setIsAuthenticated(true);
            try {
              const profile = await apsService.getUserProfile();
              if (profile) {
                setUser(profile);
              } else {
                console.warn("Failed to fetch user profile, but token is valid");
                setUser({ userName: "User", emailId: "" });
              }
            } catch (error) {
              console.error("Error fetching profile:", error);
              setUser({ userName: "User", emailId: "" });
            }
          }
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  const handleDirectTokenSubmit = async (e) => {
    e.preventDefault();
    if (!directToken) return;
    setIsLoading(true);
    const success = await apsService.setDirectToken(directToken);
    if (success) {
      setIsAuthenticated(true);
      setIsExpired(false);
      const profile = await apsService.getUserProfile();
      setUser(profile || { userName: "Design Team", emailId: "Workspace Member" });
    }
    setIsLoading(false);
  };

  const handleClearToken = () => {
    apsService.clearToken();
    setIsAuthenticated(false);
    setIsExpired(false);
    setDirectToken('');
    setUser(null);
  };

  useEffect(() => {
    // Eva icons removed
  }, [isAuthenticated, user]);

  return (
    <GlobalErrorBoundary>
      <ThemeProvider>
        <BuilderProvider>
          <Router>
            <div className="flex min-h-screen bg-[var(--color-bg-base)] text-[var(--color-text-base)] transition-colors duration-200">
              {isAuthenticated && (
                <SidebarWithBuilder
                  user={user}
                  isCollapsed={sidebarCollapsed}
                  toggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
                />
              )}

              <div className={`flex-1 flex flex-col transition-all duration-300 ease-in-out ${isAuthenticated ? (sidebarCollapsed ? 'ml-16' : 'ml-60') : ''}`}>
                <Header
                  user={user}
                  isAuthenticated={isAuthenticated}
                  onLogin={() => apsService.login()}
                  onLogout={() => apsService.logout()}
                />



                <main className="flex-1 overflow-auto bg-[var(--color-bg-base)] relative">
                  {!isAuthenticated ? (
                    <LoginScreen
                      directToken={directToken}
                      setDirectToken={setDirectToken}
                      handleDirectTokenSubmit={handleDirectTokenSubmit}
                      isExpired={isExpired}
                      handleClearToken={handleClearToken}
                    />
                  ) : (
                    <Routes>
                      <Route path="/" element={<Navigate to="/projects" replace />} />
                      <Route path="/projects" element={<ProjectsPage />} />
                      <Route path="/project/:projectId" element={<OverviewPage />} />
                      <Route path="/project/:projectId/model-review" element={<ModelReviewPage />} />
                      <Route path="/project/:projectId/model-review/:modelId" element={<ModelReviewPage />} />
                      <Route path="/project/:projectId/settings" element={<ProjectSettingsPage />} />
                      <Route path="/project/:projectId/dashboard/new" element={<DashboardBuilder />} />
                      <Route path="/project/:projectId/dashboard/edit/:id" element={<DashboardBuilder />} />
                      <Route path="/project/:projectId/dashboard/view/:id" element={<DashboardView />} />

                      {/* Legacy Routes */}
                      <Route path="/overview" element={<Navigate to="/projects" replace />} />
                      <Route path="/dashboard/new" element={<DashboardBuilder />} />
                      <Route path="/dashboard/edit/:id" element={<DashboardBuilder />} />
                      <Route path="/dashboard/view/:id" element={<DashboardView />} />
                    </Routes>
                  )}
                </main>
              </div>
            </div>
          </Router>
        </BuilderProvider>
      </ThemeProvider>
    </GlobalErrorBoundary >
  );
}

export default App;
