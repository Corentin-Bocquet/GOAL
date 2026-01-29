
// Sound Engine using Web Audio API
// Generates retro/RPG style sound effects on the fly

let audioCtx: AudioContext | null = null;
let isMuted = localStorage.getItem('pf_sound_muted') === 'true';

export const toggleMute = () => {
    isMuted = !isMuted;
    localStorage.setItem('pf_sound_muted', String(isMuted));
    return isMuted;
};

export const getMuteState = () => isMuted;

const getContext = () => {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioCtx;
};

type SoundType = 'success' | 'coin' | 'chest' | 'levelUp' | 'click' | 'error' | 'magic';

export const playSFX = (type: SoundType) => {
    if (isMuted) return;

    try {
        const ctx = getContext();
        if (ctx.state === 'suspended') {
            ctx.resume();
        }

        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        const now = ctx.currentTime;

        // Base volume increased from 0.05 to 0.2
        const BASE_VOL = 0.2;

        switch (type) {
            case 'click':
                // Short, crisp UI click (high pitch blip)
                osc.type = 'sine';
                osc.frequency.setValueAtTime(800, now);
                osc.frequency.exponentialRampToValueAtTime(300, now + 0.05);
                gainNode.gain.setValueAtTime(BASE_VOL, now);
                gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
                osc.start(now);
                osc.stop(now + 0.05);
                break;

            case 'magic':
                // Ethereal rising sound for AI Generation
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(300, now);
                osc.frequency.linearRampToValueAtTime(1200, now + 0.5);
                
                // Add a shimmering effect (amplitude modulation)
                const lfo = ctx.createOscillator();
                lfo.type = 'sine';
                lfo.frequency.value = 15; // 15Hz vibrato
                const lfoGain = ctx.createGain();
                lfoGain.gain.value = 500;
                lfo.connect(lfoGain);
                lfoGain.connect(osc.frequency);
                lfo.start(now);
                lfo.stop(now + 0.5);

                gainNode.gain.setValueAtTime(BASE_VOL, now);
                gainNode.gain.linearRampToValueAtTime(BASE_VOL * 2, now + 0.3);
                gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
                
                osc.start(now);
                osc.stop(now + 0.5);
                break;

            case 'success':
                // High pitch chime (completion)
                osc.type = 'sine';
                osc.frequency.setValueAtTime(523.25, now); // C5
                osc.frequency.exponentialRampToValueAtTime(1046.50, now + 0.1); // C6
                gainNode.gain.setValueAtTime(BASE_VOL * 2, now);
                gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
                osc.start(now);
                osc.stop(now + 0.3);
                
                // Harmony
                const osc2 = ctx.createOscillator();
                const gain2 = ctx.createGain();
                osc2.connect(gain2);
                gain2.connect(ctx.destination);
                osc2.type = 'triangle';
                osc2.frequency.setValueAtTime(659.25, now); // E5
                osc2.frequency.exponentialRampToValueAtTime(1318.51, now + 0.1); // E6
                gain2.gain.setValueAtTime(BASE_VOL, now);
                gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
                osc2.start(now);
                osc2.stop(now + 0.3);
                break;

            case 'coin':
                // Quick metallic ping (purchase/gain money)
                osc.type = 'square';
                osc.frequency.setValueAtTime(1200, now); 
                osc.frequency.setValueAtTime(1600, now + 0.05); 
                gainNode.gain.setValueAtTime(BASE_VOL, now);
                gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
                osc.start(now);
                osc.stop(now + 0.1);
                break;

            case 'chest':
                // Low rumble (Sawtooth)
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(100, now);
                osc.frequency.linearRampToValueAtTime(50, now + 0.8);
                gainNode.gain.setValueAtTime(BASE_VOL * 2, now);
                gainNode.gain.linearRampToValueAtTime(0.01, now + 0.8);
                osc.start(now);
                osc.stop(now + 0.8);

                // High Sparkle delayed
                setTimeout(() => {
                    const spark = ctx.createOscillator();
                    const sparkGain = ctx.createGain();
                    spark.connect(sparkGain);
                    sparkGain.connect(ctx.destination);
                    spark.type = 'sine';
                    spark.frequency.setValueAtTime(880, ctx.currentTime);
                    spark.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.3);
                    sparkGain.gain.setValueAtTime(BASE_VOL, ctx.currentTime);
                    sparkGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
                    spark.start(ctx.currentTime);
                    spark.stop(ctx.currentTime + 0.3);
                }, 200);
                break;

            case 'levelUp':
                // Classic rising arpeggio
                osc.type = 'triangle';
                const notes = [440, 554, 659, 880, 1108]; // A4, C#5, E5, A5, C#6
                const duration = 0.08;
                
                notes.forEach((freq, i) => {
                    const t = now + i * duration;
                    osc.frequency.setValueAtTime(freq, t);
                    gainNode.gain.setValueAtTime(BASE_VOL, t);
                    gainNode.gain.setValueAtTime(0, t + duration - 0.01);
                });
                
                osc.start(now);
                osc.stop(now + notes.length * duration);
                break;

            case 'error':
                // Low buzz
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(150, now);
                osc.frequency.linearRampToValueAtTime(100, now + 0.2);
                gainNode.gain.setValueAtTime(BASE_VOL * 2, now);
                gainNode.gain.linearRampToValueAtTime(0.01, now + 0.2);
                osc.start(now);
                osc.stop(now + 0.2);
                break;
        }
    } catch (e) {
        // Silent fail if audio not supported or context blocked
        console.warn("Audio play failed", e);
    }
};
