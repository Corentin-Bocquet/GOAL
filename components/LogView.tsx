
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { LogEntry, Category, DayConfig, AppSettings } from '../types';
import { getDayLogs, parseTime, addMinutes, formatDate, guessCategoryFromTitle, formatTime, analyzeAndSuggest, Suggestion } from '../utils';
import { Save, AlertCircle, CheckCircle, Clock, ChevronDown, Zap, Coffee, Calendar, DownloadCloud, Loader2, Info, XCircle, Copy, X, Sparkles, Goal, Quote, RotateCcw, PlusCircle, LayoutList, ArrowRightCircle, Wand2, Target } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { playSFX } from '../utils/sound';

declare global {
    interface Window {
        gapi: any;
        google: any;
    }
}

interface LogViewProps {
  currentDate: string;
  logs: LogEntry[];
  dayConfig?: DayConfig;
  settings: AppSettings;
  onUpdateLog: (log: LogEntry) => void;
  onEditConfig: () => void;
}

const CATEGORY_COLORS: Record<Category, string> = {
  [Category.DEEP_WORK]: 'border-emerald-500/50 text-emerald-400 bg-emerald-900/10',
  [Category.SHALLOW_WORK]: 'border-sky-500/50 text-sky-400 bg-sky-900/10',
  [Category.MEETING]: 'border-indigo-500/50 text-indigo-400 bg-indigo-900/10',
  [Category.LEARNING]: 'border-violet-500/50 text-violet-400 bg-violet-900/10',
  [Category.ADMIN]: 'border-slate-500/50 text-slate-400 bg-slate-900/10',
  [Category.HEALTH]: 'border-lime-500/50 text-lime-400 bg-lime-900/10',
  [Category.SOCIAL]: 'border-amber-500/50 text-amber-400 bg-amber-900/10',
  [Category.RELAXATION]: 'border-teal-500/50 text-teal-400 bg-teal-900/10',
  [Category.DISTRACTION]: 'border-rose-500/50 text-rose-400 bg-rose-900/10',
  [Category.NOTHING]: 'border-red-500/50 text-red-400 bg-red-900/10',
  [Category.SLEEP]: 'border-slate-700/50 text-slate-500 bg-slate-900/10',
};

