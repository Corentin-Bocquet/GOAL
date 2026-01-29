
import React, { useState } from 'react';
import { GoogleGenAI } from "@google/genai";
import { playSFX } from '../utils/sound';
import { Target, Wand2, Loader2, ArrowRight } from 'lucide-react';
import { GoalNode } from '../types';

interface DailyObjectiveModalProps {
    userId: string;
    onClose: () => void;
}

const DailyObjectiveModal: React.FC<DailyObjectiveModalProps> = ({ userId, onClose }) => {
    const [prompt, setPrompt] = useState("");
    const [isGenerating, setIsGenerating] = useState(false);

    const handleGenerate = async () => {
        if (!prompt.trim()) return;
        
        setIsGenerating(true);
        playSFX('magic');

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            const systemPrompt = `Tu es un Coach de Productivité d'Elite. 
            L'utilisateur commence sa journée et définit son OBJECTIF PRINCIPAL : "${prompt}".
            
            Génère une structure de quête RPG (JSON) pour cet objectif.
            Il doit y avoir une quête principale (Type: quest) et 2 à 4 sous-étapes (Type: task).
            
            IMPORTANT: Les noms des sous-étapes (children) doivent être descriptifs et spécifiques à l'objectif (Ex: "Ecrire l'intro", "Faire les squats"). 
            NE JAMAIS utiliser des noms génériques comme "Etape 1", "Tâche A", "Step 1" ou "Sous-tâche 1".

            FORMAT DE SORTIE (JSON UNIQUEMENT) :
            [
                {
                    "title": "Titre Epique de la Quête",
                    "description": "Description motivante",
                    "completed": false,
                    "progress": 0,
                    "type": "quest",
                    "xpValue": 500,
                    "rarity": "epic",
                    "children": [
                        { "title": "Action Concrète 1", "completed": false, "progress": 0, "type": "task", "xpValue": 50, "rarity": "common", "children": [] },
                        { "title": "Action Concrète 2", "completed": false, "progress": 0, "type": "task", "xpValue": 50, "rarity": "common", "children": [] }
                    ] 
                }
            ]`;

            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: systemPrompt,
                config: { responseMimeType: "application/json" }
            });

            const rawNodes = JSON.parse(response.text);
            
            // Add IDs
            const addIds = (list: any[]) => {
                if (!Array.isArray(list)) return [];
                return list.map((x: any) => ({
                    ...x, 
                    id: `g_${Date.now()}_${Math.random().toString(36).substr(2,6)}`, 
                    children: x.children && Array.isArray(x.children) ? addIds(x.children) : []
                }));
            };
            
            const newNodes = addIds(rawNodes);

            // Save to LocalStorage
            const existingGoals = JSON.parse(localStorage.getItem(`goals_${userId}`) || '[]');
            const updatedGoals = [...existingGoals, ...newNodes];
            localStorage.setItem(`goals_${userId}`, JSON.stringify(updatedGoals));

            // Notify app
            window.dispatchEvent(new Event('goalsUpdated'));
            
            playSFX('success');
            onClose();

        } catch (e) {
            console.error(e);
            playSFX('error');
            alert("Erreur de connexion neurale. Réessayez.");
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/90 backdrop-blur-xl animate-in fade-in duration-700">
            {/* Background Ambient Effects */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-500/10 blur-[100px] rounded-full animate-pulse"></div>
            </div>

            <div className="w-full max-w-xl p-8 relative">
                <div className="relative bg-[#0c0a09] border border-white/10 rounded-3xl p-1 shadow-[0_0_50px_rgba(79,70,229,0.2)] overflow-hidden">
                    
                    {/* Glass Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none"></div>

                    <div className="bg-[#0c0a09] rounded-[20px] p-8 relative z-10">
                        <div className="flex flex-col items-center text-center mb-8">
                            <div className="w-16 h-16 bg-gradient-to-tr from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30 mb-6 rotate-3">
                                <Target className="text-white" size={32} />
                            </div>
                            
                            <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-2">
                                OBJECTIF <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400"> DU JOUR</span>
                            </h2>
                            <p className="text-stone-400 font-medium max-w-xs mx-auto">
                                Votre journal de quête est vide. Définissez votre mission prioritaire pour synchroniser le système.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div className="relative group">
                                <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl blur opacity-30 group-hover:opacity-75 transition duration-500"></div>
                                <input 
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                                    placeholder="Ex: Lancer mon business, Perdre 5kg..."
                                    className="relative w-full bg-[#1c1917] text-white px-6 py-5 rounded-xl outline-none border border-stone-800 placeholder-stone-600 focus:border-indigo-500/50 transition-all font-bold text-lg text-center shadow-inner"
                                    autoFocus
                                />
                            </div>

                            <button 
                                onClick={handleGenerate}
                                disabled={isGenerating}
                                className="w-full group relative overflow-hidden bg-white text-black font-black uppercase tracking-widest py-5 rounded-xl transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <div className="absolute inset-0 bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-400 opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>
                                <div className="flex items-center justify-center gap-3 relative z-10">
                                    {isGenerating ? <Loader2 className="animate-spin" /> : <Wand2 className="text-indigo-600" />}
                                    <span>{isGenerating ? "Initialisation..." : "Générer la Quête"}</span>
                                    {!isGenerating && <ArrowRight size={18} className="text-stone-400 group-hover:translate-x-1 transition-transform" />}
                                </div>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DailyObjectiveModal;
