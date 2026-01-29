import React, { useState, useEffect } from 'react';
import { Shift, DayConfig } from '../types';
import { Plus, Trash2, Clock, ArrowRight, Calendar } from 'lucide-react';

interface DailySetupProps {
  date: string;
  existingConfig?: DayConfig; // Optional existing config for editing
  onSave: (config: DayConfig) => void;
  onCancel?: () => void; // Allow cancelling edit mode
}

const DailySetup: React.FC<DailySetupProps> = ({ date, existingConfig, onSave, onCancel }) => {
  const [shifts, setShifts] = useState<Shift[]>([
    { id: '1', startTime: '09:00', endTime: '12:00', interval: 30 },
    { id: '2', startTime: '13:00', endTime: '17:00', interval: 30 }
  ]);

  // Load existing config if provided
  useEffect(() => {
    if (existingConfig && existingConfig.shifts.length > 0) {
        setShifts(existingConfig.shifts);
    }
  }, [existingConfig]);

  const addShift = () => {
    setShifts([
      ...shifts,
      { 
        id: Math.random().toString(36).substr(2, 9), 
        startTime: '12:00', 
        endTime: '13:00', 
        interval: 30 
      }
    ]);
  };

  const removeShift = (id: string) => {
    setShifts(shifts.filter(s => s.id !== id));
  };

  const updateShift = (id: string, field: keyof Shift, value: any) => {
    setShifts(shifts.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const handleSave = () => {
    // Basic validation
    if (shifts.length === 0) {
      alert("Veuillez ajouter au moins un créneau.");
      return;
    }
    onSave({ date, shifts });
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white dark:bg-stone-900 p-8 rounded-2xl shadow-xl border border-stone-100 dark:border-stone-800 mt-10 transition-colors">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center p-3 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full mb-4">
            <Calendar size={24} />
        </div>
        <h2 className="text-2xl font-bold text-stone-800 dark:text-stone-100">{existingConfig ? "Modifier la configuration" : "Configuration de la Journée"}</h2>
        <p className="text-stone-500 dark:text-stone-400 mt-2">
            Date : <span className="font-medium text-stone-800 dark:text-stone-200">{new Date(date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </p>
        <p className="text-sm text-stone-400 dark:text-stone-500 mt-1">
            Définissez vos plages de travail (créneaux) et la précision souhaitée (intervalle) avant de commencer.
        </p>
      </div>

      <div className="space-y-4">
        {shifts.map((shift, index) => (
          <div key={shift.id} className="flex flex-col md:flex-row gap-4 p-4 bg-stone-50 dark:bg-stone-800/50 rounded-xl border border-stone-200 dark:border-stone-700 items-end md:items-center">
            <div className="flex-1 w-full">
              <label className="block text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1 uppercase">Début</label>
              <input 
                type="time" 
                value={shift.startTime}
                onChange={(e) => updateShift(shift.id, 'startTime', e.target.value)}
                className="w-full p-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
            
            <div className="text-stone-400 hidden md:block pt-4">
                <ArrowRight size={16} />
            </div>

            <div className="flex-1 w-full">
              <label className="block text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1 uppercase">Fin</label>
              <input 
                type="time" 
                value={shift.endTime}
                onChange={(e) => updateShift(shift.id, 'endTime', e.target.value)}
                className="w-full p-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div className="w-full md:w-32">
              <label className="block text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1 uppercase">Intervalle (min)</label>
              <input 
                type="number" 
                min="5" 
                step="5"
                value={shift.interval}
                onChange={(e) => updateShift(shift.id, 'interval', parseInt(e.target.value))}
                className="w-full p-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <button 
              onClick={() => removeShift(shift.id)}
              className="p-2 text-stone-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors mt-4 md:mt-0"
              title="Supprimer ce créneau"
            >
              <Trash2 size={20} />
            </button>
          </div>
        ))}
      </div>

      <button 
        onClick={addShift}
        className="w-full mt-4 py-3 border-2 border-dashed border-stone-200 dark:border-stone-700 rounded-xl text-stone-500 dark:text-stone-400 font-medium hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors flex items-center justify-center gap-2"
      >
        <Plus size={18} />
        Ajouter une plage horaire
      </button>

      <div className="mt-8 pt-6 border-t border-stone-100 dark:border-stone-800 flex justify-end gap-4">
        {onCancel && (
            <button 
                onClick={onCancel}
                className="px-6 py-3 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors font-medium"
            >
                Annuler
            </button>
        )}
        <button 
          onClick={handleSave}
          className="bg-stone-800 dark:bg-stone-700 text-white px-8 py-3 rounded-xl hover:bg-stone-700 dark:hover:bg-stone-600 transition-transform active:scale-95 flex items-center gap-2 font-semibold shadow-lg shadow-stone-200 dark:shadow-none"
        >
          <Clock size={18} />
          {existingConfig ? "Mettre à jour" : "Valider et Commencer"}
        </button>
      </div>
    </div>
  );
};

export default DailySetup;