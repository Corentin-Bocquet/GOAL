
import React, { useState, useEffect, useRef } from 'react';
import { LogEntry, AppSettings, DEFAULT_SETTINGS, DayConfig, User, GamificationProfile } from './types';
import { formatDate, getDayLogs, formatTime } from './utils';
import LogView from './components/LogView';
import Dashboard from './components/Dashboard';
import Settings from './components/Settings';
import DailySetup from './components/DailySetup';
import AuthScreen from './components/AuthScreen';
import PlanningView from './components/PlanningView';
import GoalsView from './components/GoalsView';
import ProfileView from './components/ProfileView'; 
import DailyRewardModal from './components/DailyRewardModal';
import DailyObjectiveModal from './components/DailyObjectiveModal';
import { playSFX, toggleMute, getMuteState } from './utils/sound';
import { LayoutDashboard, ListTodo, Settings as SettingsIcon, Download, Moon, Sun, LogOut, Share2, Calendar, Wallet, Target, X, User as UserIcon, Volume2, VolumeX, Lock, RefreshCw } from 'lucide-react';

// --- TOAST COMPONENT ---
interface Toast { id: string; message: string; type: 'success' | 'info' | 'xp' | 'error' | 'warning' }
const ToastContainer: React.FC<{ toasts: Toast[], removeToast: (id: string) => void }> = ({ toasts, removeToast }) => (
    <div className="fixed top-4 right-4 z-[200] flex flex-col gap-2">
        {toasts.map(t => (
            <div key={t.id} className={`flex items-center gap-3 p-4 rounded-xl shadow-2xl backdrop-blur-md border animate-in slide-in-from-right duration-300 ${t.type === 'xp' ? 'bg-purple-900/80 border-purple-500 text-purple-100' : t.type === 'error' ? 'bg-red-900/80 border-red-500 text-red-100' : t.type === 'warning' ? 'bg-amber-900/80 border-amber-500 text-amber-100' : 'bg-stone-900/80 border-stone-700 text-stone-200'}`}>
                {t.type === 'xp' && <span className="text-xl">✨</span>}
                {t.type === 'error' && <Lock size={18} />}
                {t.type === 'warning' && <RefreshCw size={18} className="animate-spin-slow" />}
                <p className="font-bold text-sm">{t.message}</p>
                <button onClick={() => removeToast(t.id)} className="ml-2 opacity-50 hover:opacity-100"><X size={14}/></button>
            </div>
        ))}
    </div>
);

