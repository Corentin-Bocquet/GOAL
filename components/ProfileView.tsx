
import React, { useState, useEffect, useRef } from 'react';
import { User, GamificationProfile } from '../types';
import { 
    User as UserIcon, Save, Upload, Download, LogOut, Trash2, 
    Shield, Coins, Sparkles, Trophy, Edit2, Check, AlertTriangle, Lock, Unlock, X
} from 'lucide-react';
import { playSFX } from '../utils/sound';

interface ProfileViewProps {
    user: User;
    onUpdateUser: (updatedUser: User) => void;
    onLogout: () => void;
}

const ProfileView: React.FC<ProfileViewProps> = ({ user, onUpdateUser, onLogout }) => {
    // Local state for User fields
    const [editUser, setEditUser] = useState<User>(user);
    
    // Local state for Gamification Profile (loaded from localStorage)
    const [stats, setStats] = useState<GamificationProfile | null>(null);
    const [avatarUrl, setAvatarUrl] = useState<string>('');
    
    // Admin Mode state
    const [isAdminMode, setIsAdminMode] = useState(false);
    const [showAdminModal, setShowAdminModal] = useState(false);
    const [adminPasswordInput, setAdminPasswordInput] = useState("");

    useEffect(() => {
        const savedProfile = localStorage.getItem(`gamification_profile_${user.id}`);
        if (savedProfile) {
            const parsed = JSON.parse(savedProfile);
            setStats(parsed);
            if (parsed.avatar) setAvatarUrl(parsed.avatar);
        }
    }, [user.id]);

    const handleSave = () => {
        playSFX('click');
        console.log("Saving user profile...");
        
        try {
            // 1. Update User Object (App State + Registry)
            onUpdateUser(editUser);

            // 2. Update Gamification Profile (Local Storage)
            if (stats) {
                const updatedStats = { ...stats, avatar: avatarUrl };
                setStats(updatedStats);
                localStorage.setItem(`gamification_profile_${user.id}`, JSON.stringify(updatedStats));
            }

            // 3. Disable Admin Mode if active (Lock it back)
            if (isAdminMode) {
                setIsAdminMode(false);
            }

            // Notify
            playSFX('success');
            // Using a small timeout to ensure sound plays before alert (browsers sometimes block audio if alert opens immediately)
            setTimeout(() => alert("Profil mis à jour avec succès !"), 100);
        } catch (error) {
            console.error(error);
            alert("Erreur lors de la sauvegarde.");
        }
    };

    const handleStatChange = (field: keyof GamificationProfile, value: any) => {
        if (!stats) return;
        setStats({ ...stats, [field]: value });
    };

    const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const result = reader.result as string;
                setAvatarUrl(result);
                setEditUser({ ...editUser, avatar: result });
                playSFX('click');
            };
            reader.readAsDataURL(file);
        }
    };

    const handleExportData = () => {
        playSFX('click');
        const data: Record<string, any> = {};
        
        // Explicitly include registry for account portability
        const registry = localStorage.getItem('pf_users_registry');
        if (registry) data['pf_users_registry'] = registry;

        // Collect all local storage keys related to this user
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.includes(user.id) || key === 'pf_current_session')) {
                data[key] = localStorage.getItem(key);
            }
        }
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pf_backup_${user.username}_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!window.confirm("Attention : L'importation écrasera les données actuelles. Continuer ?")) {
            e.target.value = ''; // Reset input to allow re-selection
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const resultStr = event.target?.result as string;
                console.log("Importing data length:", resultStr.length);
                
                const data = JSON.parse(resultStr);
                let count = 0;
                
                Object.keys(data).forEach(key => {
                    localStorage.setItem(key, data[key]);
                    count++;
                });
                
                playSFX('success');
                alert(`Importation réussie (${count} éléments). L'application va redémarrer.`);
                window.location.reload();
            } catch (err) {
                console.error(err);
                playSFX('error');
                alert("Erreur lors de l'importation. Fichier invalide ou corrompu.");
            }
        };
        reader.readAsText(file);
        e.target.value = ''; // Reset input
    };

    const handleDeleteAccount = () => {
        playSFX('error');
        const confirm1 = window.prompt("Êtes-vous sûr ? Tapez 'DELETE' pour confirmer la suppression définitive.");
        if (confirm1 === 'DELETE') {
            // Clear user specific keys
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.includes(user.id)) keysToRemove.push(key);
            }
            keysToRemove.forEach(k => localStorage.removeItem(k));
            
            // Remove from registry
            const registry = JSON.parse(localStorage.getItem('pf_users_registry') || '[]');
            const newRegistry = registry.filter((u: User) => u.id !== user.id);
            localStorage.setItem('pf_users_registry', JSON.stringify(newRegistry));
            
            onLogout();
        }
    };

    const handleLockClick = () => {
        if (isAdminMode) {
            // Simply lock it
            setIsAdminMode(false);
            playSFX('click');
        } else {
            // Open the custom modal
            setAdminPasswordInput("");
            setShowAdminModal(true);
            playSFX('click');
        }
    };

    const handleAdminLogin = () => {
        // Sanitize input to allow "C-O-C-O" or "coco" or "C O C O"
        const cleanPwd = adminPasswordInput.replace(/[^a-zA-Z]/g, '').toLowerCase();
        
        if (cleanPwd === 'coco') {
            setIsAdminMode(true);
            setShowAdminModal(false);
            playSFX('success');
        } else {
            playSFX('error');
            alert("Accès refusé. Mot de passe incorrect.");
            setAdminPasswordInput("");
        }
    };

    return (
        <div className="w-full max-w-4xl mx-auto space-y-8 animate-in fade-in pb-20">
            
            {/* --- ADMIN LOGIN MODAL --- */}
            {showAdminModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-stone-900 border border-stone-700 p-6 rounded-2xl shadow-2xl w-full max-w-sm relative mx-4">
                        <button 
                            onClick={() => setShowAdminModal(false)}
                            className="absolute top-2 right-2 text-stone-500 hover:text-white p-2"
                        >
                            <X size={20}/>
                        </button>
                        
                        <div className="text-center mb-6">
                            <div className="inline-flex p-3 bg-stone-800 rounded-full mb-3 text-amber-500 border border-amber-500/20 shadow-lg shadow-amber-900/20">
                                <Shield size={24}/>
                            </div>
                            <h3 className="text-lg font-bold text-white uppercase tracking-wider">Accès Admin</h3>
                            <p className="text-xs text-stone-400 mt-1">Saisissez le code secret pour modifier les stats.</p>
                        </div>

                        <input 
                            type="password"
                            value={adminPasswordInput}
                            onChange={(e) => setAdminPasswordInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAdminLogin()}
                            className="w-full bg-stone-950 border border-stone-800 text-white text-center text-lg tracking-[0.5em] p-3 rounded-xl outline-none focus:border-amber-500 transition-colors mb-4 placeholder-stone-700"
                            placeholder="••••"
                            autoFocus
                        />

                        <button 
                            onClick={handleAdminLogin}
                            className="w-full bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-black font-black uppercase py-3 rounded-xl transition-all shadow-lg shadow-amber-500/20"
                        >
                            DÉVERROUILLER
                        </button>
                    </div>
                </div>
            )}

            {/* --- HEADER --- */}
            <div className="bg-stone-900 border border-stone-800 rounded-3xl p-8 flex flex-col md:flex-row items-center gap-8 shadow-xl relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-transparent pointer-events-none"></div>
                
                {/* Avatar Section (UPDATED STYLE) */}
                <div className="relative group">
                    <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-[#8B4513] shadow-[0_0_15px_rgba(139,69,19,0.5)] bg-stone-950 flex items-center justify-center text-6xl relative">
                        {avatarUrl ? (
                             avatarUrl.startsWith('data:') || avatarUrl.startsWith('http') ? 
                             <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" /> : 
                             <span>{avatarUrl}</span>
                        ) : (
                            <UserIcon size={64} className="text-stone-600" />
                        )}
                        
                        {/* Overlay Edit */}
                        <label className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer rounded-full">
                            <Upload className="text-white" size={24} />
                            <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                        </label>
                    </div>
                </div>

                {/* Identity Info */}
                <div className="flex-1 text-center md:text-left space-y-4 w-full">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Nom d'utilisateur</label>
                            <input 
                                value={editUser.username}
                                onChange={e => setEditUser({...editUser, username: e.target.value})}
                                className="w-full bg-stone-950 border border-stone-800 p-3 rounded-xl text-white font-bold tracking-wide focus:border-indigo-500 outline-none"
                            />
                        </div>
                        <div>
                             <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Email</label>
                             <input 
                                value={editUser.email || ''}
                                onChange={e => setEditUser({...editUser, email: e.target.value})}
                                placeholder="votre@email.com"
                                className="w-full bg-stone-950 border border-stone-800 p-3 rounded-xl text-stone-300 focus:border-indigo-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Prénom</label>
                            <input 
                                value={editUser.firstName || ''}
                                onChange={e => setEditUser({...editUser, firstName: e.target.value})}
                                placeholder="Prénom"
                                className="w-full bg-stone-950 border border-stone-800 p-3 rounded-xl text-stone-300 focus:border-indigo-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Nom</label>
                            <input 
                                value={editUser.lastName || ''}
                                onChange={e => setEditUser({...editUser, lastName: e.target.value})}
                                placeholder="Nom"
                                className="w-full bg-stone-950 border border-stone-800 p-3 rounded-xl text-stone-300 focus:border-indigo-500 outline-none"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* --- STATS MANAGEMENT (ADMIN PANEL STYLE) --- */}
            {stats && (
                <div className={`bg-stone-900 border transition-colors duration-300 rounded-3xl p-8 shadow-xl relative overflow-hidden ${isAdminMode ? 'border-amber-500/50 shadow-amber-900/20' : 'border-stone-800'}`}>
                    
                    {/* Admin Toggle (Z-Index increased significantly for clickability) */}
                    <div className="absolute top-6 right-6 z-50">
                        <button 
                            onClick={handleLockClick}
                            className={`p-3 rounded-full transition-all shadow-lg transform hover:scale-110 active:scale-95 ${isAdminMode ? 'bg-amber-500 text-black hover:bg-amber-400' : 'bg-stone-800 text-stone-500 hover:text-white hover:bg-stone-700'}`}
                            title={isAdminMode ? "Mode Admin Actif (Verrouiller)" : "Déverrouiller les stats (Mot de passe requis)"}
                        >
                            {isAdminMode ? <Unlock size={20} /> : <Lock size={20} />}
                        </button>
                    </div>

                    <div className="flex items-center gap-3 mb-6">
                        <Shield className={isAdminMode ? "text-amber-500 animate-pulse" : "text-purple-500"} />
                        <h3 className="text-xl font-bold text-white uppercase tracking-widest">
                            Statistiques & Progression
                            {isAdminMode && <span className="ml-2 text-xs bg-amber-500 text-black px-2 py-0.5 rounded font-black">EDIT MODE</span>}
                        </h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className={`bg-stone-950 p-4 rounded-2xl border transition-colors ${isAdminMode ? 'border-stone-700' : 'border-stone-800 opacity-80'}`}>
                            <label className="flex items-center gap-2 text-xs font-bold text-stone-500 uppercase mb-2">
                                <Trophy size={14} className="text-blue-500" /> XP (Niveau)
                            </label>
                            <input 
                                type="number" 
                                value={stats.battlePassXp}
                                onChange={e => handleStatChange('battlePassXp', parseInt(e.target.value))}
                                disabled={!isAdminMode}
                                className={`w-full bg-transparent text-2xl font-black outline-none transition-colors ${isAdminMode ? 'text-white' : 'text-stone-500 cursor-not-allowed'}`}
                            />
                        </div>
                        <div className={`bg-stone-950 p-4 rounded-2xl border transition-colors ${isAdminMode ? 'border-stone-700' : 'border-stone-800 opacity-80'}`}>
                            <label className="flex items-center gap-2 text-xs font-bold text-stone-500 uppercase mb-2">
                                <Coins size={14} className="text-yellow-500" /> Or
                            </label>
                            <input 
                                type="number" 
                                value={stats.coins}
                                onChange={e => handleStatChange('coins', parseInt(e.target.value))}
                                disabled={!isAdminMode}
                                className={`w-full bg-transparent text-2xl font-black outline-none transition-colors ${isAdminMode ? 'text-yellow-400' : 'text-stone-500 cursor-not-allowed'}`}
                            />
                        </div>
                        <div className={`bg-stone-950 p-4 rounded-2xl border transition-colors ${isAdminMode ? 'border-stone-700' : 'border-stone-800 opacity-80'}`}>
                            <label className="flex items-center gap-2 text-xs font-bold text-stone-500 uppercase mb-2">
                                <Sparkles size={14} className="text-pink-500" /> Gemmes
                            </label>
                            <input 
                                type="number" 
                                value={stats.gems}
                                onChange={e => handleStatChange('gems', parseInt(e.target.value))}
                                disabled={!isAdminMode}
                                className={`w-full bg-transparent text-2xl font-black outline-none transition-colors ${isAdminMode ? 'text-pink-400' : 'text-stone-500 cursor-not-allowed'}`}
                            />
                        </div>
                    </div>
                    {isAdminMode && (
                        <p className="text-center text-xs text-amber-500 mt-4 animate-pulse">
                            ⚠ Attention : Modification manuelle des valeurs activée.
                        </p>
                    )}
                </div>
            )}

            {/* --- ACTIONS --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Data Management (SECURED) */}
                <div className={`bg-stone-900 border rounded-3xl p-6 relative overflow-hidden transition-colors ${isAdminMode ? 'border-amber-500/50' : 'border-stone-800'}`}>
                    
                    {/* Security Overlay */}
                    {!isAdminMode && (
                        <div className="absolute inset-0 bg-stone-950/80 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center text-center p-4">
                            <Lock size={32} className="text-stone-600 mb-2" />
                            <p className="text-stone-500 text-xs font-bold uppercase mb-4">Zone Protégée</p>
                            <button 
                                onClick={handleLockClick}
                                className="bg-stone-800 hover:bg-stone-700 text-stone-300 px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 border border-stone-700 hover:border-amber-500 hover:text-amber-500"
                            >
                                <Unlock size={14} /> Déverrouiller
                            </button>
                        </div>
                    )}

                    <h3 className="font-bold text-stone-300 mb-4 flex items-center gap-2">
                        Gestion des Données
                        {isAdminMode && <span className="text-[9px] bg-amber-900/50 text-amber-500 px-2 py-0.5 rounded border border-amber-500/30">UNLOCKED</span>}
                    </h3>
                    <div className="space-y-3">
                        <button 
                            onClick={handleExportData}
                            disabled={!isAdminMode}
                            className="w-full flex items-center justify-center gap-2 bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-300 py-3 rounded-xl transition-colors font-bold disabled:opacity-50"
                        >
                            <Download size={18} /> Exporter mes données (JSON)
                        </button>
                        <div className="relative">
                            <input 
                                id="import-file" 
                                type="file" 
                                accept=".json" 
                                onChange={handleImportData} 
                                className="hidden"
                                disabled={!isAdminMode}
                            />
                            <label 
                                htmlFor="import-file"
                                className={`w-full flex items-center justify-center gap-2 bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-300 py-3 rounded-xl transition-colors font-bold ${isAdminMode ? 'cursor-pointer hover:border-emerald-500 hover:text-emerald-400' : 'cursor-not-allowed opacity-50'}`}
                            >
                                <Upload size={18} /> Importer des données
                            </label>
                        </div>
                    </div>
                </div>

                {/* Account Actions */}
                <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6">
                     <h3 className="font-bold text-stone-300 mb-4">Zone de Danger</h3>
                     <div className="space-y-3">
                        <button 
                            onClick={handleDeleteAccount}
                            className="w-full flex items-center justify-center gap-2 bg-red-900/20 hover:bg-red-900/40 border border-red-900/50 text-red-500 py-3 rounded-xl transition-colors font-bold"
                        >
                            <Trash2 size={18} /> Supprimer le compte
                        </button>
                        <button 
                            onClick={onLogout}
                            className="w-full flex items-center justify-center gap-2 bg-stone-800 hover:bg-stone-700 text-white py-3 rounded-xl transition-colors font-bold"
                        >
                            <LogOut size={18} /> Déconnexion
                        </button>
                     </div>
                </div>
            </div>

            {/* SAVE BAR */}
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100]">
                <button 
                    onClick={handleSave}
                    className="flex items-center gap-3 bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-4 rounded-full font-black text-lg shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-transform hover:scale-105 active:scale-95"
                >
                    <Save size={24} /> SAUVEGARDER
                </button>
            </div>
        </div>
    );
};

export default ProfileView;
