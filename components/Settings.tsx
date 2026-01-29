
import React from 'react';
import { AppSettings } from '../types';
import { Save, AlertCircle, Bell, BellOff, Calendar, Key, Copy, ExternalLink, ShieldAlert } from 'lucide-react';

interface SettingsProps {
    settings: AppSettings;
    onSave: (s: AppSettings) => void;
}

const Settings: React.FC<SettingsProps> = ({ settings, onSave }) => {
    const [localSettings, setLocalSettings] = React.useState<AppSettings>(settings);
    const [permissionStatus, setPermissionStatus] = React.useState<NotificationPermission>(
        typeof Notification !== 'undefined' ? Notification.permission : 'default'
    );

    const handleChange = (field: keyof AppSettings, value: any) => {
        setLocalSettings(prev => ({ ...prev, [field]: value }));
    };

    const handleNotificationToggle = async () => {
        if (!localSettings.notificationsEnabled) {
            // User wants to enable
            if (!('Notification' in window)) {
                alert("Ce navigateur ne supporte pas les notifications de bureau.");
                return;
            }

            const permission = await Notification.requestPermission();
            setPermissionStatus(permission);

            if (permission === 'granted') {
                handleChange('notificationsEnabled', true);
            } else {
                alert("Permission refusée. Veuillez autoriser les notifications dans les paramètres de votre navigateur.");
            }
        } else {
            // User wants to disable
            handleChange('notificationsEnabled', false);
        }
    };

    return (
        <div className="w-full max-w-2xl mx-auto bg-white dark:bg-stone-900 p-8 rounded-2xl shadow-sm border border-stone-100 dark:border-stone-800 transition-colors">
            <h2 className="text-2xl font-bold text-stone-800 dark:text-stone-100 mb-6">Paramètres Globaux</h2>
            
            <div className="space-y-6">
                
                {/* --- Integration Google Calendar --- */}
                <div className="bg-blue-50 dark:bg-blue-900/20 p-5 rounded-xl border border-blue-100 dark:border-blue-800/50">
                    <div className="flex items-start gap-3 mb-4">
                        <Calendar className="text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" size={24} />
                        <div>
                            <p className="font-bold text-blue-900 dark:text-blue-200">Intégration Google Calendar</p>
                            <p className="text-xs text-blue-700 dark:text-blue-300 mt-1 leading-relaxed">
                                Pour que <strong>tout le monde</strong> (ex: <em>c.bocquetpro@gmail.com</em> et autres) puisse se connecter, configurez bien Google Cloud.
                            </p>
                        </div>
                    </div>

                    <div className="mb-4 bg-white dark:bg-stone-950 p-3 rounded-lg border border-blue-100 dark:border-blue-800">
                        <p className="text-[10px] uppercase font-bold text-stone-500 dark:text-stone-400 mb-1">
                            ⚠️ Important: URL à autoriser (Origine Javascript)
                        </p>
                        <p className="text-xs text-stone-600 dark:text-stone-300 mb-2">
                            Copiez cette URL et ajoutez-la dans <strong>Google Cloud Console {'>'} Credentials {'>'} OAuth 2.0 Client IDs {'>'} Authorized JavaScript origins</strong>.
                            Si cette URL n'est pas ajoutée, la connexion Google échouera silencieusement.
                        </p>
                        <div className="flex items-center gap-2">
                             <code className="flex-1 bg-stone-100 dark:bg-stone-900 p-2 rounded text-xs font-mono text-blue-600 dark:text-blue-400 break-all select-all">
                                {window.location.origin}
                             </code>
                             <button 
                                onClick={() => { navigator.clipboard.writeText(window.location.origin); alert("URL Copiée !"); }}
                                className="p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md text-stone-500"
                                title="Copier"
                             >
                                <Copy size={16} />
                             </button>
                        </div>
                    </div>
                    
                    <div className="space-y-3">
                        <div>
                            <label className="block text-xs font-semibold text-blue-800 dark:text-blue-300 mb-1 uppercase">Google Client ID</label>
                            <div className="relative">
                                <input 
                                    type="text" 
                                    value={localSettings.googleClientId || ''}
                                    onChange={(e) => handleChange('googleClientId', e.target.value)}
                                    placeholder="ex: 123456...apps.googleusercontent.com"
                                    className="w-full p-2 pl-9 bg-white dark:bg-stone-800 border border-blue-200 dark:border-blue-800 rounded-lg text-xs font-mono text-stone-600 dark:text-stone-300 focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                                <Key size={14} className="absolute left-3 top-2.5 text-blue-300" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-blue-800 dark:text-blue-300 mb-1 uppercase">Google API Key</label>
                            <div className="relative">
                                <input 
                                    type="text" 
                                    value={localSettings.googleApiKey || ''}
                                    onChange={(e) => handleChange('googleApiKey', e.target.value)}
                                    placeholder="ex: AIzaSy..."
                                    className="w-full p-2 pl-9 bg-white dark:bg-stone-800 border border-blue-200 dark:border-blue-800 rounded-lg text-xs font-mono text-stone-600 dark:text-stone-300 focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                                <Key size={14} className="absolute left-3 top-2.5 text-blue-300" />
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 flex gap-2 items-start text-[10px] text-blue-800/70 dark:text-blue-300/70 bg-blue-100/50 dark:bg-blue-900/10 p-2 rounded">
                        <ShieldAlert size={14} className="shrink-0 mt-0.5" />
                        <p>
                            <strong>Mode Test vs Prod :</strong> Si votre projet Google est en "Testing", vous devez ajouter manuellement les emails (ex: c.bocquetpro@gmail.com) dans l'écran "OAuth Consent Screen" {'>'} "Test Users".
                        </p>
                    </div>
                </div>

                {/* --- Planning Info --- */}
                <div className="bg-stone-50 dark:bg-stone-800 p-4 rounded-xl border border-stone-100 dark:border-stone-700 flex items-start gap-3">
                    <AlertCircle className="text-stone-400 dark:text-stone-500 shrink-0 mt-0.5" size={20} />
                    <div className="text-sm text-stone-600 dark:text-stone-400">
                        <p className="font-bold">Système de Planning</p>
                        <p className="mt-1">
                            Vous définissez vos horaires (créneaux, intervalles) chaque jour via l'écran de configuration.
                            Les paramètres ci-dessous concernent vos objectifs.
                        </p>
                    </div>
                </div>

                <div className="border-t border-b border-stone-100 dark:border-stone-800 py-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-full ${localSettings.notificationsEnabled ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-stone-100 text-stone-400 dark:bg-stone-800 dark:text-stone-500'}`}>
                                {localSettings.notificationsEnabled ? <Bell size={20} /> : <BellOff size={20} />}
                            </div>
                            <div>
                                <p className="font-medium text-stone-800 dark:text-stone-200">Rappels de fin de créneau</p>
                                <p className="text-xs text-stone-500 dark:text-stone-400">Recevez une notification lorsqu'un bloc de temps se termine.</p>
                            </div>
                        </div>
                        <button 
                            onClick={handleNotificationToggle}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${localSettings.notificationsEnabled ? 'bg-emerald-500' : 'bg-stone-200 dark:bg-stone-700'}`}
                        >
                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${localSettings.notificationsEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                    </div>
                    {localSettings.notificationsEnabled && permissionStatus !== 'granted' && (
                         <p className="text-xs text-red-500 mt-2">
                             Attention: Les notifications ne sont pas autorisées par le navigateur. Vérifiez la barre d'adresse.
                         </p>
                    )}
                </div>

                <div>
                     <label className="block text-sm font-medium text-stone-600 dark:text-stone-400 mb-2">Objectif Deep Work (Heures/jour)</label>
                     <input 
                            type="number" min="1" max="12"
                            value={localSettings.dailyDeepWorkGoal}
                            onChange={(e) => handleChange('dailyDeepWorkGoal', parseInt(e.target.value))}
                            className="w-full p-3 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 rounded-xl focus:ring-2 focus:ring-stone-800 dark:focus:ring-stone-500 outline-none"
                        />
                     <p className="text-xs text-stone-400 dark:text-stone-500 mt-2">Recommandé : 4 heures par jour.</p>
                </div>

                <div>
                     <label className="block text-sm font-medium text-stone-600 dark:text-stone-400 mb-2">Objectif Productif Total (Heures/jour)</label>
                     <input 
                            type="number" min="1" max="16"
                            value={localSettings.dailyProductiveGoal}
                            onChange={(e) => handleChange('dailyProductiveGoal', parseInt(e.target.value))}
                            className="w-full p-3 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-100 rounded-xl focus:ring-2 focus:ring-stone-800 dark:focus:ring-stone-500 outline-none"
                        />
                </div>

                <div className="pt-4">
                    <button 
                        onClick={() => onSave(localSettings)}
                        className="flex items-center gap-2 bg-stone-800 dark:bg-stone-700 text-white px-6 py-3 rounded-xl hover:bg-stone-700 dark:hover:bg-stone-600 transition-colors font-medium w-full justify-center md:w-auto"
                    >
                        <Save size={18} />
                        Enregistrer les préférences
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Settings;
