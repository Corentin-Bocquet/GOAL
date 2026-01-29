
import React, { useState, useEffect } from 'react';
import { Sparkles, Coins, Zap, X } from 'lucide-react';
import { GamificationProfile } from '../types';
import { playSFX } from '../utils/sound';

interface DailyRewardModalProps {
    onClaim: (coins: number, gems: number, xp: number) => void;
    onClose: () => void; // Fallback closure
}

const DailyRewardModal: React.FC<DailyRewardModalProps> = ({ onClaim, onClose }) => {
    const [step, setStep] = useState<'spinning' | 'opening' | 'reward'>('spinning');
    const [rewards, setRewards] = useState({ coins: 0, gems: 0, xp: 0 });

    useEffect(() => {
        // Pre-calculate rewards
        const coins = Math.floor(Math.random() * 100) + 50; // 50-150 Coins
        const xp = 50; // Fixed XP
        const gems = Math.random() > 0.7 ? Math.floor(Math.random() * 5) + 1 : 0; // 30% chance of 1-5 gems
        setRewards({ coins, gems, xp });
    }, []);

    const handleOpen = () => {
        // Play click immediately to wake up audio context
        playSFX('click'); 
        // Then play chest sound slightly delayed to sync with animation start
        setTimeout(() => playSFX('chest'), 100);
        
        setStep('opening');
        setTimeout(() => {
            setStep('reward');
            playSFX('success'); // Sound when items appear
        }, 1500); // Wait for opening animation
    };

    const handleCollect = () => {
        playSFX('coin'); // Coin sound when collecting
        onClaim(rewards.coins, rewards.gems, rewards.xp);
    };

    return (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/90 backdrop-blur-md animate-in fade-in duration-500">
            {/* 3D Styles Injection */}
            <style dangerouslySetInnerHTML={{__html: `
                .daily-scene { perspective: 800px; width: 150px; height: 150px; margin: 0 auto; }
                .daily-cube { width: 100%; height: 100%; position: relative; transform-style: preserve-3d; }
                
                .daily-cube.spinning { animation: spin 4s infinite linear; }
                .daily-cube.opening { animation: openDaily 1s forwards ease-out; }

                .d-face { position: absolute; width: 150px; height: 150px; border: 4px solid #5d4037; display: flex; align-items: center; justify-content: center; background: #3e2723; box-shadow: inset 0 0 20px #000; }
                
                /* Wooden Texture Look */
                .d-face::after { content: ''; position: absolute; width: 80%; height: 80%; border: 2px dashed #8d6e63; opacity: 0.5; }

                .d-front  { transform: rotateY(  0deg) translateZ(75px); }
                .d-back   { transform: rotateY(180deg) translateZ(75px); }
                .d-right  { transform: rotateY( 90deg) translateZ(75px); }
                .d-left   { transform: rotateY(-90deg) translateZ(75px); }
                .d-top    { transform: rotateX( 90deg) translateZ(75px); transform-origin: bottom; background: #4e342e; }
                .d-bottom { transform: rotateX(-90deg) translateZ(75px); background: #000; }

                .daily-cube.opening .d-top { transform: rotateX(200deg) translateZ(75px); transition: transform 1s; }

                @keyframes spin {
                    0% { transform: rotateX(-15deg) rotateY(0deg); }
                    100% { transform: rotateX(-15deg) rotateY(360deg); }
                }

                @keyframes openDaily {
                    0% { transform: rotateX(-15deg) rotateY(45deg); }
                    100% { transform: rotateX(-15deg) rotateY(45deg) scale(1.1); }
                }

                @keyframes popIn {
                    0% { transform: scale(0); opacity: 0; }
                    60% { transform: scale(1.2); opacity: 1; }
                    100% { transform: scale(1); opacity: 1; }
                }
            `}} />

            <div className="w-full max-w-md p-8 text-center relative">
                
                {/* Title */}
                <div className="mb-10">
                    <h2 className="text-3xl font-black text-amber-400 uppercase tracking-widest drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]">
                        {step === 'reward' ? "Récompense Quotidienne !" : "Coffre du Jour"}
                    </h2>
                    <p className="text-stone-400 text-sm mt-2">Connectez-vous chaque jour pour plus de butin.</p>
                </div>

                {/* 3D Chest Container */}
                {step !== 'reward' && (
                    <div className="daily-scene mb-10">
                        <div className={`daily-cube ${step === 'spinning' ? 'spinning' : 'opening'}`}>
                            <div className="d-face d-front"><div className="w-4 h-4 bg-yellow-500 rounded-full shadow-[0_0_10px_orange]"></div></div>
                            <div className="d-face d-back"></div>
                            <div className="d-face d-right"></div>
                            <div className="d-face d-left"></div>
                            <div className="d-face d-top border-b-8 border-b-yellow-900"></div>
                            <div className="d-face d-bottom"></div>
                        </div>
                    </div>
                )}

                {/* REWARD REVEAL */}
                {step === 'reward' && (
                    <div className="grid grid-cols-3 gap-4 mb-8 animate-[popIn_0.5s_ease-out]">
                        <RewardCard icon={<Coins size={32} className="text-yellow-400" />} value={rewards.coins} label="OR" delay={0} />
                        <RewardCard icon={<Zap size={32} className="text-blue-400" />} value={rewards.xp} label="XP" delay={100} />
                        {rewards.gems > 0 ? (
                            <RewardCard icon={<Sparkles size={32} className="text-pink-400" />} value={rewards.gems} label="GEMMES" delay={200} />
                        ) : (
                             <div className="flex flex-col items-center justify-center p-4 bg-stone-900/50 rounded-xl border border-stone-800 opacity-50">
                                 <span className="text-xs font-bold text-stone-500 uppercase">Pas de gemmes</span>
                             </div>
                        )}
                    </div>
                )}

                {/* ACTION BUTTON */}
                <div className="relative z-10">
                    {step === 'spinning' && (
                        <button 
                            onClick={handleOpen}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase py-4 px-12 rounded-full text-xl shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-transform hover:scale-105 active:scale-95"
                        >
                            Ouvrir
                        </button>
                    )}
                    
                    {step === 'opening' && (
                        <div className="text-emerald-400 font-bold animate-pulse">Ouverture...</div>
                    )}

                    {step === 'reward' && (
                        <button 
                            onClick={handleCollect}
                            className="bg-amber-500 hover:bg-amber-400 text-black font-black uppercase py-4 px-12 rounded-full text-xl shadow-[0_0_20px_rgba(245,158,11,0.4)] transition-transform hover:scale-105 active:scale-95"
                        >
                            Récupérer
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

const RewardCard: React.FC<{ icon: React.ReactNode, value: number, label: string, delay: number }> = ({ icon, value, label, delay }) => (
    <div 
        className="flex flex-col items-center justify-center p-4 bg-stone-800 rounded-xl border border-stone-700 shadow-xl"
        style={{ animation: `popIn 0.5s ease-out ${delay}ms backwards` }}
    >
        <div className="mb-2">{icon}</div>
        <span className="text-2xl font-black text-white">+{value}</span>
        <span className="text-[10px] font-bold text-stone-500 uppercase">{label}</span>
    </div>
);

export default DailyRewardModal;