const LogView: React.FC<LogViewProps> = ({ currentDate, logs, dayConfig, settings, onUpdateLog, onEditConfig }) => {
  const dayLogs = getDayLogs(logs, currentDate, dayConfig);
  const [now, setNow] = useState(new Date());
  
  // Backlog
  const [showBacklog, setShowBacklog] = useState(false);
  const [backlogItems, setBacklogItems] = useState<any[]>([]);
  const currentUser = JSON.parse(localStorage.getItem('pf_current_session') || '{}');

  // AI Generator State
  const [aiPrompt, setAiPrompt] = useState("");
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [showAiInput, setShowAiInput] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000); 
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
      const loadBacklog = () => {
          if (currentUser?.id) {
            const stored = localStorage.getItem(`backlog_${currentUser.id}`);
            if (stored) setBacklogItems(JSON.parse(stored));
          }
      };
      loadBacklog();
      window.addEventListener('backlogUpdated', loadBacklog);
      return () => window.removeEventListener('backlogUpdated', loadBacklog);
  }, [currentUser?.id]);

  const hasPlannedActivities = useMemo(() => {
      return dayLogs.some(l => l.plannedActivity && l.plannedActivity.trim().length > 0) || dayLogs.some(l => l.isFilled);
  }, [dayLogs]);

  const isToday = currentDate === formatDate(new Date());

  const handleScheduleBacklogItem = (item: any) => {
      const currentMin = new Date().getHours() * 60 + new Date().getMinutes();
      
      let targetSlot: LogEntry | undefined;

      if (isToday) {
          targetSlot = dayLogs.find(l => {
              const s = parseTime(l.startTime);
              const e = parseTime(l.endTime);
              return currentMin >= s && currentMin < e;
          });

          if (!targetSlot) {
              targetSlot = dayLogs.find(l => parseTime(l.startTime) > currentMin);
          }
      }

      if (!targetSlot) {
          targetSlot = dayLogs.find(l => !l.isFilled && !l.plannedActivity);
      }

      if (targetSlot) {
          if (targetSlot.plannedActivity || targetSlot.isFilled) {
             if (!window.confirm(`Le créneau de ${targetSlot.startTime} est déjà occupé. Remplacer par "${item.title}" ?`)) {
                 return;
             }
          }

          onUpdateLog({ ...targetSlot, plannedActivity: item.title });
          const newBacklog = backlogItems.filter(i => i.id !== item.id);
          setBacklogItems(newBacklog);
          localStorage.setItem(`backlog_${currentUser.id}`, JSON.stringify(newBacklog));
          playSFX('click');
      } else {
          alert("Aucun module disponible pour l'assignation.");
      }
  };

  const handleAiPlan = async () => {
      if (!aiPrompt.trim()) return;
      
      setIsAiGenerating(true);
      playSFX('magic'); // Sound Start

      try {
          // Check for API Key if using paid features, but for text gen it uses env
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          
          // Filter only available/relevant slots to save tokens and context
          const availableSlots = dayLogs.map(l => ({
              startTime: l.startTime,
              endTime: l.endTime,
              isFilled: l.isFilled,
              currentPlan: l.plannedActivity || "Vide"
          }));

          const systemPrompt = `
            Tu es un assistant de planification expert. 
            L'utilisateur veut organiser sa journée : "${aiPrompt}".
            Date: ${currentDate}.
            
            Voici les créneaux disponibles : ${JSON.stringify(availableSlots)}.

            TACHE : 
            Assigne les activités demandées aux créneaux horaires les plus logiques.
            Si l'utilisateur donne une tâche sans heure précise, place-la intelligemment dans un créneau vide ("Vide").
            Ne modifie pas les créneaux déjà remplis ("isFilled": true) sauf si l'utilisateur le demande explicitement.

            FORMAT JSON ATTENDU :
            [
                {
                    "startTime": "HH:mm", 
                    "plannedActivity": "Titre court de l'action",
                    "category": "Une des catégories suivantes: ${Object.values(Category).join(', ')}",
                    "motivation": "Une phrase courte et motivante pour l'exécution (impératif)"
                }
            ]
            Renvoie uniquement le JSON.
          `;

          const response = await ai.models.generateContent({
              model: 'gemini-3-flash-preview',
              contents: systemPrompt,
              config: { responseMimeType: "application/json" }
          });

          const planUpdates = JSON.parse(response.text);

          if (Array.isArray(planUpdates)) {
              let updateCount = 0;
              planUpdates.forEach((update: any) => {
                  const logToUpdate = dayLogs.find(l => l.startTime === update.startTime);
                  if (logToUpdate) {
                      onUpdateLog({
                          ...logToUpdate,
                          plannedActivity: update.plannedActivity,
                          category: update.category as Category || Category.SHALLOW_WORK,
                          motivation: update.motivation
                      });
                      updateCount++;
                  }
              });
              
              playSFX('success'); // Sound End
              if (updateCount > 0) {
                  setAiPrompt("");
                  setShowAiInput(false);
              }
          }

      } catch (e) {
          console.error("AI Planning Error", e);
          playSFX('error');
          alert("Erreur de planification. Réessayez.");
      } finally {
          setIsAiGenerating(false);
      }
  };

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const activeLog = dayLogs.find(l => {
      const start = parseTime(l.startTime);
      const end = parseTime(l.endTime);
      return currentMinutes >= start && currentMinutes < end;
  });

  if (!dayConfig) return null;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
      
      <header className="flex flex-col xl:flex-row justify-between items-center bg-stone-900/50 border border-stone-800 p-6 rounded-2xl backdrop-blur-md">
        <div>
          <h2 className="text-2xl font-black text-stone-100 uppercase tracking-widest flex items-center gap-3">
             <LayoutList className="text-emerald-500" />
             Mission Log
          </h2>
          <p className="text-stone-500 font-mono text-xs mt-1">STATUS: ONLINE // DATE: {currentDate}</p>
        </div>
        
        <div className="flex items-center gap-3 mt-4 xl:mt-0">
            <button 
                onClick={() => { playSFX('click'); setShowAiInput(!showAiInput); }}
                className={`flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-lg border transition-all ${showAiInput ? 'bg-indigo-600 border-indigo-400 text-white shadow-[0_0_15px_rgba(99,102,241,0.5)]' : 'bg-stone-900 border-stone-700 text-indigo-400 hover:border-indigo-500'}`}
            >
                <Wand2 size={14} />
                ASSISTANT IA
            </button>
            <button 
                onClick={() => { playSFX('click'); setShowBacklog(!showBacklog); }}
                className={`flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-lg border transition-all ${showBacklog ? 'bg-purple-900/50 border-purple-500 text-purple-300' : 'bg-stone-900 border-stone-700 text-stone-400 hover:border-stone-500'}`}
            >
                RESERVE ({backlogItems.length})
            </button>
            <div className="flex items-center gap-2 text-xs font-mono text-stone-500 bg-stone-950 px-4 py-2 rounded-lg border border-stone-800">
                <Clock size={14} />
                <span>{dayLogs.length} MODULES</span>
            </div>
        </div>
      </header>

      {/* --- PROACTIVE MISSION CONTROL (EMPTY STATE) --- */}
      {isToday && !hasPlannedActivities && !showAiInput && !isAiGenerating && (
        <div className="mb-6 relative group overflow-hidden rounded-3xl border border-indigo-500/50 shadow-[0_0_30px_rgba(99,102,241,0.15)] animate-in slide-in-from-top-4 duration-700">
            <div className="absolute inset-0 bg-gradient-to-r from-stone-950 via-indigo-950/40 to-stone-950"></div>
            
            {/* Animated Background Elements */}
            <div className="absolute -right-10 -top-10 w-40 h-40 bg-indigo-500/20 blur-[50px] rounded-full animate-pulse"></div>
            <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-purple-500/20 blur-[50px] rounded-full animate-pulse delay-700"></div>

            <div className="relative z-10 p-8 flex flex-col items-center text-center">
                <div className="bg-indigo-500/20 p-4 rounded-full mb-4 border border-indigo-500/50 shadow-[0_0_15px_rgba(99,102,241,0.3)] animate-bounce">
                    <Target size={32} className="text-indigo-400" />
                </div>
                
                <h3 className="text-2xl font-black text-white uppercase tracking-widest mb-2 drop-shadow-md">
                    Protocole Quotidien Non Défini
                </h3>
                <p className="text-stone-400 max-w-md mb-6 leading-relaxed">
                    Aucun objectif détecté pour aujourd'hui. <br/>
                    <span className="text-indigo-300 font-bold">Définissez votre mission principale</span> pour générer votre planning de combat.
                </p>

                <div className="w-full max-w-lg relative group/input">
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl blur opacity-20 group-hover/input:opacity-40 transition duration-500"></div>
                    <input 
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAiPlan()}
                        placeholder="Ex: Coder le module login, Sport 1h, Lire..."
                        className="relative w-full bg-stone-900/90 border border-indigo-500/30 text-white placeholder-stone-600 px-6 py-4 rounded-2xl outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all shadow-xl"
                        autoFocus
                    />
                    <button 
                        onClick={handleAiPlan}
                        className="absolute right-2 top-2 bottom-2 bg-indigo-600 hover:bg-indigo-500 text-white px-6 rounded-xl font-bold uppercase tracking-wider transition-all hover:scale-105 active:scale-95 flex items-center gap-2 z-20"
                    >
                        <Wand2 size={18}/>
                        <span className="hidden sm:inline">Générer</span>
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* AI GENERATOR INPUT (Manual Toggle) */}
      {showAiInput && (
          <div className="animate-in slide-in-from-top-4 duration-300 relative group mb-6">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/20 via-purple-600/20 to-pink-600/20 rounded-2xl blur-lg transition-opacity opacity-75"></div>
              <div className="relative bg-stone-950 border border-stone-700 p-4 rounded-2xl flex gap-3 shadow-2xl items-center">
                  <div className="p-3 bg-indigo-900/30 rounded-xl border border-indigo-500/30 text-indigo-400">
                      <Sparkles size={24} className={isAiGenerating ? "animate-spin" : ""} />
                  </div>
                  <div className="flex-1">
                      <input 
                          value={aiPrompt}
                          onChange={(e) => setAiPrompt(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleAiPlan()}
                          placeholder="Ex: Session de code intense de 9h à 12h, puis pause déj et sport..."
                          className="w-full bg-transparent text-white placeholder-stone-600 outline-none font-medium"
                          autoFocus
                      />
                      <p className="text-[10px] text-stone-500 mt-1">L'IA va remplir votre planning et l'exécution automatiquement.</p>
                  </div>
                  <button 
                      onClick={handleAiPlan}
                      disabled={isAiGenerating}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-xl font-bold uppercase tracking-wider text-xs transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                      {isAiGenerating ? "Génération..." : "Planifier"}
                  </button>
              </div>
          </div>
      )}

      <div className="flex gap-6 relative">
          <div className="flex-1 space-y-6">
              {/* CURRENT MISSION */}
              {isToday && activeLog && (
                  <div className="border border-emerald-500/30 bg-emerald-900/10 rounded-2xl overflow-hidden relative shadow-[0_0_20px_rgba(16,185,129,0.1)]">
                        <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500 shadow-[0_0_10px_#10b981]"></div>
                        <div className="px-6 py-3 border-b border-emerald-500/20 flex items-center justify-between bg-emerald-900/20">
                            <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                                <Zap size={14} className="animate-pulse" /> Module Actif
                            </h3>
                            <div className="text-xs font-mono text-emerald-500 font-bold">
                                T-{activeLog.endTime}
                            </div>
                        </div>
                        <div className="p-2">
                            <LogRow log={activeLog} onSave={onUpdateLog} hideBorder={true} suggestion={analyzeAndSuggest(logs, activeLog.startTime, currentDate)} />
                            <MotivationWidget log={activeLog} onUpdate={onUpdateLog} />
                        </div>
                  </div>
              )}

              {/* LOG LIST */}
              <div className="space-y-2">
                  <div className="hidden md:grid grid-cols-12 gap-4 px-4 py-2 text-[10px] font-bold text-stone-600 uppercase tracking-widest border-b border-stone-800">
                      <div className="col-span-2">Temps</div>
                      <div className="col-span-3 text-emerald-600">Planification</div>
                      <div className="col-span-2">Type</div>
                      <div className="col-span-3">Réalisation</div>
                      <div className="col-span-2 text-center">Stats</div>
                  </div>
                  {dayLogs.map((log) => (
                      <LogRow key={`${log.date}-${log.startTime}`} log={log} onSave={onUpdateLog} suggestion={analyzeAndSuggest(logs, log.startTime, currentDate)} />
                  ))}
              </div>
          </div>

          {/* BACKLOG SIDEBAR */}
          {showBacklog && (
              <div className="w-80 shrink-0 animate-in slide-in-from-right-10 duration-300">
                  <div className="bg-stone-900/80 border border-purple-500/30 rounded-2xl overflow-hidden sticky top-6 backdrop-blur-md">
                      <div className="p-4 bg-purple-900/20 border-b border-purple-500/30">
                          <h3 className="font-bold text-purple-300 text-sm tracking-widest">EN ATTENTE</h3>
                      </div>
                      <div className="p-2 space-y-2 max-h-[70vh] overflow-y-auto">
                          {backlogItems.map(item => (
                              <div key={item.id} className="p-3 bg-stone-950 border border-stone-800 rounded-lg hover:border-purple-500/50 transition-colors group">
                                  <p className="font-mono text-xs text-stone-300 mb-2 truncate">{item.title}</p>
                                  <div className="flex justify-between items-center">
                                      <span className="text-[9px] text-purple-400">+{item.xp} XP</span>
                                      <button onClick={() => handleScheduleBacklogItem(item)} className="text-[10px] bg-stone-800 hover:bg-purple-900 text-stone-400 hover:text-white px-2 py-1 rounded transition-colors">Assigner</button>
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>
              </div>
          )}
      </div>
    </div>
  );
};

const MotivationWidget: React.FC<{ log: LogEntry, onUpdate: (l: LogEntry) => void }> = ({ log, onUpdate }) => {
    return log.motivation ? (
        <div className="mt-2 bg-amber-900/20 border border-amber-700/30 rounded-xl p-3 flex gap-3 items-start animate-in fade-in slide-in-from-top-2">
            <Quote size={16} className="text-amber-500 shrink-0 mt-0.5"/>
            <p className="text-sm text-amber-200 italic">"{log.motivation}"</p>
        </div>
    ) : null;
};

const LogRow: React.FC<{ log: LogEntry; onSave: (l: LogEntry) => void; hideBorder?: boolean; suggestion?: Suggestion | null }> = ({ log, onSave, hideBorder, suggestion }) => {
  const [localLog, setLocalLog] = useState(log);
  const [isDirty, setIsDirty] = useState(false);
  
  useEffect(() => { setLocalLog(log); setIsDirty(false); }, [log]);

  const now = new Date();
  const [endH, endM] = log.endTime.split(':').map(Number);
  const isCurrentDay = log.date === formatDate(now);
  const isPast = isCurrentDay && (now.getHours() * 60 + now.getMinutes() >= endH * 60 + endM) && !log.isFilled;

  const handleChange = (f: keyof LogEntry, v: any) => { setLocalLog(prev => ({ ...prev, [f]: v })); setIsDirty(true); };
  
  const handleSave = () => { 
      const wasFilled = log.isFilled;
      const willBeFilled = !!localLog.description || localLog.isFilled;
      
      onSave({ ...localLog, isFilled: willBeFilled }); 
      setIsDirty(false); 

      // Sound Effect if just completed
      if (!wasFilled && willBeFilled) {
          playSFX('success');
      }
  };

  const bgClass = hideBorder ? 'bg-transparent' : isPast ? 'bg-red-950/20 border-l-2 border-l-red-600' : log.isFilled ? 'bg-stone-900/40 border-l-2 border-l-emerald-600' : 'bg-stone-900/20 border-l-2 border-l-stone-700 hover:bg-stone-800/40';

  return (
    <div className={`grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 p-3 items-center rounded-lg border border-transparent hover:border-stone-800 transition-all ${bgClass}`}>
      <div className="col-span-2 font-mono text-xs text-stone-500">
        <span className="text-stone-300 font-bold">{localLog.startTime}</span> - {localLog.endTime}
      </div>

      <div className="col-span-3">
         <input
            type="text"
            value={localLog.plannedActivity || ''}
            onChange={(e) => handleChange('plannedActivity', e.target.value)}
            placeholder="Intention..."
            className="w-full bg-transparent border-b border-stone-800 focus:border-emerald-500 text-xs text-emerald-200 placeholder-stone-700 outline-none pb-1 font-mono"
            onBlur={() => isDirty && handleSave()}
         />
      </div>

      <div className="col-span-2">
          <select
            value={localLog.category}
            onChange={(e) => handleChange('category', e.target.value)}
            className={`w-full bg-stone-950 border border-stone-800 rounded px-2 py-1 text-[10px] uppercase font-bold outline-none ${CATEGORY_COLORS[localLog.category]}`}
          >
            {Object.values(Category).map((cat) => <option key={cat} value={cat} className="bg-stone-900 text-stone-300">{cat}</option>)}
          </select>
      </div>

      <div className="col-span-3">
         <input
            type="text"
            value={localLog.description}
            onChange={(e) => handleChange('description', e.target.value)}
            placeholder={suggestion ? `Suggéré: ${suggestion.description}` : "..."}
            className="w-full bg-transparent border-b border-stone-800 focus:border-stone-500 text-xs text-stone-200 placeholder-stone-700 outline-none pb-1"
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
         />
      </div>

      <div className="col-span-2 flex justify-end gap-2">
          <ScoreInput val={localLog.focusScore} set={(v) => handleChange('focusScore', v)} color="emerald" />
          <ScoreInput val={localLog.satisfactionScore} set={(v) => handleChange('satisfactionScore', v)} color="blue" />
          {isDirty && <button onClick={handleSave} className="text-stone-400 hover:text-white"><Save size={14}/></button>}
      </div>
    </div>
  );
};

const ScoreInput: React.FC<{ val: number, set: (v: number) => void, color: string }> = ({ val, set, color }) => (
    <div className="flex gap-px">
        {[1,2,3,4,5].map(v => (
            <div key={v} onClick={() => { playSFX('click'); set(v); }} className={`w-1 h-3 cursor-pointer ${v <= val ? `bg-${color}-500` : 'bg-stone-800'}`} />
        ))}
    </div>
);

export default LogView;