const App: React.FC = () => {
  // --- Auth State ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  
  // --- App State ---
  // Default tab changed to 'goals'
  const [activeTab, setActiveTab] = useState<'log' | 'dashboard' | 'settings' | 'planning' | 'expenses' | 'goals' | 'profile'>('goals');
  const [currentDate, setCurrentDate] = useState<string>(formatDate(new Date()));
  const [isEditingConfig, setIsEditingConfig] = useState(false);
  const [showDailyReward, setShowDailyReward] = useState(false);
  const [showObjectiveModal, setShowObjectiveModal] = useState(false);
  const [isMuted, setIsMuted] = useState(getMuteState());
  
  // --- Battle Lock State ---
  const [isBattleActive, setIsBattleActive] = useState(false);
  
  // --- Persistence State (User Scoped) ---
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [dayConfigs, setDayConfigs] = useState<Record<string, DayConfig>>({});
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  
  // Loading States
  const [isSessionLoaded, setIsSessionLoaded] = useState(false); // Has the app checked for a user?
  const [isDataLoaded, setIsDataLoaded] = useState(false); // Has the user data been retrieved?
  
  // Theme State (Forced Dark Mode for Game Feel)
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  const addToast = (message: string, type: 'success' | 'info' | 'xp' | 'error' | 'warning' = 'info') => {
      const id = Math.random().toString(36);
      setToasts(prev => [...prev, { id, message, type }]);
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 6000); // Longer timeout
  };

  // 1. Check for existing session on mount (Run ONCE)
  useEffect(() => {
      try {
          const sessionUser = localStorage.getItem('pf_current_session');
          if (sessionUser) {
              const user = JSON.parse(sessionUser);
              if (user && user.id) {
                  setCurrentUser(user);
                  checkDailyReward(user.id);
                  // Sync Reminder Toast
                  setTimeout(() => {
                      addToast("Rappel Système : Vérifiez que vos données locales sont à jour via le profil.", 'warning');
                  }, 2000);
              } else {
                  // Corrupted session
                  localStorage.removeItem('pf_current_session');
              }
          }
      } catch (e) {
          console.error("Session load error", e);
          localStorage.removeItem('pf_current_session');
      } finally {
          setIsSessionLoaded(true);
      }
  }, []);

  // 2. Load User Data when currentUser changes
  useEffect(() => {
    if (!currentUser) {
        setIsDataLoaded(false);
        return;
    }

    // Temporarily disable saving while we load new data
    setIsDataLoaded(false);

    const prefix = `user_${currentUser.id}_`;
    
    const savedLogs = localStorage.getItem(`${prefix}productivity-logs`);
    const savedConfigs = localStorage.getItem(`${prefix}productivity-day-configs`);
    const savedSettings = localStorage.getItem(`${prefix}productivity-settings`);
    
    if (savedLogs) setLogs(JSON.parse(savedLogs)); else setLogs([]); 
    if (savedConfigs) setDayConfigs(JSON.parse(savedConfigs)); else setDayConfigs({});
    if (savedSettings) setSettings(JSON.parse(savedSettings)); else setSettings(DEFAULT_SETTINGS);

    // Data is now loaded, enable saving
    setIsDataLoaded(true);
  }, [currentUser]);

  // 3. Save User Data (Auto-save)
  // CRITICAL: Only run this if currentUser exists AND isDataLoaded is true
  useEffect(() => {
    if (!currentUser || !isDataLoaded) return;
    
    const prefix = `user_${currentUser.id}_`;
    localStorage.setItem(`${prefix}productivity-logs`, JSON.stringify(logs));
    localStorage.setItem(`${prefix}productivity-day-configs`, JSON.stringify(dayConfigs));
    localStorage.setItem(`${prefix}productivity-settings`, JSON.stringify(settings));
  }, [logs, dayConfigs, settings, currentUser, isDataLoaded]);

  const handleLogin = (user: User) => {
      localStorage.setItem('pf_current_session', JSON.stringify(user));
      setCurrentUser(user);
      setActiveTab('goals'); // Default to RPG on login too
      addToast(`Connexion établie. Profil chargé : ${user.username}`, 'success');
      playSFX('success');
      checkDailyReward(user.id);
      
      // Sync Reminder
      setTimeout(() => {
          addToast("Synchronisation : Importez vos données si vous changez d'appareil.", 'warning');
      }, 1500);
  };

  const handleLogout = () => {
      if (isBattleActive) {
          playSFX('error');
          addToast("COMBAT EN COURS ! Impossible de se déconnecter.", 'error');
          return;
      }
      localStorage.removeItem('pf_current_session');
      setCurrentUser(null);
      setLogs([]);
      setDayConfigs({});
      setSettings(DEFAULT_SETTINGS);
      setIsDataLoaded(false);
  };

  // --- NAVIGATION LOCK LOGIC ---
  const handleNavigation = (tab: typeof activeTab) => {
      if (isBattleActive) {
          playSFX('error');
          addToast("COMBAT EN COURS ! Fuyez (Abandonnez) pour changer d'onglet.", 'error');
          return;
      }
      setActiveTab(tab);
  };

  // --- DAILY REWARD LOGIC ---
  const checkDailyReward = (userId: string) => {
      const today = new Date().toISOString().split('T')[0];
      const profileKey = `gamification_profile_${userId}`;
      const savedProfile = localStorage.getItem(profileKey);
      
      let profile: GamificationProfile;
      
      if (savedProfile) {
          profile = JSON.parse(savedProfile);
      } else {
          // Initialize default if new user (so they get the chest too)
          profile = {
             coins: 100, gems: 5, streak: 1, lastLogin: '', 
             inventory: [], avatar: '👤', banner: 'bg-stone-900', 
             unlockedBadges: [], battlePassXp: 0, activePotions: []
          };
      }

      if (profile.lastLogin !== today) {
          setShowDailyReward(true);
      } else {
          // Reward already claimed, check if we need to show Objective Modal
          checkGoalsEmpty(userId);
      }
  };

  const checkGoalsEmpty = (userId: string) => {
      const savedGoals = localStorage.getItem(`goals_${userId}`);
      if (!savedGoals || JSON.parse(savedGoals).length === 0) {
          setShowObjectiveModal(true);
      }
  };

  const handleClaimReward = (coins: number, gems: number, xp: number) => {
      if (!currentUser) return;
      const today = new Date().toISOString().split('T')[0];
      const profileKey = `gamification_profile_${currentUser.id}`;
      const savedProfile = localStorage.getItem(profileKey);

      let profile: GamificationProfile = savedProfile ? JSON.parse(savedProfile) : {
          coins: 0, gems: 0, streak: 0, lastLogin: '', inventory: [], avatar: '👤', banner: 'bg-stone-900', unlockedBadges: [], battlePassXp: 0, activePotions: []
      };

      // Streak Logic
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      let newStreak = profile.streak;
      if (profile.lastLogin === yesterdayStr) {
          newStreak += 1;
      } else if (profile.lastLogin !== today) {
           newStreak = 1; // Reset if missed a day (unless it's the first time today)
      }

      const updatedProfile: GamificationProfile = {
          ...profile,
          coins: profile.coins + coins,
          gems: profile.gems + gems,
          battlePassXp: profile.battlePassXp + xp,
          lastLogin: today,
          streak: newStreak
      };

      localStorage.setItem(profileKey, JSON.stringify(updatedProfile));
      setShowDailyReward(false);
      addToast(`Récompense Quotidienne: +${coins} Or, +${gems} Gemmes !`, 'xp');

      // After claiming, check for objectives
      checkGoalsEmpty(currentUser.id);
  };

  const handleUpdateUser = (updatedUser: User) => {
      setCurrentUser(updatedUser);
      localStorage.setItem('pf_current_session', JSON.stringify(updatedUser));
      
      // Update Registry
      const registry: User[] = JSON.parse(localStorage.getItem('pf_users_registry') || '[]');
      const newRegistry = registry.map(u => u.id === updatedUser.id ? updatedUser : u);
      localStorage.setItem('pf_users_registry', JSON.stringify(newRegistry));
  };

  const handleUpdateLog = (newLog: LogEntry) => {
    setLogs(prev => {
      const index = prev.findIndex(l => l.id === newLog.id);
      if (index >= 0) {
        const updated = [...prev];
        updated[index] = newLog;
        return updated;
      }
      return [...prev, newLog];
    });
    // XP Toast Simulation
    if (newLog.isFilled && Math.random() > 0.7) {
        addToast("+20 XP : Donnée enregistrée", 'xp');
    }
  };

  const handleSaveConfig = (config: DayConfig) => {
    setDayConfigs(prev => ({ ...prev, [config.date]: config }));
    setIsEditingConfig(false);
    addToast("Configuration de mission mise à jour.", 'success');
  };

  const handleToggleSound = () => {
      const newState = toggleMute();
      setIsMuted(newState);
  };
  
  // Show loading screen until we've checked for a session
  if (!isSessionLoaded) return <div className="flex h-screen items-center justify-center bg-black text-stone-500 font-mono animate-pulse">Initialisation du Système...</div>;
  
  if (!currentUser) return <AuthScreen onLogin={handleLogin} />;

  const hasConfigForDay = !!dayConfigs[currentDate];

  return (
    <div className="min-h-screen bg-[#050505] text-stone-200 font-sans selection:bg-purple-900 selection:text-white overflow-x-hidden relative">
      
      {/* GLOBAL BACKGROUND EFFECTS */}
      <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-0 left-0 w-full h-[500px] bg-gradient-to-b from-blue-900/10 to-transparent opacity-50"></div>
          <div className="absolute bottom-0 left-0 w-full h-[300px] bg-gradient-to-t from-purple-900/10 to-transparent opacity-30"></div>
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-600/5 blur-[120px] rounded-full"></div>
      </div>

      <ToastContainer toasts={toasts} removeToast={(id) => setToasts(prev => prev.filter(t => t.id !== id))} />

      {/* GLOBAL MUTE BUTTON (High Z-Index) */}
      <button 
        onClick={handleToggleSound} 
        className="fixed top-4 left-4 z-[9999] p-3 bg-stone-950/80 border border-stone-800 rounded-full text-stone-400 hover:text-white hover:border-stone-500 transition-all shadow-lg backdrop-blur-md"
        title={isMuted ? "Activer le son" : "Couper le son"}
      >
        {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
      </button>

      {/* DAILY REWARD MODAL */}
      {showDailyReward && (
          <DailyRewardModal 
            onClaim={handleClaimReward} 
            onClose={() => { setShowDailyReward(false); checkGoalsEmpty(currentUser.id); }} 
          />
      )}

      {/* DAILY OBJECTIVE MODAL (Triggers if goals empty) */}
      {showObjectiveModal && (
          <DailyObjectiveModal 
            userId={currentUser.id} 
            onClose={() => setShowObjectiveModal(false)}
          />
      )}

      {/* Sidebar Navigation (The Dock) */}
      <nav className={`fixed bottom-0 w-full bg-stone-950/80 backdrop-blur-xl border-t border-stone-800 md:w-20 md:h-screen md:border-r md:border-t-0 md:flex md:flex-col md:items-center md:py-8 z-50 shadow-[0_-5px_20px_rgba(0,0,0,0.5)] transition-all ${isBattleActive ? 'grayscale opacity-50 pointer-events-none' : ''}`}>
        {/* LOGO AREA REPLACED WITH AVATAR */}
        <div className="hidden md:flex mb-8 items-center justify-center w-12 h-12 rounded-full overflow-hidden border-2 border-[#8B4513] bg-stone-900 shadow-lg cursor-default select-none">
             {currentUser.avatar && (currentUser.avatar.startsWith('data:') || currentUser.avatar.startsWith('http')) ? (
                <img src={currentUser.avatar} className="w-full h-full object-cover" alt="User" />
             ) : (
                <span className="font-black text-[#8B4513] tracking-tighter text-sm">PF</span>
             )}
        </div>
        
        {/* Pointer events set to auto for the wrapper to catch clicks when active, but NavButtons handle the click logic */}
        <div className={`flex justify-around w-full md:flex-col md:gap-6 md:justify-start px-2 md:px-0 ${isBattleActive ? 'pointer-events-auto' : ''}`}>
          <NavButton active={activeTab === 'goals'} onClick={() => handleNavigation('goals')} icon={<Target size={24} />} label="RPG" isSpecial />
          <div className="w-px h-8 bg-stone-800 md:w-8 md:h-px md:mx-auto"></div>
          <NavButton active={activeTab === 'log'} onClick={() => handleNavigation('log')} icon={<ListTodo size={24} />} label="LOG" />
          <NavButton active={activeTab === 'dashboard'} onClick={() => handleNavigation('dashboard')} icon={<LayoutDashboard size={24} />} label="DATA" />
          <NavButton active={activeTab === 'planning'} onClick={() => handleNavigation('planning')} icon={<Calendar size={24} />} label="PLAN" />
          <div className="w-px h-8 bg-stone-800 md:w-8 md:h-px md:mx-auto"></div>
          <NavButton active={activeTab === 'profile'} onClick={() => handleNavigation('profile')} icon={<UserIcon size={24} />} label="USER" />
          <NavButton active={activeTab === 'settings'} onClick={() => handleNavigation('settings')} icon={<SettingsIcon size={24} />} label="SYS" />
        </div>
        
        <div className={`hidden md:flex mt-auto flex-col gap-4 mb-4 items-center ${isBattleActive ? 'pointer-events-auto' : ''}`}>
             <button onClick={handleLogout} className="p-3 text-red-500 hover:text-red-400 transition-colors border-t border-stone-800 w-full flex justify-center mt-2 pt-4" title="Déconnexion">
                <LogOut size={20} />
             </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="relative z-10 pb-24 md:pl-20 md:pb-0 p-4 md:p-8 min-h-screen">
        <div className="max-w-7xl mx-auto">
            
            {/* Top Bar */}
            <div className="flex justify-between items-center mb-8 bg-stone-900/50 backdrop-blur-md p-4 rounded-2xl border border-stone-800 ml-12 md:ml-0">
                 <div className="flex items-center gap-3">
                     <button onClick={() => handleNavigation('profile')} className="flex items-center gap-3 hover:bg-stone-800 p-2 rounded-lg transition-colors group">
                         <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/50 group-hover:scale-105 transition-transform overflow-hidden">
                             {currentUser.avatar && (currentUser.avatar.startsWith('data:') || currentUser.avatar.startsWith('http')) ? (
                                <img src={currentUser.avatar} className="w-full h-full object-cover" />
                             ) : (
                                <UserIcon size={16} />
                             )}
                         </div>
                         <div className="text-sm text-stone-400 font-mono">
                            OPERATOR: <span className="font-bold text-emerald-400 group-hover:text-emerald-300">{currentUser.username}</span>
                         </div>
                     </button>
                 </div>

                 {(activeTab === 'log' || activeTab === 'dashboard') && (
                    <div className="flex items-center gap-4">
                        <button onClick={() => { const d = new Date(currentDate); d.setDate(d.getDate() - 1); setCurrentDate(formatDate(d)); }} className="text-stone-500 hover:text-white transition-colors">&larr;</button>
                        <span className="font-mono text-stone-300 font-bold">{new Date(currentDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
                        <button onClick={() => { const d = new Date(currentDate); d.setDate(d.getDate() + 1); setCurrentDate(formatDate(d)); }} className="text-stone-500 hover:text-white transition-colors">&rarr;</button>
                    </div>
                 )}
            </div>

            {/* View Switcher */}
            {activeTab === 'log' && (
                !hasConfigForDay || isEditingConfig ? (
                    <DailySetup date={currentDate} onSave={handleSaveConfig} existingConfig={isEditingConfig ? dayConfigs[currentDate] : undefined} onCancel={hasConfigForDay ? () => setIsEditingConfig(false) : undefined} />
                ) : (
                    <LogView currentDate={currentDate} logs={logs} dayConfig={dayConfigs[currentDate]} settings={settings} onUpdateLog={handleUpdateLog} onEditConfig={() => setIsEditingConfig(true)} />
                )
            )}
            {activeTab === 'dashboard' && <Dashboard currentDate={currentDate} allLogs={logs} settings={settings} dayConfig={dayConfigs[currentDate]} isDarkMode={true} />}
            {activeTab === 'planning' && <PlanningView settings={settings} />}
            {activeTab === 'goals' && (
                <GoalsView 
                    user={currentUser} 
                    onGoToProfile={() => handleNavigation('profile')} 
                    onBattleStatusChange={setIsBattleActive} 
                />
            )}
            {activeTab === 'settings' && <Settings settings={settings} onSave={setSettings} />}
            {activeTab === 'profile' && <ProfileView user={currentUser} onUpdateUser={handleUpdateUser} onLogout={handleLogout} />}
        </div>
      </main>
    </div>
  );
};

const NavButton: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string; isSpecial?: boolean }> = ({ active, onClick, icon, label, isSpecial }) => (
  <button 
    onClick={() => { playSFX('click'); onClick(); }}
    className={`group relative flex flex-col items-center justify-center w-full py-4 md:py-0 md:w-12 md:h-12 md:rounded-xl transition-all duration-300 ${
      active 
        ? (isSpecial ? 'text-white bg-purple-600 shadow-[0_0_15px_rgba(147,51,234,0.5)]' : 'text-stone-950 bg-stone-100 shadow-[0_0_15px_rgba(255,255,255,0.2)]')
        : 'text-stone-500 hover:text-stone-300 hover:bg-stone-900'
    }`}
  >
    {icon}
    <span className="text-[9px] mt-1 md:hidden font-black tracking-widest">{label}</span>
    {active && <div className="hidden md:block absolute -right-3 w-1 h-6 bg-white rounded-l-full"></div>}
  </button>
);

export default App;
