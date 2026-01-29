
import React, { useEffect, useState, useRef } from 'react';
import { AppSettings } from '../types';
import { Calendar, Loader2, RefreshCw, AlertCircle, Clock, ChevronRight, Filter, Upload, FileUp } from 'lucide-react';
import { parseICS } from '../utils';

interface PlanningViewProps {
  settings: AppSettings;
}

interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  htmlLink: string;
  colorId?: string;
}

const PlanningView: React.FC<PlanningViewProps> = ({ settings }) => {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [tokenClient, setTokenClient] = useState<any>(null);
  const [dateRange, setDateRange] = useState({ 
    start: new Date().toISOString().split('T')[0], 
    end: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0] 
  });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load imported events from local storage on mount
  useEffect(() => {
      const storedEvents = localStorage.getItem('imported_calendar_events');
      if (storedEvents) {
          setEvents(JSON.parse(storedEvents));
      }
  }, []);

  // Réutilisation de la logique d'auth Google (pour être autonome si LogView n'est pas monté)
  useEffect(() => {
    if (!settings.googleClientId || !settings.googleApiKey) return;

    const initClients = () => {
      if (!window.google || !window.google.accounts || !window.gapi) return;

      try {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: settings.googleClientId,
          scope: 'https://www.googleapis.com/auth/calendar.events.readonly',
          callback: (response: any) => {
            if (response.error) {
              console.error("Auth Error:", response);
              alert("Erreur de connexion Google.");
              return;
            }
            if (response.access_token) {
              setIsConnected(true);
              fetchEvents(response.access_token);
            }
          },
        });
        setTokenClient(client);

        window.gapi.load('client', async () => {
            await window.gapi.client.init({
                apiKey: settings.googleApiKey,
                discoveryDocs: ["https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest"],
            });
        });
      } catch (e) {
        console.error("Init Error", e);
      }
    };

    // Vérification si scripts chargés, sinon retry simple
    if (window.google && window.gapi) {
        initClients();
    } else {
        const timer = setInterval(() => {
            if (window.google && window.gapi) {
                clearInterval(timer);
                initClients();
            }
        }, 500);
        return () => clearInterval(timer);
    }
  }, [settings.googleClientId, settings.googleApiKey]);

  const handleConnect = () => {
    if (tokenClient) {
      tokenClient.requestAccessToken({ prompt: 'consent select_account' });
    } else {
      alert("Service Google en cours de chargement, réessayez dans quelques secondes.");
    }
  };

  const fetchEvents = async (accessToken: string) => {
    setIsLoading(true);
    try {
        if (!window.gapi.client.calendar) {
            console.warn("GAPI Calendar not loaded yet");
            return;
        }

        window.gapi.client.setToken({ access_token: accessToken });

        const response = await window.gapi.client.calendar.events.list({
            'calendarId': 'primary',
            'timeMin': new Date(dateRange.start).toISOString(),
            'timeMax': new Date(dateRange.end).toISOString(),
            'showDeleted': false,
            'singleEvents': true,
            'orderBy': 'startTime',
            'maxResults': 250 // Pagination simple pour l'instant
        });

        // Merge and save
        const apiEvents = response.result.items;
        setEvents(apiEvents);
        localStorage.setItem('imported_calendar_events', JSON.stringify(apiEvents));

    } catch (error: any) {
        console.error("Error fetching events", error);
        alert("Erreur lors de la récupération du planning.");
    } finally {
        setIsLoading(false);
    }
  };

  // --- MANUAL IMPORT LOGIC ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          try {
              const content = event.target?.result as string;
              const importedEvents = parseICS(content);
              
              if (importedEvents.length > 0) {
                  // Sort by date
                  importedEvents.sort((a, b) => {
                      const dateA = a.start?.dateTime || a.start?.date || '';
                      const dateB = b.start?.dateTime || b.start?.date || '';
                      return dateA.localeCompare(dateB);
                  });

                  setEvents(importedEvents);
                  localStorage.setItem('imported_calendar_events', JSON.stringify(importedEvents));
                  alert(`${importedEvents.length} événements importés avec succès !`);
              } else {
                  alert("Aucun événement trouvé dans ce fichier.");
              }
          } catch (err) {
              console.error(err);
              alert("Erreur lors de la lecture du fichier .ics");
          }
      };
      reader.readAsText(file);
      e.target.value = ''; // Reset
  };

  // Groupement des événements par jour
  const groupedEvents = events.reduce((acc, event) => {
      const start = event.start.dateTime || event.start.date || "";
      const dateKey = start.split('T')[0];
      if (!acc[dateKey]) acc[dateKey] = [];
      acc[dateKey].push(event);
      return acc;
  }, {} as Record<string, CalendarEvent[]>);

  const sortedDates = Object.keys(groupedEvents).sort();

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 pb-24 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white dark:bg-stone-900 p-6 rounded-2xl shadow-sm border border-stone-100 dark:border-stone-800 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-stone-800 dark:text-stone-100 flex items-center gap-2">
            <Calendar className="text-blue-600" />
            Planning Global
          </h2>
          <p className="text-stone-500 dark:text-stone-400 text-sm mt-1">
            Visualisez votre agenda via Google Connect ou Importation Fichier.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
             {/* Hidden File Input */}
             <input 
                type="file" 
                accept=".ics" 
                ref={fileInputRef} 
                className="hidden" 
                onChange={handleFileUpload} 
             />

             {/* Manual Import Button */}
             <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 px-5 py-2.5 rounded-xl font-medium transition-all"
             >
                <FileUp size={18} />
                Importer (.ics)
             </button>

             {!isConnected ? (
                 <button 
                    onClick={handleConnect}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-blue-200 dark:shadow-none"
                 >
                    <img src="https://www.gstatic.com/images/branding/product/1x/calendar_2020q4_48dp.png" alt="GCal" className="w-5 h-5" />
                    Connecter Google API
                 </button>
             ) : (
                 <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 bg-stone-100 dark:bg-stone-800 px-3 py-2 rounded-lg text-sm">
                        <span className="text-stone-500">Du</span>
                        <input 
                            type="date" 
                            value={dateRange.start}
                            onChange={(e) => setDateRange(prev => ({...prev, start: e.target.value}))}
                            className="bg-transparent font-medium outline-none text-stone-800 dark:text-stone-200"
                        />
                        <span className="text-stone-500">Au</span>
                         <input 
                            type="date" 
                            value={dateRange.end}
                            onChange={(e) => setDateRange(prev => ({...prev, end: e.target.value}))}
                            className="bg-transparent font-medium outline-none text-stone-800 dark:text-stone-200"
                        />
                    </div>
                    <button 
                        onClick={handleConnect} // Re-use connect to refresh token/fetch
                        disabled={isLoading}
                        className="p-2.5 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 rounded-lg text-stone-600 dark:text-stone-300 transition-colors"
                        title="Rafraîchir via API"
                    >
                        <RefreshCw size={18} className={isLoading ? "animate-spin" : ""} />
                    </button>
                 </div>
             )}
        </div>
      </div>

      {/* Contenu */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-sm border border-stone-100 dark:border-stone-800 min-h-[400px]">
        {events.length === 0 && !isLoading ? (
            <div className="flex flex-col items-center justify-center h-full py-20 text-center px-4">
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-full mb-4">
                    <Calendar size={48} className="text-blue-400" />
                </div>
                <h3 className="text-xl font-bold text-stone-700 dark:text-stone-200">Aucun Événement</h3>
                <p className="text-stone-500 dark:text-stone-400 mt-2 max-w-md">
                    Connectez votre compte Google ou importez un fichier <code>.ics</code> (Export Google/Apple Calendar) pour voir votre planning.
                </p>
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-6 text-blue-500 hover:underline font-bold"
                >
                    Choisir un fichier .ics
                </button>
            </div>
        ) : isLoading ? (
             <div className="flex flex-col items-center justify-center h-full py-20 text-center">
                <Loader2 size={48} className="text-stone-300 animate-spin mb-4" />
                <p className="text-stone-500">Chargement de votre planning...</p>
            </div>
        ) : (
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
                {sortedDates.map(dateKey => {
                    const dayEvents = groupedEvents[dateKey];
                    const dateObj = new Date(dateKey);
                    const isToday = new Date().toISOString().split('T')[0] === dateKey;

                    return (
                        <div key={dateKey} className={`flex flex-col md:flex-row hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors ${isToday ? 'bg-blue-50/30 dark:bg-blue-900/10' : ''}`}>
                            {/* Date Column */}
                            <div className="w-full md:w-48 p-4 md:border-r border-stone-100 dark:border-stone-800 flex md:flex-col items-baseline md:items-start gap-2 md:gap-0 sticky top-0">
                                <span className={`text-sm font-bold uppercase tracking-wide ${isToday ? 'text-blue-600' : 'text-stone-500 dark:text-stone-400'}`}>
                                    {dateObj.toLocaleDateString('fr-FR', { weekday: 'short', month: 'short' })}
                                </span>
                                <span className={`text-2xl font-bold ${isToday ? 'text-blue-700 dark:text-blue-400' : 'text-stone-800 dark:text-stone-200'}`}>
                                    {dateObj.getDate()}
                                </span>
                                {isToday && <span className="ml-auto md:ml-0 text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">AUJOURD'HUI</span>}
                            </div>
                            
                            {/* Events Column */}
                            <div className="flex-1 p-2 md:p-4 space-y-2">
                                {dayEvents.map(evt => {
                                    const isAllDay = !evt.start.dateTime;
                                    const startTime = isAllDay ? "Journée" : new Date(evt.start.dateTime!).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                                    const endTime = !isAllDay && evt.end.dateTime ? new Date(evt.end.dateTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : "";

                                    return (
                                        <div key={evt.id} className="flex items-start gap-3 p-3 rounded-lg border border-stone-100 dark:border-stone-800 bg-white dark:bg-stone-800/40 shadow-sm">
                                            <div className={`mt-1 min-w-[60px] text-xs font-mono font-medium ${isAllDay ? 'text-emerald-600' : 'text-stone-500 dark:text-stone-400'}`}>
                                                {startTime}
                                                {!isAllDay && <div className="text-[10px] opacity-60">{endTime}</div>}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="text-sm font-semibold text-stone-800 dark:text-stone-200 truncate" title={evt.summary}>
                                                    {evt.summary || "(Sans titre)"}
                                                </h4>
                                                {evt.description && (
                                                    <p className="text-xs text-stone-500 mt-1 line-clamp-1">{evt.description}</p>
                                                )}
                                            </div>
                                            <a 
                                                href={evt.htmlLink} 
                                                target="_blank" 
                                                rel="noreferrer" 
                                                className="p-1.5 text-stone-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                                            >
                                                <ChevronRight size={16} />
                                            </a>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        )}
      </div>
    </div>
  );
};

export default PlanningView;
