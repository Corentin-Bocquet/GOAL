
import React, { useState, useEffect } from 'react';
import { User, DEFAULT_SETTINGS } from '../types';
import { Lock, User as UserIcon, LogIn, Sword, Chrome, AlertCircle, Gamepad2, Shield, Upload, Download, CheckCircle2 } from 'lucide-react';
import { playSFX } from '../utils/sound';

interface AuthScreenProps {
  onLogin: (user: User) => void;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin }) => {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  // New state to help user know if account exists on this device
  const [accountExists, setAccountExists] = useState(false);

  // Initialize Google Button
  useEffect(() => {
    // Check if Google script is loaded
    if (window.google && window.google.accounts) {
        try {
            window.google.accounts.id.initialize({
                client_id: DEFAULT_SETTINGS.googleClientId,
                callback: handleGoogleCallback,
                auto_select: false,
                cancel_on_tap_outside: true,
                context: isLoginMode ? 'signin' : 'signup'
            });
            window.google.accounts.id.renderButton(
                document.getElementById("googleIconLogin"),
                { 
                    theme: "filled_black", 
                    size: "large", 
                    width: "100%", 
                    text: isLoginMode ? "signin_with" : "signup_with",
                    shape: "pill"
                }
            );
        } catch (e) {
            console.error("Google Auth Init Error", e);
        }
    }
  }, [isLoginMode]);

  // Check if username exists in local storage as user types
  useEffect(() => {
      const usersRegistry = JSON.parse(localStorage.getItem('pf_users_registry') || '[]');
      const found = usersRegistry.some((u: User) => u.username.toLowerCase() === username.toLowerCase().trim());
      setAccountExists(found);
  }, [username]);

  const handleGoogleCallback = (response: any) => {
      // Decode JWT to get user info (Local implementation without backend verification)
      try {
        const base64Url = response.credential.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        
        const payload = JSON.parse(jsonPayload);
        
        const googleUser: User = {
            id: `google_${payload.sub}`,
            username: payload.name || payload.email,
            authMethod: 'google',
            createdAt: Date.now(),
            avatar: payload.picture // Get Google Avatar
        };

        // Save/Update user in local registry
        saveUserToRegistry(googleUser);
        onLogin(googleUser);

      } catch (e) {
          setError("Erreur lors de la connexion Google.");
      }
  };

  const handleLocalAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username || !password) {
      setError("Veuillez remplir tous les champs.");
      playSFX('error');
      return;
    }

    // Force refresh registry from storage to ensure we have latest data
    const usersRegistry = JSON.parse(localStorage.getItem('pf_users_registry') || '[]');
    const cleanUsername = username.toLowerCase().trim();
    
    // Hash-like ID generation for consistency
    const deterministicId = `local_${btoa(cleanUsername)}`;

    if (isLoginMode) {
      // LOGIN LOGIC
      // Case insensitive check
      const user = usersRegistry.find((u: User) => u.username.toLowerCase() === cleanUsername && u.authMethod === 'local');
      
      if (user) {
          if (user.password === btoa(password)) { 
             onLogin(user);
          } else {
             setError("Mot de passe incorrect.");
             playSFX('error');
          }
      } else {
         setError("Compte introuvable sur cet appareil.");
         playSFX('error');
      }
    } else {
      // SIGNUP LOGIC
      if (usersRegistry.find((u: User) => u.username.toLowerCase() === cleanUsername)) {
          setError("Ce pseudo est déjà pris sur cet appareil.");
          playSFX('error');
          return;
      }

      const newUser: User = {
          id: deterministicId, 
          username: username.trim(), // Keep original casing for display
          password: btoa(password), 
          authMethod: 'local',
          createdAt: Date.now(),
          avatar: '' // Default
      };

      saveUserToRegistry(newUser);
      
      // Delay slightly to ensure storage write
      setTimeout(() => {
          onLogin(newUser);
      }, 100);
    }
  };

  const saveUserToRegistry = (user: User) => {
      const currentRegistry = JSON.parse(localStorage.getItem('pf_users_registry') || '[]');
      const existingIndex = currentRegistry.findIndex((u: User) => u.id === user.id);
      
      let newRegistry;
      if (existingIndex >= 0) {
          newRegistry = [...currentRegistry];
          newRegistry[existingIndex] = user;
      } else {
          newRegistry = [...currentRegistry, user];
      }
      
      localStorage.setItem('pf_users_registry', JSON.stringify(newRegistry));
  };

  // --- MANUAL SYNC (IMPORT) ---
  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const resultStr = event.target?.result as string;
                const data = JSON.parse(resultStr);
                
                // Validate structure roughly
                if (!data || typeof data !== 'object') throw new Error("Format invalide");

                let importedCount = 0;
                Object.keys(data).forEach(key => {
                    localStorage.setItem(key, data[key]);
                    importedCount++;
                });
                
                playSFX('success');
                alert(`Synchronisation réussie (${importedCount} éléments). Rechargement...`);
                window.location.reload();
            } catch (err) {
                console.error(err);
                playSFX('error');
                alert("Fichier de sauvegarde invalide.");
            }
        };
        reader.readAsText(file);
        e.target.value = ''; 
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050505] p-4 relative overflow-hidden font-sans selection:bg-emerald-500/30">
        
        {/* Ambient Background */}
        <div className="absolute top-0 left-0 w-full h-[500px] bg-gradient-to-b from-indigo-900/20 to-transparent opacity-50 pointer-events-none"></div>
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-emerald-900/10 blur-[120px] rounded-full pointer-events-none"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-5 pointer-events-none"></div>

        <div className="w-full max-w-md relative z-10">
            {/* Logo / Title Area */}
            <div className="text-center mb-8 animate-in slide-in-from-top-10 duration-700">
                <div className="inline-flex p-4 bg-stone-900 border border-stone-800 rounded-2xl mb-4 shadow-[0_0_30px_rgba(16,185,129,0.2)] relative group">
                    <div className="absolute inset-0 bg-emerald-500/20 blur-xl group-hover:opacity-100 transition-opacity opacity-50 rounded-2xl"></div>
                    <Gamepad2 size={48} className="text-emerald-500 relative z-10" />
                </div>
                <h1 className="text-4xl font-black text-white uppercase tracking-tighter drop-shadow-2xl">
                    Productivity<span className="text-emerald-500">Flow</span>
                </h1>
                <p className="text-stone-500 font-bold tracking-widest text-[10px] mt-2 uppercase flex items-center justify-center gap-2">
                    <Shield size={12} /> Gamified Life Operating System
                </p>
            </div>

            {/* Main Card */}
            <div className="bg-stone-900/60 backdrop-blur-xl border border-stone-800 rounded-3xl p-1 shadow-2xl animate-in zoom-in-95 duration-500">
                <div className="bg-[#0c0a09] rounded-[20px] p-8 border border-white/5 relative overflow-hidden">
                    
                    {/* Top Shine */}
                    <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent"></div>

                    {/* Tabs */}
                    <div className="flex bg-stone-900/50 p-1 rounded-xl mb-8 border border-stone-800">
                        <button 
                            onClick={() => { setIsLoginMode(true); setError(null); }}
                            className={`flex-1 py-2.5 text-xs font-black uppercase tracking-wider rounded-lg transition-all ${isLoginMode ? 'bg-stone-800 text-white shadow-lg border border-stone-700' : 'text-stone-500 hover:text-stone-300'}`}
                        >
                            Connexion
                        </button>
                        <button 
                            onClick={() => { setIsLoginMode(false); setError(null); }}
                            className={`flex-1 py-2.5 text-xs font-black uppercase tracking-wider rounded-lg transition-all ${!isLoginMode ? 'bg-stone-800 text-white shadow-lg border border-stone-700' : 'text-stone-500 hover:text-stone-300'}`}
                        >
                            Nouvelle Partie
                        </button>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleLocalAuth} className="space-y-5">
                       {error && (
                            <div className="p-3 bg-red-900/20 border border-red-900/50 text-red-400 text-xs font-bold rounded-lg flex items-center gap-2 animate-in slide-in-from-top-2">
                                <AlertCircle size={16} />
                                {error}
                            </div>
                        )}

                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider ml-1">Identifiant Joueur</label>
                                {accountExists && isLoginMode && (
                                    <span className="text-[9px] text-emerald-500 font-bold flex items-center gap-1">
                                        <CheckCircle2 size={10} /> Connu
                                    </span>
                                )}
                            </div>
                            <div className="relative group">
                                <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500/20 to-indigo-500/20 rounded-xl blur opacity-0 group-focus-within:opacity-100 transition duration-500"></div>
                                <input 
                                    type="text" 
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="relative w-full p-4 pl-11 bg-stone-950 border border-stone-800 text-stone-200 rounded-xl focus:border-emerald-500/50 outline-none transition-all font-mono text-sm placeholder-stone-700"
                                    placeholder="Pseudo..."
                                />
                                <UserIcon size={18} className={`absolute left-4 top-4 transition-colors z-10 ${accountExists && isLoginMode ? 'text-emerald-500' : 'text-stone-600 group-focus-within:text-emerald-500'}`} />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider ml-1">Clé d'accès</label>
                            <div className="relative group">
                                <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500/20 to-indigo-500/20 rounded-xl blur opacity-0 group-focus-within:opacity-100 transition duration-500"></div>
                                <input 
                                    type="password" 
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="relative w-full p-4 pl-11 bg-stone-950 border border-stone-800 text-stone-200 rounded-xl focus:border-emerald-500/50 outline-none transition-all font-mono text-sm placeholder-stone-700"
                                    placeholder="••••••••"
                                />
                                <Lock size={18} className="absolute left-4 top-4 text-stone-600 group-focus-within:text-emerald-500 transition-colors z-10" />
                            </div>
                        </div>

                        <button 
                            type="submit"
                            className="w-full relative group overflow-hidden bg-white text-black font-black uppercase tracking-widest py-4 rounded-xl transition-all hover:scale-[1.02] active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.1)] mt-4"
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 via-white to-emerald-400 opacity-0 group-hover:opacity-30 transition-opacity duration-300"></div>
                            <div className="flex items-center justify-center gap-2 relative z-10">
                                {isLoginMode ? <LogIn size={20} /> : <Sword size={20} />}
                                <span>{isLoginMode ? 'Entrer dans le système' : "Commencer l'aventure"}</span>
                            </div>
                        </button>
                    </form>

                    <div className="relative flex py-6 items-center">
                        <div className="flex-grow border-t border-stone-800"></div>
                        <span className="flex-shrink-0 mx-4 text-stone-600 text-[10px] font-bold uppercase tracking-widest">Ou connexion rapide</span>
                        <div className="flex-grow border-t border-stone-800"></div>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                         {/* Google Button Container - Styled manually but containing the Google iframe */}
                         <div className="relative group min-h-[44px]">
                              <div id="googleIconLogin" className="w-full [&>div]:w-full [&>div>iframe]:!rounded-xl filter hover:brightness-110 transition-all"></div> 
                              {!window.google && (
                                  <button className="w-full flex items-center justify-center gap-2 bg-stone-900 border border-stone-800 p-3 rounded-xl text-stone-400 hover:bg-stone-800 hover:text-white text-xs font-bold uppercase tracking-wide transition-colors">
                                      <Chrome size={16} /> Google (Offline)
                                  </button>
                              )}
                         </div>
                    </div>
                    
                    {/* MANUAL SYNC BUTTON (Required for cross-device support without backend) */}
                    <div className="mt-6 pt-6 border-t border-stone-800/50">
                        <p className="text-[10px] text-stone-500 mb-3 text-center uppercase font-bold tracking-widest">Synchronisation Manuelle</p>
                        <label className="w-full flex items-center justify-center gap-2 bg-stone-900/50 border border-stone-800 hover:bg-stone-800 hover:text-white text-stone-500 p-3 rounded-xl cursor-pointer transition-all text-xs font-bold uppercase tracking-wide group">
                            <Upload size={14} className="group-hover:text-emerald-400 transition-colors"/>
                            Importer une sauvegarde (.json)
                            <input 
                                type="file" 
                                accept=".json" 
                                className="hidden" 
                                onChange={handleImportData}
                            />
                        </label>
                        <p className="text-[9px] text-stone-600 text-center mt-2">
                            Utilisez ceci pour récupérer vos données depuis un autre appareil.
                        </p>
                    </div>
                    
                    <p className="text-center text-[10px] text-stone-700 mt-6 font-mono">
                        LOCAL_STORAGE_ONLY :: NO_CLOUD_DB<br/>
                        DATA_PERSISTENCE: DEVICE_SPECIFIC
                    </p>
                </div>
            </div>
        </div>
    </div>
  );
};

export default AuthScreen;
