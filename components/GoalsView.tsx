
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { User, GoalNode, ItemRarity, GamificationProfile, ActivePotion, Section, World, ArenaTier, ArenaReward } from '../types';
import { playSFX } from '../utils/sound';
import { GoogleGenAI } from "@google/genai";
import { 
    Target, ChevronRight, ChevronDown, Check, Circle, 
    Sparkles, Trophy, Flame, Wand2, Loader2, Plus, Trash2,
    Edit2, Calendar, X, Save, ArrowRight, ShoppingBag, Gift, Shield, Crown, Lock, Coins, Medal,
    Archive, RotateCcw, Box, Dumbbell, Youtube, Briefcase, Heart, Skull, Zap, Clock, GripVertical,
    Timer, TrendingUp, PlayCircle, StopCircle, Palette, MoreVertical, Map, Info, AlertTriangle, Mountain, Cloud, Trees, ChevronLeft, GripHorizontal,
    Image as ImageIcon, Layout, Move, CheckCircle2, Link as LinkIcon, Swords, ShieldAlert, Star, ArrowUpWideNarrow, ArrowDownWideNarrow,
    Laptop, BookOpen, Moon, Droplets, Home, FlaskConical, User as UserIcon, Grid, List
} from 'lucide-react';

interface GoalsViewProps {
    user: User;
    onGoToProfile?: () => void;
    onBattleStatusChange?: (isActive: boolean) => void;
}

// --- GAME DATA: WORLDS & ARENAS ---

const GAME_WORLDS: World[] = [
    {
        id: 'world_1', name: "L'Origine", description: "Le début du voyage.", minTrophies: 0, maxTrophies: 600, color: 'stone',
        arenas: [
            { id: 'a1_1', name: "Camp d'Entraînement", minTrophies: 0, maxTrophies: 300, color: 'stone', iconName: 'Target', visualBg: 'from-stone-800 to-stone-900', description: "Apprenez les bases.", milestones: [] },
            { id: 'a1_2', name: "Village de Bois", minTrophies: 301, maxTrophies: 600, color: 'amber', iconName: 'Home', visualBg: 'from-amber-900 to-stone-900', description: "La première communauté.", milestones: [] }
        ]
    },
    {
        id: 'world_2', name: "Nature Sauvage", description: "La force de la vie.", minTrophies: 601, maxTrophies: 1200, color: 'emerald',
        arenas: [
            { id: 'a2_1', name: "Forêt Ancienne", minTrophies: 601, maxTrophies: 900, color: 'emerald', iconName: 'TreeDeciduous', visualBg: 'from-emerald-900 to-green-950', description: "L'air est pur ici.", milestones: [] },
            { id: 'a2_2', name: "Jungle Mystique", minTrophies: 901, maxTrophies: 1200, color: 'lime', iconName: 'Leaf', visualBg: 'from-lime-900 to-emerald-950', description: "Attention aux pièges.", milestones: [] }
        ]
    },
    {
        id: 'world_3', name: "Secteur Industriel", description: "La forge du progrès.", minTrophies: 1201, maxTrophies: 2000, color: 'slate',
        arenas: [
            { id: 'a3_1', name: "Usine à Vapeur", minTrophies: 1201, maxTrophies: 1600, color: 'orange', iconName: 'Factory', visualBg: 'from-orange-900 to-slate-900', description: "Ça chauffe !", milestones: [] },
            { id: 'a3_2', name: "Laboratoire", minTrophies: 1601, maxTrophies: 2000, color: 'cyan', iconName: 'FlaskConical', visualBg: 'from-cyan-900 to-slate-900', description: "La science avant tout.", milestones: [] }
        ]
    },
    {
        id: 'world_4', name: "Royaume Doré", description: "L'élite s'élève.", minTrophies: 2001, maxTrophies: 3000, color: 'yellow',
        arenas: [
            { id: 'a4_1', name: "Cour Royale", minTrophies: 2001, maxTrophies: 2500, color: 'yellow', iconName: 'Crown', visualBg: 'from-yellow-900 to-amber-950', description: "Pour l'honneur.", milestones: [] },
            { id: 'a4_2', name: "Salle du Trône", minTrophies: 2501, maxTrophies: 3000, color: 'red', iconName: 'Gem', visualBg: 'from-red-900 to-purple-950', description: "Le pouvoir absolu.", milestones: [] }
        ]
    },
    {
        id: 'world_5', name: "Cyber Espace", description: "Le futur est là.", minTrophies: 3001, maxTrophies: 4000, color: 'violet',
        arenas: [
            { id: 'a5_1', name: "Néo-Tokyo", minTrophies: 3001, maxTrophies: 3500, color: 'fuchsia', iconName: 'Zap', visualBg: 'from-fuchsia-900 to-violet-950', description: "Lumières néon.", milestones: [] },
            { id: 'a5_2', name: "Base Lunaire", minTrophies: 3501, maxTrophies: 4000, color: 'indigo', iconName: 'Rocket', visualBg: 'from-indigo-900 to-black', description: "Gravité zéro.", milestones: [] }
        ]
    },
    {
        id: 'world_6', name: "Le Néant", description: "Au delà du réel.", minTrophies: 4001, maxTrophies: 99999, color: 'purple',
        arenas: [
            { id: 'a6_1', name: "Horizon des Événements", minTrophies: 4001, maxTrophies: 5000, color: 'purple', iconName: 'Sparkles', visualBg: 'from-purple-950 to-black', description: "Plus de retour possible.", milestones: [] },
            { id: 'a6_2', name: "LIGUE LÉGENDE", minTrophies: 5001, maxTrophies: 99999, color: 'rose', iconName: 'Trophy', visualBg: 'from-rose-900 to-black', description: "La gloire éternelle.", milestones: [] }
        ]
    }
];

// --- TYPES DE GAMIFICATION ---

type Rank = 'Bronze' | 'Argent' | 'Or' | 'Platine' | 'Diamant';

interface ShopItem {
    id: string;
    name: string;
    icon: React.ReactNode;
    image?: string;
    price: number;
    currency: 'coins' | 'gems';
    type: 'avatar' | 'title' | 'boost' | 'banner' | 'template' | 'potion';
    description: string;
    value?: string;
    rarity: ItemRarity;
    minLevel?: number; // Condition de niveau
    requiresItemId?: string; // Condition de collection (doit posséder cet ID)
}

interface ChestType {
    id: string;
    name: string;
    rarity: ItemRarity;
    color: string;
    icon: React.ReactNode;
    description: string;
    price: number;
    currency: 'coins' | 'gems';
    trigger: string;
    visualClass: string; 
    visualPrompt: string; 
    staticImage?: string;
}

interface LootResult {
    xp: number;
    coins: number;
    gems: number;
    items: ShopItem[];
}

// --- TYPES ARENA ---

interface MatchMode {
    id: string;
    name: string;
    icon: React.ReactNode;
    description: string;
    duration: string; // Display string "25m"
    durationMinutes: number; // Actual logic minutes
    risk: number; // Trophies lost on fail
    reward: number; // Trophies won
    xp: number;
    color: string;
    difficultyFactor: number;
}

interface ArenaStats {
    trophies: number;
    bestTrophies: number;
    currentWinStreak: number;
    shieldCharges: number; // Prevents trophy loss
    seasonEndDate: string;
    history: { result: 'win' | 'loss', mode: string, date: string, diff: number }[];
}

interface ActiveBattle {
    mode: MatchMode;
    goalId: string;
    goalTitle: string;
    startTime: number;
    endTime: number;
    status: 'setup' | 'fighting' | 'finished';
}

// --- CONSTANTS ---

const XP_PER_LEVEL = 5000; 

const SECTION_COLORS = [
    '#ef4444', // Red
    '#eab308', // Yellow/Gold
    '#3b82f6', // Blue
    '#22c55e', // Green
    '#a855f7', // Purple
    '#ec4899', // Pink
    '#f97316', // Orange
    '#78716c', // Stone
    '#06b6d4', // Cyan
];

const DEFAULT_SECTIONS: Section[] = [
    { id: 'sec_yt', title: 'Youtube', color: '#ef4444' }, // Rouge
    { id: 'sec_school', title: 'Ecole', color: '#eab308' }, // Jaune Doré
    { id: 'sec_biz', title: 'Entreprise', color: '#3b82f6' }, // Bleu Saphir
];

// Enhanced Visuals for Rarities
const RARITY_STYLES: Record<ItemRarity, string> = {
    common: 'border-stone-700 bg-stone-900 shadow-sm text-stone-300',
    rare: 'border-blue-500 bg-slate-900 shadow-[0_0_15px_rgba(59,130,246,0.3)] text-blue-100 hover:shadow-[0_0_25px_rgba(59,130,246,0.5)] transition-all duration-300',
    epic: 'border-yellow-500 bg-yellow-950/30 shadow-[0_0_20px_rgba(234,179,8,0.4)] text-yellow-100 relative overflow-hidden hover:shadow-[0_0_30px_rgba(234,179,8,0.6)] transition-all duration-300 after:absolute after:inset-0 after:bg-gradient-to-tr after:from-transparent after:via-yellow-400/10 after:to-transparent after:animate-shine',
    legendary: 'border-transparent bg-stone-900 relative shadow-[0_0_30px_rgba(255,255,255,0.3)] z-10 before:absolute before:-inset-[3px] before:rounded-[inherit] before:bg-gradient-to-r before:from-red-500 before:via-green-500 before:to-blue-500 before:animate-gradient-xy before:-z-10 bg-clip-padding',
    mythic: 'border-red-600 bg-black text-red-100 shadow-[0_0_30px_rgba(220,38,38,0.6)] animate-pulse-slow border-2',
};

const CHESTS: ChestType[] = [
    { 
        id: 'chest_wood', name: 'Coffre Bois', rarity: 'common', color: 'text-[#DEB887]', icon: <Box size={40} />, 
        description: 'Loot basique (Or + XP).', price: 200, currency: 'coins', trigger: 'Achat', visualClass: 'border-[#8B4513] bg-[#3E2723]',
        visualPrompt: "A stylized 3D wooden loot chest, RPG game asset.", staticImage: "" 
    },
    { 
        id: 'chest_steel', name: 'Coffre Acier', rarity: 'rare', color: 'text-slate-300', icon: <Box size={40} />, 
        description: 'Chance de potions.', price: 500, currency: 'coins', trigger: 'Achat', visualClass: 'border-slate-400 bg-slate-800',
        visualPrompt: "A stylized 3D steel loot chest, industrial metal texture.", staticImage: ""
    },
    { 
        id: 'chest_gold', name: 'Coffre Or', rarity: 'epic', color: 'text-yellow-300', icon: <Crown size={40} />, 
        description: 'Objets rares & Épiques.', price: 1500, currency: 'coins', trigger: 'Achat', visualClass: 'border-yellow-500 bg-yellow-900',
        visualPrompt: "A stylized 3D gold loot chest, luxury high-tech aesthetics.", staticImage: ""
    },
    { 
        id: 'chest_amethyst', name: 'Coffre Améthyste', rarity: 'legendary', color: 'text-purple-300', icon: <Dumbbell size={40} />, 
        description: 'Légendaires garantis.', price: 50, currency: 'gems', trigger: 'Achat', visualClass: 'border-purple-500 bg-purple-900',
        visualPrompt: "A stylized 3D amethyst loot chest, purple crystal clusters.", staticImage: ""
    },
    { 
        id: 'chest_obsidian', name: 'Coffre Obsidienne', rarity: 'mythic', color: 'text-red-500', icon: <Skull size={40} />, 
        description: 'Loot Divin (Gemmes + Mythique).', price: 150, currency: 'gems', trigger: 'Achat', visualClass: 'border-red-600 bg-black',
        visualPrompt: "A stylized 3D obsidian loot chest, volcanic black rock texture.", staticImage: ""
    },
];

const MATCH_MODES: MatchMode[] = [
    { id: 'mode_duel', name: 'Duel Rapide', icon: <Swords size={20}/>, description: 'Tâche simple (25m)', duration: '25m', durationMinutes: 25, risk: 10, reward: 25, xp: 100, color: 'blue', difficultyFactor: 0.8 },
    { id: 'mode_run', name: 'Marathon', icon: <Move size={20}/>, description: 'Session Deep Work (60m)', duration: '60m', durationMinutes: 60, risk: 20, reward: 40, xp: 300, color: 'emerald', difficultyFactor: 1.0 },
    { id: 'mode_boss', name: 'Raid Boss', icon: <Skull size={20}/>, description: 'Projet Majeur (90m)', duration: '90m', durationMinutes: 90, risk: 35, reward: 80, xp: 1000, color: 'red', difficultyFactor: 1.2 },
    { id: 'mode_event', name: 'Event Saisonnier', icon: <Star size={20}/>, description: 'Défi Spécial', duration: 'Variable', durationMinutes: 120, risk: 0, reward: 50, xp: 500, color: 'purple', difficultyFactor: 1.0 },
];

const TEMPLATES = [
    { id: 'tpl_gym', name: 'TITAN: Push Pull Legs', icon: <Dumbbell size={32}/>, price: 0, description: 'Forge ton corps.', rarity: 'common', image: "" },
    { id: 'tpl_yt', name: 'CREATOR: YouTube', icon: <Youtube size={32}/>, price: 50, description: 'De l\'idée à l\'upload.', rarity: 'rare', image: "" },
    { id: 'tpl_finance', name: 'EMPIRE: Finance', icon: <Briefcase size={32}/>, price: 0, description: 'Gère ton cashflow.', rarity: 'common', image: "" },
    { id: 'tpl_couple', name: 'HEART: Couple', icon: <Heart size={32}/>, price: 100, description: 'Moments inoubliables.', rarity: 'epic', image: "" },
    { id: 'tpl_code', name: 'DEV: Apprendre à Coder', icon: <Laptop size={32}/>, price: 0, description: 'Python/JS: Bases à Pro.', rarity: 'rare', image: "" },
    { id: 'tpl_read', name: 'MIND: Challenge Lecture', icon: <BookOpen size={32}/>, price: 0, description: '1 Livre / Mois.', rarity: 'common', image: "" },
    { id: 'tpl_sleep', name: 'ZEN: Hygiène Sommeil', icon: <Moon size={32}/>, price: 150, description: 'Routine soir & matin.', rarity: 'rare', image: "" },
    { id: 'tpl_water', name: 'VITAL: Hydratation', icon: <Droplets size={32}/>, price: 0, description: '2L d\'eau & 10k pas.', rarity: 'common', image: "" },
    { id: 'tpl_home', name: 'NEST: Organisation', icon: <Home size={32}/>, price: 0, description: 'Déclutter & Nettoyage.', rarity: 'common', image: "" },
    { id: 'tpl_skill', name: 'SKILL: Nouvelle Compétence', icon: <Trophy size={32}/>, price: 200, description: '20h pour apprendre.', rarity: 'epic', image: "" },
] as ShopItem[];

// --- DATA STRUCTURE: COLLECTIONS & ITEMS ---

const POTIONS: ShopItem[] = [
    // OR - Utility (Common/Rare/Epic)
    { id: 'pot_focus', name: 'Potion de Focus', icon: <FlaskConical size={32} className="text-blue-400"/>, price: 150, currency: 'coins', type: 'potion', description: 'XP x1.25 (1h).', value: '1.25|3600', rarity: 'common' },
    { id: 'pot_energy', name: 'Elixir Vital', icon: <FlaskConical size={32} className="text-green-400"/>, price: 300, currency: 'coins', type: 'potion', description: 'XP x1.5 (2h).', value: '1.5|7200', rarity: 'rare', minLevel: 5 },
    { id: 'pot_titan', name: 'Sérum Titan', icon: <FlaskConical size={32} className="text-orange-500"/>, price: 800, currency: 'coins', type: 'potion', description: 'XP x2.0 (1h).', value: '2.0|3600', rarity: 'epic', minLevel: 10 },
    
    // GEMS - Cheat Codes (Legendary/Mythic)
    { id: 'pot_ambrosia', name: 'Ambroisie', icon: <FlaskConical size={32} className="text-yellow-400"/>, price: 20, currency: 'gems', type: 'potion', description: 'XP x3 (30 min).', value: '3.0|1800', rarity: 'legendary', minLevel: 15 },
    { id: 'pot_chronos', name: 'Sables du Temps', icon: <FlaskConical size={32} className="text-purple-500 animate-pulse"/>, price: 50, currency: 'gems', type: 'potion', description: 'XP x5 (1h).', value: '5.0|3600', rarity: 'mythic', minLevel: 25 },
];

const AVATARS: ShopItem[] = [
    // --- COLLECTION 1: L'ORDRE DU DRAGON (Fantasy) ---
    { id: 'av_squire', name: 'Écuyer', icon: <span className="text-5xl">🧒</span>, price: 200, currency: 'coins', type: 'avatar', description: 'Débutant courageux.', value: '🧒', rarity: 'common' },
    { id: 'av_knight', name: 'Chevalier', icon: <span className="text-5xl">🛡️</span>, price: 600, currency: 'coins', type: 'avatar', description: 'Protecteur du royaume.', value: '🛡️', rarity: 'rare', minLevel: 5 },
    { id: 'av_slayer', name: 'Tueur de Dragon', icon: <span className="text-5xl">⚔️</span>, price: 2000, currency: 'coins', type: 'avatar', description: 'Héros légendaire.', value: '⚔️', rarity: 'epic', minLevel: 15, requiresItemId: 'av_knight' },
    { id: 'av_lord', name: 'Seigneur Dragon', icon: <span className="text-5xl">🐉</span>, price: 100, currency: 'gems', type: 'avatar', description: 'Maître des cieux.', value: '🐉', rarity: 'mythic', minLevel: 30, requiresItemId: 'av_slayer' },

    // --- COLLECTION 2: CYBERPUNK (Sci-Fi) ---
    { id: 'av_kiddie', name: 'Script Kiddie', icon: <span className="text-5xl">💻</span>, price: 250, currency: 'coins', type: 'avatar', description: 'Première ligne de code.', value: '💻', rarity: 'common' },
    { id: 'av_netrunner', name: 'Netrunner', icon: <span className="text-5xl">🕶️</span>, price: 800, currency: 'coins', type: 'avatar', description: 'Dans la matrice.', value: '🕶️', rarity: 'rare', minLevel: 8 },
    { id: 'av_cyborg', name: 'Cyborg Elite', icon: <span className="text-5xl">🤖</span>, price: 2500, currency: 'coins', type: 'avatar', description: 'Plus machine qu\'humain.', value: '🤖', rarity: 'epic', minLevel: 18, requiresItemId: 'av_netrunner' },
    { id: 'av_singularity', name: 'Singularité', icon: <span className="text-5xl">🧿</span>, price: 80, currency: 'gems', type: 'avatar', description: 'Omniscient.', value: '🧿', rarity: 'legendary', minLevel: 28, requiresItemId: 'av_cyborg' },

    // --- COLLECTION 3: NATURE (Zen) ---
    { id: 'av_sprout', name: 'Pousse', icon: <span className="text-5xl">🌱</span>, price: 150, currency: 'coins', type: 'avatar', description: 'Le potentiel.', value: '🌱', rarity: 'common' },
    { id: 'av_druid', name: 'Druide', icon: <span className="text-5xl">🌿</span>, price: 500, currency: 'coins', type: 'avatar', description: 'Gardien du bosquet.', value: '🌿', rarity: 'rare', minLevel: 4 },
    { id: 'av_treant', name: 'Ent Ancien', icon: <span className="text-5xl">🌳</span>, price: 1500, currency: 'coins', type: 'avatar', description: 'Sagesse enracinée.', value: '🌳', rarity: 'epic', minLevel: 12, requiresItemId: 'av_druid' },
    { id: 'av_gaia', name: 'Esprit Gaia', icon: <span className="text-5xl">🦌</span>, price: 60, currency: 'gems', type: 'avatar', description: 'La vie elle-même.', value: '🦌', rarity: 'legendary', minLevel: 22, requiresItemId: 'av_treant' },

    // --- COLLECTION 4: OMBRE (Stealth) ---
    { id: 'av_thief', name: 'Voleur', icon: <span className="text-5xl">👺</span>, price: 200, currency: 'coins', type: 'avatar', description: 'Discret.', value: '👺', rarity: 'common' },
    { id: 'av_ninja', name: 'Shinobi', icon: <span className="text-5xl">🥷</span>, price: 700, currency: 'coins', type: 'avatar', description: 'Ombre mortelle.', value: '🥷', rarity: 'rare', minLevel: 6 },
    { id: 'av_spectre', name: 'Spectre', icon: <span className="text-5xl">👻</span>, price: 1800, currency: 'coins', type: 'avatar', description: 'Intouchable.', value: '👻', rarity: 'epic', minLevel: 16, requiresItemId: 'av_ninja' },
    { id: 'av_reaper', name: 'La Faucheuse', icon: <span className="text-5xl">💀</span>, price: 90, currency: 'gems', type: 'avatar', description: 'La fin de tout.', value: '💀', rarity: 'legendary', minLevel: 26, requiresItemId: 'av_spectre' },

    // --- COLLECTION 5: ROYAUTÉ (Luxe) ---
    { id: 'av_merchant', name: 'Marchand', icon: <span className="text-5xl">💰</span>, price: 300, currency: 'coins', type: 'avatar', description: 'Le sens des affaires.', value: '💰', rarity: 'common' },
    { id: 'av_noble', name: 'Baron', icon: <span className="text-5xl">🎩</span>, price: 1000, currency: 'coins', type: 'avatar', description: 'Haute société.', value: '🎩', rarity: 'rare', minLevel: 10 },
    { id: 'av_king', name: 'Roi Soleil', icon: <span className="text-5xl">👑</span>, price: 5000, currency: 'coins', type: 'avatar', description: 'Le pouvoir absolu.', value: '👑', rarity: 'legendary', minLevel: 20, requiresItemId: 'av_noble' },
    { id: 'av_emperor', name: 'Empereur Galactique', icon: <span className="text-5xl">🤴</span>, price: 200, currency: 'gems', type: 'avatar', description: 'Conquérant.', value: '🤴', rarity: 'mythic', minLevel: 40, requiresItemId: 'av_king' },
];

const BANNERS: ShopItem[] = [
    // BASE
    { id: 'bn_starter', name: 'Standard', icon: <Layout size={32}/>, price: 0, currency: 'coins', type: 'banner', description: 'Bannière de base.', value: 'bg-stone-900', rarity: 'common' },
    
    // FANTASY
    { id: 'bn_camp', name: 'Campement', icon: <div className="w-8 h-8 rounded bg-stone-700"/>, price: 150, currency: 'coins', type: 'banner', description: 'Repos du guerrier.', value: 'bg-stone-800', rarity: 'common', requiresItemId: 'av_squire' },
    { id: 'bn_castle', name: 'Forteresse', icon: <div className="w-8 h-8 rounded bg-slate-600 border border-stone-400"/>, price: 600, currency: 'coins', type: 'banner', description: 'Murs imprenables.', value: 'bg-slate-900', rarity: 'rare', minLevel: 8, requiresItemId: 'av_knight' },
    
    // CYBER
    { id: 'bn_matrix', name: 'Le Code', icon: <div className="w-8 h-8 rounded bg-black border border-green-500"/>, price: 500, currency: 'coins', type: 'banner', description: 'Pluie numérique.', value: 'bg-black border border-green-500/20 shadow-[inset_0_0_20px_rgba(34,197,94,0.2)]', rarity: 'rare', requiresItemId: 'av_kiddie' },
    { id: 'bn_neon', name: 'Néo-Tokyo', icon: <div className="w-8 h-8 rounded bg-gradient-to-r from-pink-500 to-purple-500"/>, price: 1500, currency: 'coins', type: 'banner', description: 'Lumières de la ville.', value: 'bg-gradient-to-r from-fuchsia-900 via-purple-900 to-indigo-900', rarity: 'epic', minLevel: 15, requiresItemId: 'av_netrunner' },

    // NATURE
    { id: 'bn_forest', name: 'Brocéliande', icon: <div className="w-8 h-8 rounded bg-emerald-800"/>, price: 400, currency: 'coins', type: 'banner', description: 'Calme profond.', value: 'bg-emerald-950', rarity: 'rare', requiresItemId: 'av_druid' },

    // SHADOW
    { id: 'bn_void', name: 'Néant', icon: <div className="w-8 h-8 rounded bg-black border border-stone-800"/>, price: 400, currency: 'coins', type: 'banner', description: 'Silence absolu.', value: 'bg-black', rarity: 'common', requiresItemId: 'av_ninja' },

    // ROYAL
    { id: 'bn_throne', name: 'Salle du Trône', icon: <div className="w-8 h-8 rounded bg-red-900"/>, price: 2000, currency: 'coins', type: 'banner', description: 'Velours rouge.', value: 'bg-red-950 border-t-4 border-yellow-500', rarity: 'epic', minLevel: 20, requiresItemId: 'av_noble' },

    // PREMIUM / GEMS
    { id: 'bn_cosmos', name: 'Cosmos', icon: <div className="w-8 h-8 rounded bg-indigo-950"/>, price: 50, currency: 'gems', type: 'banner', description: 'Poussière d\'étoiles.', value: 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-gray-900 via-purple-900 to-violet-900', rarity: 'legendary' },
    { id: 'bn_gold', name: 'Lingot Pur', icon: <div className="w-8 h-8 rounded bg-yellow-400"/>, price: 100, currency: 'gems', type: 'banner', description: 'Opulence.', value: 'bg-gradient-to-r from-yellow-200 via-yellow-400 to-yellow-700', rarity: 'mythic' },
];

// --- HELPER COMPONENTS (MODERN BUTTON) ---

const ModernBuyButton: React.FC<{ 
    price: number; 
    currency: 'coins' | 'gems'; 
    label: string; 
    onClick: (e: React.MouseEvent) => void;
    disabled?: boolean;
}> = ({ price, currency, label, onClick, disabled }) => (
    <button 
        onClick={onClick}
        disabled={disabled}
        className={`w-full relative overflow-hidden rounded-xl font-black uppercase tracking-widest py-3 px-4 transition-all duration-300 group hover:scale-[1.02] active:scale-95 shadow-lg flex flex-row items-center justify-between gap-3 min-h-[50px]
        ${disabled ? 'bg-stone-800 cursor-not-allowed opacity-50 grayscale' : (currency === 'coins' 
            ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-amber-500/20 hover:shadow-amber-500/40' 
            : 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-pink-500/20 hover:shadow-pink-500/40')}
        `}
    >
        {/* Shine Effect */}
        {!disabled && <div className="absolute top-0 -inset-full h-full w-1/2 z-5 block transform -skew-x-12 bg-gradient-to-r from-transparent to-white opacity-20 group-hover:animate-shine" />}
        
        <span className="text-xs opacity-90 truncate font-bold relative z-10">{label}</span>
        <div className="flex items-center gap-1.5 bg-black/20 px-2 py-1 rounded-lg backdrop-blur-sm shrink-0 relative z-10">
            <span className="text-sm md:text-lg font-mono font-bold leading-none">{price}</span>
            {currency === 'coins' ? <Coins size={14} className="text-yellow-200" /> : <Sparkles size={14} className="text-pink-200" />}
        </div>
    </button>
);

// --- HELPER FUNCTIONS ---

const updateTree = (nodes: GoalNode[], targetId: string, action: 'toggle' | 'delete' | 'update' | 'addChild' | 'archive' | 'restore' | 'activateBoost' | 'moveSection', payload?: any): GoalNode[] => {
    return nodes.map(node => {
        const newNode = { ...node };

        if (newNode.id === targetId) {
            if (action === 'toggle') {
                const newCompleted = !newNode.completed;
                const toggleChildren = (n: GoalNode, state: boolean): GoalNode => ({
                    ...n,
                    completed: state,
                    progress: state ? 100 : 0,
                    children: n.children.map(c => toggleChildren(c, state))
                });
                
                if (newNode.children.length > 0) {
                     return toggleChildren(newNode, newCompleted);
                } else {
                     newNode.completed = newCompleted;
                     newNode.progress = newCompleted ? 100 : 0;
                     return newNode;
                }
            }
            if (action === 'update' && payload) return { ...newNode, ...payload };
            if (action === 'archive') return { ...newNode, isArchived: true };
            if (action === 'restore') return { ...newNode, isArchived: false };
            if (action === 'activateBoost') {
                return { ...newNode, boostActive: true, boostEndTime: Date.now() + 30 * 60 * 1000 }; 
            }
            if (action === 'moveSection' && payload) {
                return { ...newNode, sectionId: payload.sectionId };
            }
            if (action === 'addChild') {
                const newChild: GoalNode = {
                    id: `g_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
                    title: "Nouvelle Action",
                    completed: false,
                    progress: 0,
                    children: [],
                    type: newNode.type === 'quest' ? 'milestone' : 'task',
                    xpValue: newNode.type === 'quest' ? 50 : 20,
                    rarity: 'common'
                };
                newNode.children = [...newNode.children, newChild];
            }
        }

        if (newNode.children.length > 0) {
            let updatedChildren = updateTree(newNode.children, targetId, action, payload);
            if (action === 'delete') {
                updatedChildren = updatedChildren.filter(child => child.id !== targetId);
            }
            newNode.children = updatedChildren;
            const total = updatedChildren.length;
            const completedSum = updatedChildren.reduce((acc, c) => acc + c.progress, 0);
            newNode.progress = total > 0 ? Math.round(completedSum / total) : (newNode.completed ? 100 : 0);
            newNode.completed = newNode.progress === 100;
        }

        return newNode;
    }).filter(n => !(action === 'delete' && n.id === targetId)); 
};

// Check if target is a child of source to prevent circular drops
const isDescendant = (nodes: GoalNode[], sourceId: string, targetId: string): boolean => {
    const findNode = (list: GoalNode[], id: string): GoalNode | null => {
        for (const node of list) {
            if (node.id === id) return node;
            if (node.children) {
                const res = findNode(node.children, id);
                if (res) return res;
            }
        }
        return null;
    };

    const source = findNode(nodes, sourceId);
    if (!source) return false;

    // Check if targetId exists inside source's children tree
    const targetInSource = findNode(source.children, targetId);
    return !!targetInSource;
};

// Flatten goals to get list of potential targets
const getAllGoals = (nodes: GoalNode[]): GoalNode[] => {
    let list: GoalNode[] = [];
    nodes.forEach(node => {
        list.push(node);
        if (node.children && node.children.length > 0) {
            list = [...list, ...getAllGoals(node.children)];
        }
    });
    return list;
}

// Format duration milliseconds to MM:SS
const formatDuration = (ms: number): string => {
    if (ms < 0) ms = 0;
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

type SortOption = 'price_asc' | 'price_desc' | 'rarity_desc' | 'name_asc';
type FilterOption = 'all' | 'coins' | 'gems' | 'level';

// --- COMPONENTS ---

const Badge: React.FC<{ icon: React.ReactNode; value: number; label: string }> = ({ icon, value, label }) => (
    <div className="flex items-center gap-2 bg-stone-900/80 px-3 py-1.5 rounded-lg border border-stone-800 shadow-sm">
        {icon}
        <div>
            <span className="block text-sm font-bold text-white leading-none">{value}</span>
            <span className="text-[9px] font-bold text-stone-500">{label}</span>
        </div>
    </div>
);

const TabButton: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string }> = ({ active, onClick, icon, label }) => (
    <button
        onClick={() => { playSFX('click'); onClick(); }}
        className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold text-xs uppercase tracking-wider transition-all ${
            active 
            ? 'bg-white text-black shadow-lg shadow-white/10 scale-105' 
            : 'bg-stone-900 text-stone-500 hover:bg-stone-800 hover:text-stone-300'
        }`}
    >
        {icon}
        <span>{label}</span>
    </button>
);

// --- GRID ITEM COMPONENT ---
const GoalGridItem: React.FC<{ 
    goal: GoalNode; 
    onFight: (goal: GoalNode) => void;
}> = ({ goal, onFight }) => {
    const rarityColor = goal.rarity ? RARITY_STYLES[goal.rarity].split(' ')[0].replace('border-', 'ring-') : 'ring-stone-700';
    
    return (
        <div className="relative aspect-square rounded-2xl overflow-hidden border border-stone-800 group hover:scale-[1.02] transition-transform shadow-lg bg-stone-900">
             {/* Background Image */}
             <div className="absolute inset-0 bg-stone-900">
                 {goal.imageUrl ? (
                     <img src={goal.imageUrl} alt={goal.title} className="w-full h-full object-cover opacity-60 group-hover:opacity-40 transition-opacity" />
                 ) : (
                     <div className="w-full h-full bg-gradient-to-br from-indigo-900/40 to-stone-900 flex items-center justify-center">
                         <Target size={48} className="text-white/10" />
                     </div>
                 )}
                 <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent"></div>
             </div>

             {/* Content */}
             <div className="absolute inset-0 p-4 flex flex-col justify-end">
                 <div className="mb-auto flex justify-between items-start">
                     {goal.durationMinutes && (
                         <div className="bg-black/60 backdrop-blur text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1">
                             <Clock size={10} /> {goal.durationMinutes}m
                         </div>
                     )}
                     {goal.rarity && (
                         <div className={`text-[9px] font-bold px-2 py-1 rounded-full uppercase bg-black/60 backdrop-blur text-white border ${rarityColor.replace('ring-', 'border-')}`}>
                             {goal.rarity}
                         </div>
                     )}
                 </div>

                 <h3 className="text-lg font-black text-white leading-tight uppercase mb-1 drop-shadow-md line-clamp-2">
                     {goal.title}
                 </h3>
                 <div className="w-full bg-stone-800 h-1.5 rounded-full overflow-hidden mb-3">
                     <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${goal.progress}%` }}></div>
                 </div>

                 <button 
                     onClick={(e) => { e.stopPropagation(); onFight(goal); }}
                     className="w-full bg-red-600 hover:bg-red-500 text-white font-black uppercase text-xs py-2 rounded-lg shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-95"
                 >
                     <Swords size={14} /> Combattre
                 </button>
             </div>
        </div>
    );
};

// --- CALENDAR COMPONENT ---

const GoalsCalendar: React.FC<{
    goals: GoalNode[];
    onUpdateDate: (id: string, start: string, end: string) => void;
}> = ({ goals, onUpdateDate }) => {
    const [view, setView] = useState<'day' | 'week' | 'month' | 'year'>('month');
    const [currentDate, setCurrentDate] = useState(new Date());
    const [draggedGoal, setDraggedGoal] = useState<GoalNode | null>(null);
    const [resizingGoal, setResizingGoal] = useState<GoalNode | null>(null);

    const flatGoals = useMemo(() => {
        // Only goals with dates
        return getAllGoals(goals).filter(g => g.startDate || g.deadline);
    }, [goals]);

    // Calendar logic helpers
    const getDaysInMonth = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const days = [];
        
        // Padding for start of week (Monday start)
        let startPad = firstDay.getDay() - 1; 
        if (startPad === -1) startPad = 6;
        for (let i = 0; i < startPad; i++) days.push(null);
        
        for (let i = 1; i <= lastDay.getDate(); i++) {
            days.push(new Date(year, month, i));
        }
        return days;
    };

    const handleDrop = (targetDate: Date) => {
        if (draggedGoal) {
            // Move: Calculate difference and shift both dates
            const currentStart = new Date(draggedGoal.startDate || draggedGoal.deadline || new Date());
            const diffTime = targetDate.getTime() - currentStart.getTime();
            
            const newStart = new Date(currentStart.getTime() + diffTime).toISOString().split('T')[0];
            let newEnd = newStart;
            
            if (draggedGoal.deadline && draggedGoal.startDate) {
                const currentEnd = new Date(draggedGoal.deadline);
                newEnd = new Date(currentEnd.getTime() + diffTime).toISOString().split('T')[0];
            }

            onUpdateDate(draggedGoal.id, newStart, newEnd);
            setDraggedGoal(null);
            playSFX('click');
        }
    };

    const handleResizeDrop = (targetDate: Date) => {
        if (resizingGoal) {
            // Resize: Set new deadline
            const newDeadline = targetDate.toISOString().split('T')[0];
            // Ensure end >= start
            const start = resizingGoal.startDate || newDeadline;
            if (new Date(newDeadline) >= new Date(start)) {
                onUpdateDate(resizingGoal.id, start, newDeadline);
                playSFX('click');
            }
            setResizingGoal(null);
        }
    };

    // Render Logic per View
    const renderMonthView = () => {
        const days = getDaysInMonth(currentDate);
        return (
            <div className="grid grid-cols-7 gap-1">
                {['LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM', 'DIM'].map(d => (
                    <div key={d} className="text-center text-[10px] font-bold text-stone-500 py-2">{d}</div>
                ))}
                {days.map((d, i) => {
                    if (!d) return <div key={`pad-${i}`} className="bg-stone-900/30 rounded-lg min-h-[100px]"></div>;
                    
                    const dateStr = d.toISOString().split('T')[0];
                    const dayGoals = flatGoals.filter(g => {
                        const start = g.startDate || g.deadline;
                        const end = g.deadline || g.startDate;
                        return dateStr >= start! && dateStr <= end!;
                    });

                    return (
                        <div 
                            key={dateStr} 
                            className={`min-h-[100px] bg-stone-900/50 border border-stone-800 rounded-lg p-1 relative hover:bg-stone-800 transition-colors ${d.toDateString() === new Date().toDateString() ? 'ring-1 ring-emerald-500' : ''}`}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                if (resizingGoal) handleResizeDrop(d);
                                else handleDrop(d);
                            }}
                            onClick={(e) => {
                                // Create new goal on empty click
                                if (e.target === e.currentTarget) {
                                    // Could trigger create modal here with pre-filled date
                                    onUpdateDate('NEW_TEMP', dateStr, dateStr); // Placeholder signal
                                }
                            }}
                        >
                            <span className="text-xs font-bold text-stone-500 ml-1">{d.getDate()}</span>
                            <div className="space-y-1 mt-1">
                                {dayGoals.map(g => {
                                    const isStart = g.startDate === dateStr;
                                    const isEnd = (g.deadline || g.startDate) === dateStr;
                                    return (
                                        <div 
                                            key={g.id}
                                            draggable
                                            onDragStart={() => setDraggedGoal(g)}
                                            className={`text-[9px] p-1 rounded bg-indigo-900/80 border border-indigo-500/50 text-indigo-100 truncate cursor-grab active:cursor-grabbing relative group`}
                                            title={`${g.title} (${g.startTime ? g.startTime + '-' : ''}${g.endTime || ''})`}
                                        >
                                            {isStart && g.title}
                                            
                                            {/* Resize Handle on End Date */}
                                            {isEnd && (
                                                <div 
                                                    draggable
                                                    onDragStart={(e) => {
                                                        e.stopPropagation();
                                                        setResizingGoal(g);
                                                    }}
                                                    className="absolute right-0 top-0 bottom-0 w-2 hover:bg-white/20 cursor-ew-resize rounded-r"
                                                />
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    const renderWeekView = () => {
        // Get start of week
        const startOfWeek = new Date(currentDate);
        const day = startOfWeek.getDay();
        const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
        startOfWeek.setDate(diff);

        const weekDays = [];
        for (let i=0; i<7; i++) {
            const d = new Date(startOfWeek);
            d.setDate(startOfWeek.getDate() + i);
            weekDays.push(d);
        }

        return (
            <div className="grid grid-cols-7 gap-px bg-stone-800 h-[500px] overflow-y-auto rounded-xl border border-stone-800">
                {weekDays.map(d => {
                    const dateStr = d.toISOString().split('T')[0];
                    const dayGoals = flatGoals.filter(g => {
                        const start = g.startDate || g.deadline;
                        const end = g.deadline || g.startDate;
                        return dateStr >= start! && dateStr <= end!;
                    });

                    return (
                        <div 
                            key={dateStr} 
                            className="bg-stone-950 min-h-full flex flex-col p-2 border-r border-stone-800 last:border-0"
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                if (resizingGoal) handleResizeDrop(d);
                                else handleDrop(d);
                            }}
                        >
                            <div className="text-center mb-4 border-b border-stone-800 pb-2 sticky top-0 bg-stone-950 z-10">
                                <span className="block text-[10px] text-stone-500 font-bold uppercase">{d.toLocaleDateString('fr-FR', { weekday: 'short' })}</span>
                                <span className={`text-xl font-bold ${d.toDateString() === new Date().toDateString() ? 'text-emerald-500' : 'text-white'}`}>{d.getDate()}</span>
                            </div>
                            <div className="space-y-2 flex-1">
                                {dayGoals.map(g => (
                                    <div 
                                        key={g.id}
                                        draggable
                                        onDragStart={() => setDraggedGoal(g)}
                                        className="p-2 rounded bg-indigo-900/60 border-l-4 border-indigo-500 text-xs font-bold text-indigo-100 relative group cursor-grab"
                                    >
                                        <div className="line-clamp-2">{g.title}</div>
                                        {g.startTime && <div className="text-[9px] text-indigo-300 mt-1">{g.startTime}</div>}
                                        
                                        {/* Resize Handle (Bottom) for Week View could imply duration if vertical, but here horizontal logic prevails for dates */}
                                        {(g.deadline || g.startDate) === dateStr && (
                                            <div 
                                                draggable
                                                onDragStart={(e) => {
                                                    e.stopPropagation();
                                                    setResizingGoal(g);
                                                }}
                                                className="absolute right-0 top-0 bottom-0 w-3 hover:bg-white/20 cursor-ew-resize flex items-center justify-center"
                                            >
                                                <GripVertical size={8} className="opacity-0 group-hover:opacity-100"/>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    const renderYearView = () => {
        const months = Array.from({length: 12}, (_, i) => new Date(currentDate.getFullYear(), i, 1));
        return (
            <div className="grid grid-cols-4 gap-4">
                {months.map(m => {
                    const monthKey = m.getMonth();
                    // Heatmap style: Count goals per month
                    const monthGoals = flatGoals.filter(g => {
                        const start = new Date(g.startDate || g.deadline!);
                        return start.getMonth() === monthKey && start.getFullYear() === currentDate.getFullYear();
                    });
                    
                    return (
                        <div key={monthKey} className="bg-stone-900 border border-stone-800 rounded-xl p-3 hover:border-stone-600 transition-colors cursor-pointer" onClick={() => { setCurrentDate(m); setView('month'); }}>
                            <h4 className="text-xs font-bold text-stone-400 uppercase mb-2">{m.toLocaleDateString('fr-FR', { month: 'long' })}</h4>
                            <div className="grid grid-cols-7 gap-0.5">
                                {Array.from({length: new Date(m.getFullYear(), m.getMonth()+1, 0).getDate()}).map((_, d) => {
                                    const dayDate = new Date(m.getFullYear(), m.getMonth(), d+1).toISOString().split('T')[0];
                                    const hasGoal = monthGoals.some(g => (g.startDate || g.deadline) === dayDate);
                                    return (
                                        <div key={d} className={`w-1.5 h-1.5 rounded-full ${hasGoal ? 'bg-emerald-500' : 'bg-stone-800'}`}></div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <div className="space-y-4 animate-in fade-in">
            {/* Calendar Controls */}
            <div className="flex justify-between items-center bg-stone-900 p-2 rounded-xl border border-stone-800">
                <div className="flex items-center gap-2">
                    <button onClick={() => { const d = new Date(currentDate); view === 'year' ? d.setFullYear(d.getFullYear()-1) : d.setMonth(d.getMonth()-1); setCurrentDate(d); }} className="p-2 hover:bg-stone-800 rounded-lg text-stone-400"><ChevronLeft size={16}/></button>
                    <span className="font-bold text-white w-32 text-center">
                        {view === 'year' ? currentDate.getFullYear() : currentDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                    </span>
                    <button onClick={() => { const d = new Date(currentDate); view === 'year' ? d.setFullYear(d.getFullYear()+1) : d.setMonth(d.getMonth()+1); setCurrentDate(d); }} className="p-2 hover:bg-stone-800 rounded-lg text-stone-400"><ChevronRight size={16}/></button>
                </div>
                
                <div className="flex bg-stone-950 p-1 rounded-lg">
                    {(['day', 'week', 'month', 'year'] as const).map(v => (
                        <button 
                            key={v}
                            onClick={() => setView(v)}
                            className={`px-3 py-1 text-xs font-bold uppercase rounded ${view === v ? 'bg-emerald-600 text-white' : 'text-stone-500 hover:text-white'}`}
                        >
                            {v}
                        </button>
                    ))}
                </div>
            </div>

            {/* View Render */}
            <div className="min-h-[400px]">
                {view === 'month' && renderMonthView()}
                {view === 'week' && renderWeekView()}
                {view === 'year' && renderYearView()}
                {view === 'day' && (
                    <div className="bg-stone-900 border border-stone-800 rounded-xl p-4 text-center text-stone-500 italic">
                        Vue détaillée journalière (Timeline) disponible prochainement. Utilisez la vue Semaine pour l'instant.
                    </div>
                )}
            </div>
            
            <p className="text-[10px] text-stone-500 text-center flex items-center justify-center gap-2">
                <Info size={12} /> Glissez-déposez pour déplacer • Tirez le bord droit pour étendre la durée
            </p>
        </div>
    );
};

// Arena Map Component
const ArenaMap: React.FC<{ 
    world: World; 
    currentTrophies: number;
    onArenaClick: (arena: ArenaTier) => void;
}> = ({ world, currentTrophies, onArenaClick }) => {
    const containerRef = useRef<HTMLDivElement>(null);

    // Map generation logic
    const arenas = world.arenas;
    const nodes = useMemo(() => {
        return arenas.map((arena, index) => {
            // Calculate sinusoidal position
            // x varies from 20% to 80%
            const yProgress = index / (arenas.length - 1 || 1);
            const x = 50 + 30 * Math.sin(index * 2.5); 
            const y = 90 - (yProgress * 80); // Bottom to top
            
            const isLocked = currentTrophies < arena.minTrophies;
            const isCompleted = currentTrophies >= arena.maxTrophies;
            const isCurrent = !isLocked && !isCompleted;

            return { ...arena, x, y, isLocked, isCompleted, isCurrent };
        });
    }, [arenas, currentTrophies]);

    // Path string generation
    const pathD = useMemo(() => {
        if (nodes.length < 2) return "";
        let d = `M ${nodes[0].x} ${nodes[0].y}`;
        for (let i = 1; i < nodes.length; i++) {
            const prev = nodes[i - 1];
            const curr = nodes[i];
            // Curved path using cubic bezier
            const cpY = (prev.y + curr.y) / 2;
            d += ` C ${prev.x} ${cpY}, ${curr.x} ${cpY}, ${curr.x} ${curr.y}`;
        }
        return d;
    }, [nodes]);

    // Background Gradient Logic - ULTRA REALISTIC GRADIENTS
    const getBackgroundStyle = (worldId: string) => {
        switch(worldId) {
            case 'world_1': return "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-900 via-stone-900 to-stone-950"; // Training - Night Sky/Camp
            case 'world_2': return "bg-[conic-gradient(at_top_right,_var(--tw-gradient-stops))] from-emerald-900 via-green-950 to-black"; // Nature - Deep Forest
            case 'world_3': return "bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-800 via-slate-950 to-black"; // Industrial - Factory
            case 'world_4': return "bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-amber-900 via-red-950 to-black"; // Royal - Throne Room
            case 'world_5': return "bg-[conic-gradient(from_180deg_at_50%_50%,_var(--tw-gradient-stops))] from-indigo-900 via-purple-900 to-black"; // Cyber - Neon
            case 'world_6': return "bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-fuchsia-900 via-purple-950 to-black"; // Void
            default: return "bg-stone-950";
        }
    };

    const pathColor = world.color === 'emerald' ? '#10b981' : world.color === 'yellow' ? '#fbbf24' : world.color === 'violet' ? '#a78bfa' : '#a8a29e';

    return (
        <div ref={containerRef} className={`relative w-full h-[600px] rounded-3xl overflow-hidden border-4 border-stone-800 shadow-[inset_0_0_50px_rgba(0,0,0,0.8)] ${getBackgroundStyle(world.id)}`}>
            
            {/* Ambient Overlay for texture */}
            <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'url("https://www.transparenttextures.com/patterns/carbon-fibre.png")' }}></div>
            
            {/* Vignette */}
            <div className="absolute inset-0 bg-[radial-gradient(circle,_transparent_50%,_rgba(0,0,0,0.8)_100%)] pointer-events-none"></div>

            {/* SVG Path Layer */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none z-0" preserveAspectRatio="none" viewBox="0 0 100 100">
                <defs>
                    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="2" result="blur" />
                        <feComposite in="SourceGraphic" in2="blur" operator="over" />
                    </filter>
                </defs>
                {/* Base Path Shadow/Track */}
                <path 
                    d={pathD} 
                    stroke="#000" 
                    strokeWidth="6" 
                    strokeLinecap="round" 
                    opacity="0.5"
                    fill="none" 
                />
                {/* Main Path */}
                <path 
                    d={pathD} 
                    stroke={pathColor} 
                    strokeWidth="2.5" 
                    strokeLinecap="round" 
                    fill="none"
                    opacity="0.4"
                />
                {/* Active Path Glow (Animated) */}
                <path 
                    d={pathD} 
                    stroke={pathColor} 
                    strokeWidth="1.5" 
                    strokeLinecap="round" 
                    strokeDasharray="4 6" 
                    fill="none" 
                    filter="url(#glow)" 
                    className="animate-pulse opacity-80"
                />
            </svg>

            {/* Nodes Layer */}
            {nodes.map((node) => (
                <div 
                    key={node.id}
                    onClick={() => onArenaClick(node)}
                    className={`absolute transform -translate-x-1/2 -translate-y-1/2 z-10 transition-all duration-300 cursor-pointer group`}
                    style={{ left: `${node.x}%`, top: `${node.y}%` }}
                >
                    {/* Floating Island Effect */}
                    <div className={`relative ${node.isCurrent ? 'scale-110' : node.isLocked ? 'scale-90 opacity-80' : 'scale-100'}`}>
                        
                        {/* Shadow underneath */}
                        <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-16 h-4 bg-black/60 blur-md rounded-[100%] transform skew-x-12"></div>

                        {/* Node Body (3D Box look) */}
                        <div className={`
                            relative w-20 h-20 rounded-2xl flex items-center justify-center 
                            border-t border-white/20 
                            shadow-xl transition-transform active:translate-y-1 active:shadow-sm
                            ${node.isLocked 
                                ? 'bg-stone-900 border-b-4 border-stone-950 text-stone-600' 
                                : `bg-gradient-to-br ${node.visualBg} border-b-4 border-black/50 text-white`
                            }
                            ${node.isCurrent ? 'animate-bounce-slow ring-4 ring-white/20' : ''}
                        `}>
                            {/* Inner Highlight */}
                            <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/10 to-transparent pointer-events-none"></div>

                            {/* Icon */}
                            <div className={`transform transition-transform group-hover:scale-110 ${node.isCurrent ? 'drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]' : ''}`}>
                                {node.isLocked ? <Lock size={28} /> : getIcon(node.iconName)}
                            </div>

                            {/* Status Badge */}
                            <div className={`
                                absolute -top-3 -right-3 text-[10px] font-black px-2 py-0.5 rounded-full border shadow-md flex items-center gap-1
                                ${node.isLocked 
                                    ? 'bg-stone-800 border-stone-600 text-stone-400' 
                                    : 'bg-stone-900 border-stone-700 text-stone-200'
                                }
                            `}>
                                <Trophy size={10} className={node.isLocked ? 'text-stone-500' : 'text-yellow-500'} /> 
                                {node.minTrophies}
                            </div>

                            {/* Label Tooltip (Always visible for current, hover for others) */}
                            <div className={`
                                absolute top-full mt-3 bg-black/90 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1.5 rounded-lg border border-white/10 whitespace-nowrap shadow-lg z-20
                                ${node.isCurrent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all'}
                            `}>
                                {node.name}
                                {/* Small Triangle */}
                                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-black/90 rotate-45 border-l border-t border-white/10"></div>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

// Icon mapper helper
const getIcon = (name: string) => {
    switch(name) {
        case 'Target': return <Target size={32} className="text-stone-300" />;
        case 'Home': return <Home size={32} className="text-amber-400" />;
        case 'TreeDeciduous': return <Info size={32} className="text-emerald-400" />; // using Info as Tree placeholder if not imported
        case 'Leaf': return <Info size={32} className="text-lime-400" />;
        case 'Factory': return <Briefcase size={32} className="text-orange-400" />;
        case 'FlaskConical': return <FlaskConical size={32} className="text-cyan-400" />;
        case 'Crown': return <Crown size={32} className="text-yellow-400" />;
        case 'Gem': return <Coins size={32} className="text-red-400" />;
        case 'Zap': return <Zap size={32} className="text-fuchsia-400" />;
        case 'Rocket': return <Star size={32} className="text-indigo-400" />;
        case 'Sparkles': return <Sparkles size={32} className="text-purple-400" />;
        case 'Trophy': return <Trophy size={32} className="text-rose-400" />;
        default: return <Map size={32} className="text-white" />;
    }
}

const GoalNodeItem: React.FC<{ 
    node: GoalNode; 
    depth: number; 
    onAction: (id: string, action: string, payload?: any) => void;
    onDragStart: (e: React.DragEvent, node: GoalNode) => void;
    onDragEnd: () => void;
    onMove: (sourceId: string, targetId: string) => void;
}> = ({ node, depth, onAction, onDragStart, onDragEnd, onMove }) => {
    const [expanded, setExpanded] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [editTitle, setEditTitle] = useState(node.title);
    
    // Date editing states
    const [editStartDate, setEditStartDate] = useState(node.startDate || '');
    const [editEndDate, setEditEndDate] = useState(node.deadline || '');
    const [editStartTime, setEditStartTime] = useState(node.startTime || '');
    const [editEndTime, setEditEndTime] = useState(node.endTime || '');
    const [editDuration, setEditDuration] = useState(node.durationMinutes || 30);

    const [isDragOver, setIsDragOver] = useState(false);

    const hasChildren = node.children && node.children.length > 0;
    const isQuest = node.type === 'quest';
    
    const handleToggle = () => onAction(node.id, 'toggle');
    const handleAdd = () => onAction(node.id, 'addChild');
    
    // UPDATE: Delete now archives without confirm to make it snappy as requested
    const handleDelete = () => {
        onAction(node.id, 'archive');
    };
    
    const handleSaveEdit = () => { 
        onAction(node.id, 'update', { 
            title: editTitle,
            startDate: editStartDate,
            deadline: editEndDate,
            startTime: editStartTime,
            endTime: editEndTime,
            durationMinutes: editDuration
        }); 
        setIsEditing(false); 
    };
    const handleBoost = () => onAction(node.id, 'activateBoost');

    // Drag Drop Handlers for Tree Reorg
    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isDragOver) setIsDragOver(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
        const sourceData = e.dataTransfer.getData('text/plain');
        if (sourceData) {
            try {
                const sourceNode = JSON.parse(sourceData);
                if (sourceNode.id !== node.id) {
                    onMove(sourceNode.id, node.id);
                }
            } catch (err) {
                console.error("Drop Error", err);
            }
        }
    };

    // Rarity Border
    // Added safety check for rarity
    const rarityClass = (node.rarity && RARITY_STYLES[node.rarity]) ? RARITY_STYLES[node.rarity] : RARITY_STYLES['common'];
    
    // Progress Color
    const progressColor = node.progress === 100 ? 'bg-emerald-500' : 'bg-indigo-500';

    return (
        <div 
            className={`relative mb-2 select-none transition-all duration-300 ${depth > 0 ? 'ml-6' : ''}`}
            draggable
            onDragStart={(e) => { e.stopPropagation(); onDragStart(e, node); }}
            onDragEnd={onDragEnd}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            <div className={`
                relative p-3 rounded-xl border flex flex-col gap-2 bg-stone-900/60 backdrop-blur-sm
                ${node.completed ? 'border-emerald-500/30 opacity-60' : 'border-stone-800 hover:border-stone-600'}
                ${isDragOver ? 'border-emerald-400 bg-emerald-900/40 ring-2 ring-emerald-500/50 scale-[1.02]' : ''}
                ${node.boostActive ? 'shadow-[0_0_15px_rgba(249,115,22,0.4)] border-orange-500' : ''}
                transition-all group
            `}>
                <div className="flex items-center gap-3 w-full">
                    {/* Drag Handle */}
                    <div className="cursor-grab active:cursor-grabbing text-stone-600 hover:text-stone-400">
                        <GripVertical size={14}/>
                    </div>

                    {/* Expand Toggle */}
                    <button 
                        onClick={() => setExpanded(!expanded)}
                        className={`p-1 rounded hover:bg-stone-800 transition-colors ${hasChildren ? 'text-stone-400' : 'text-stone-700 pointer-events-none'}`}
                    >
                        {hasChildren ? (expanded ? <ChevronDown size={16}/> : <ChevronRight size={16}/>) : <Circle size={6} className="fill-current"/>}
                    </button>

                    {/* Checkbox / Status */}
                    <button onClick={handleToggle} className={`
                        w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all
                        ${node.completed ? 'bg-emerald-500 border-emerald-500' : 'border-stone-600 hover:border-emerald-500'}
                    `}>
                        {node.completed && <Check size={14} className="text-black stroke-[3]"/>}
                    </button>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            {isEditing ? (
                                <input 
                                    value={editTitle} 
                                    onChange={(e) => setEditTitle(e.target.value)}
                                    // Removed onBlur to allow clicking dates without closing
                                    onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit()}
                                    className="bg-stone-950 text-white px-2 py-0.5 rounded border border-indigo-500 outline-none w-full"
                                    autoFocus
                                />
                            ) : (
                                <span className={`font-bold truncate ${node.completed ? 'line-through text-stone-500' : 'text-stone-200'}`}>
                                    {node.title}
                                </span>
                            )}
                            
                            {/* Rarity Badge */}
                            {node.rarity && node.rarity !== 'common' && (
                                <span className={`text-[9px] uppercase font-bold px-1.5 rounded border ${(RARITY_STYLES[node.rarity] || RARITY_STYLES['common']).replace('shadow-', '').replace('bg-gradient-to-br', 'bg-black')}`}>
                                    {node.rarity}
                                </span>
                            )}

                            {/* Duration Badge */}
                            {node.durationMinutes && (
                                <span className="text-[10px] bg-stone-800 text-stone-400 px-1.5 py-0.5 rounded font-mono border border-stone-700">
                                    {node.durationMinutes}m
                                </span>
                            )}

                            {/* XP Badge */}
                            <span className="text-[10px] text-stone-500 font-mono">+{node.xpValue} XP</span>

                            {/* Boost Indicator */}
                            {node.boostActive && (
                                <span className="text-[10px] text-orange-400 font-bold flex items-center gap-1 animate-pulse">
                                    <Flame size={10}/> x2
                                </span>
                            )}
                        </div>

                        {/* Date Display (Read Only) */}
                        {(!isEditing && (node.startDate || node.deadline)) && (
                            <div className="flex items-center gap-2 mt-1 text-[10px] text-stone-500 font-mono">
                                <Calendar size={10} />
                                {node.startDate && <span>{new Date(node.startDate).toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'})}</span>}
                                {(node.startDate && node.deadline) && <span> - </span>}
                                {node.deadline && <span>{new Date(node.deadline).toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'})}</span>}
                                {node.startTime && <span className="ml-1 text-stone-600">({node.startTime})</span>}
                            </div>
                        )}

                        {/* Progress Bar (Quest/Milestone) */}
                        {(hasChildren || isQuest) && (
                            <div className="h-1.5 w-full bg-stone-800 rounded-full mt-1.5 overflow-hidden">
                                <div 
                                    className={`h-full ${progressColor} transition-all duration-500`} 
                                    style={{ width: `${node.progress}%` }}
                                ></div>
                            </div>
                        )}
                    </div>

                    {/* Actions (Hover) */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {!node.completed && !node.boostActive && !hasChildren && (
                            <button onClick={handleBoost} className="p-1.5 text-stone-500 hover:text-orange-400 hover:bg-orange-900/20 rounded" title="Booster (x2 XP)">
                                <Zap size={14}/>
                            </button>
                        )}
                        <button onClick={() => setIsEditing(!isEditing)} className="p-1.5 text-stone-500 hover:text-blue-400 hover:bg-blue-900/20 rounded">
                            <Edit2 size={14}/>
                        </button>
                        <button onClick={handleAdd} className="p-1.5 text-stone-500 hover:text-emerald-400 hover:bg-emerald-900/20 rounded">
                            <Plus size={14}/>
                        </button>
                        {/* Trash acts as Archive now */}
                        <button onClick={handleDelete} className="p-1.5 text-stone-500 hover:text-red-400 hover:bg-red-900/20 rounded" title="Archiver">
                            <Trash2 size={14}/>
                        </button>
                    </div>
                </div>

                {/* Edit Mode - Date Inputs */}
                {isEditing && (
                    <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-stone-800 animate-in slide-in-from-top-2">
                        <div>
                            <label className="text-[10px] uppercase text-stone-500 font-bold block mb-1">Début</label>
                            <div className="flex gap-1">
                                <input type="date" value={editStartDate} onChange={e => setEditStartDate(e.target.value)} className="bg-stone-950 text-white text-xs p-1.5 rounded border border-stone-700 w-full" />
                                <input type="time" value={editStartTime} onChange={e => setEditStartTime(e.target.value)} className="bg-stone-950 text-white text-xs p-1.5 rounded border border-stone-700 w-16" />
                            </div>
                        </div>
                        <div>
                            <label className="text-[10px] uppercase text-stone-500 font-bold block mb-1">Deadline</label>
                            <div className="flex gap-1">
                                <input type="date" value={editEndDate} onChange={e => setEditEndDate(e.target.value)} className="bg-stone-950 text-white text-xs p-1.5 rounded border border-stone-700 w-full" />
                                <input type="time" value={editEndTime} onChange={e => setEditEndTime(e.target.value)} className="bg-stone-950 text-white text-xs p-1.5 rounded border border-stone-700 w-16" />
                            </div>
                        </div>
                         <div className="col-span-2">
                            <label className="text-[10px] uppercase text-stone-500 font-bold block mb-1">Durée Estimée (Min)</label>
                            <div className="flex gap-2">
                                {[30, 60, 90, 120].map(m => (
                                    <button 
                                        key={m} 
                                        onClick={() => setEditDuration(m)}
                                        className={`px-3 py-1 rounded text-xs font-bold ${editDuration === m ? 'bg-indigo-600 text-white' : 'bg-stone-800 text-stone-400'}`}
                                    >
                                        {m}m
                                    </button>
                                ))}
                                <input 
                                    type="number" 
                                    value={editDuration} 
                                    onChange={e => setEditDuration(parseInt(e.target.value))} 
                                    className="bg-stone-950 text-white text-xs p-1.5 rounded border border-stone-700 w-20 text-center"
                                />
                            </div>
                        </div>
                        <div className="col-span-2 flex justify-end mt-2">
                            <button onClick={handleSaveEdit} className="bg-emerald-600 text-white text-xs px-3 py-1.5 rounded hover:bg-emerald-500 font-bold">Enregistrer</button>
                        </div>
                    </div>
                )}
            </div>

            {/* Children Recursion - FILTER ARCHIVED */}
            {hasChildren && expanded && (
                <div className="border-l border-stone-800 ml-5 pl-1">
                    {node.children
                        .filter(child => !child.isArchived) // IMPORTANT: Do not render archived children in active view
                        .map(child => (
                        <GoalNodeItem 
                            key={child.id} 
                            node={child} 
                            depth={depth + 1} 
                            onAction={onAction}
                            onDragStart={onDragStart}
                            onDragEnd={onDragEnd}
                            onMove={onMove}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

const GoalsView: React.FC<GoalsViewProps> = ({ user, onGoToProfile, onBattleStatusChange }) => {
    const [goals, setGoals] = useState<GoalNode[]>([]);
    const [sections, setSections] = useState<Section[]>([]);
    
    // UI States
    const [viewMode, setViewMode] = useState<'active' | 'archive' | 'shop' | 'chests' | 'avatars' | 'potions' | 'banners' | 'arena'>('arena');
    // Visualization Mode for Active Goals
    const [visualizationMode, setVisualizationMode] = useState<'list' | 'calendar' | 'grid'>('list');

    const [draggedNode, setDraggedNode] = useState<GoalNode | null>(null);
    const [dropZoneActive, setDropZoneActive] = useState(false);
    const [sortBy, setSortBy] = useState<SortOption>('price_asc');
    const [filterBy, setFilterBy] = useState<FilterOption>('all');
    
    // AI & Purchase States
    const [prompt, setPrompt] = useState("");
    const [isGenerating, setIsGenerating] = useState(false);
    const [purchasedItem, setPurchasedItem] = useState<ShopItem | null>(null);
    const [chestImages, setChestImages] = useState<Record<string, string>>({});
    const [loadingImageId, setLoadingImageId] = useState<string | null>(null);
    const [openingChest, setOpeningChest] = useState<ChestType | null>(null);
    const [chestState, setChestState] = useState<'spinning' | 'opening'>('spinning');
    const [lootResult, setLootResult] = useState<LootResult | null>(null);

    // Section Editing State
    const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
    const [sectionTitleEdit, setSectionTitleEdit] = useState("");
    const [showColorPalette, setShowColorPalette] = useState<string | null>(null);

    // ARENA STATES V2
    const [arenaStats, setArenaStats] = useState<ArenaStats>({
        trophies: 0,
        bestTrophies: 0,
        currentWinStreak: 0,
        shieldCharges: 3, // Start protected
        seasonEndDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        history: []
    });
    const [showBattleModal, setShowBattleModal] = useState(false);
    const [activeBattle, setActiveBattle] = useState<ActiveBattle | null>(null);
    const [battleTimeLeft, setBattleTimeLeft] = useState(0);
    const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
    const [newBattleGoalTitle, setNewBattleGoalTitle] = useState("");
    
    // Arena V2 specific UI states
    const [selectedWorldId, setSelectedWorldId] = useState<string>('world_1');
    const [selectedArenaDetail, setSelectedArenaDetail] = useState<ArenaTier | null>(null);
    const [showArenaSheet, setShowArenaSheet] = useState(false);

    // Gamification
    const [profile, setProfile] = useState<GamificationProfile>({
        coins: 100, gems: 5, streak: 1, lastLogin: new Date().toISOString().split('T')[0],
        inventory: [], avatar: '👤', banner: 'bg-stone-900', unlockedBadges: [], battlePassXp: 0, activePotions: []
    });

    // --- FIX: Define currentLevel ---
    const currentLevel = Math.floor(profile.battlePassXp / XP_PER_LEVEL) + 1;
    const currentLevelXp = profile.battlePassXp % XP_PER_LEVEL;

    // LOAD GOALS & SECTIONS
    useEffect(() => {
        const loadData = () => {
            const savedGoals = localStorage.getItem(`goals_${user.id}`);
            const savedSections = localStorage.getItem(`sections_${user.id}`);
            
            if (savedGoals) setGoals(JSON.parse(savedGoals));
            
            if (savedSections) {
                setSections(JSON.parse(savedSections));
            } else {
                // Initialize defaults
                setSections(DEFAULT_SECTIONS);
                localStorage.setItem(`sections_${user.id}`, JSON.stringify(DEFAULT_SECTIONS));
            }
        };

        loadData(); // Initial load
        window.addEventListener('goalsUpdated', loadData);
        return () => window.removeEventListener('goalsUpdated', loadData);
    }, [user.id]);

    // Computed: All Archived Nodes (Flattened for Archive View)
    const allArchivedGoals = useMemo(() => {
        const traverse = (nodes: GoalNode[]): GoalNode[] => {
            let acc: GoalNode[] = [];
            for (const node of nodes) {
                if (node.isArchived) {
                    acc.push(node);
                }
                if (node.children && node.children.length > 0) {
                    acc = [...acc, ...traverse(node.children)];
                }
            }
            return acc;
        };
        return traverse(goals);
    }, [goals]);

    // CHEAT CODE (COCO)
    useEffect(() => {
        const keysPressed: string[] = [];
        const cheatCode = 'coco';

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
            
            keysPressed.push(e.key.toLowerCase());
            if (keysPressed.length > 4) keysPressed.shift();

            if (keysPressed.join('') === cheatCode) {
                const newCoins = window.prompt("CHEAT MODE: Entrez le montant d'OR souhaité:", profile.coins.toString());
                if (newCoins !== null) {
                    const newGems = window.prompt("CHEAT MODE: Entrez le montant de GEMMES souhaité:", profile.gems.toString());
                    if (newGems !== null) {
                         const updated = { 
                             ...profile, 
                             coins: parseInt(newCoins) || profile.coins, 
                             gems: parseInt(newGems) || profile.gems 
                         };
                         setProfile(updated);
                         saveProfile(updated);
                         alert("✨ Richesses mises à jour !");
                    }
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [profile]);
    
    // Persistence (Profile, Arena, Images)
    useEffect(() => {
        const savedProfile = localStorage.getItem(`gamification_profile_${user.id}`);
        if (savedProfile) {
            const parsed = JSON.parse(savedProfile);
            if (!parsed.activePotions) parsed.activePotions = [];
            setProfile(parsed);
        }

        const savedArena = localStorage.getItem(`arena_stats_${user.id}`);
        if (savedArena) {
            setArenaStats(JSON.parse(savedArena));
        }

        const savedImages = localStorage.getItem(`chest_images_${user.id}`);
        if (savedImages) {
            setChestImages(JSON.parse(savedImages));
        }
    }, [user.id]);

    // Cleanup expired potions
    useEffect(() => {
        const interval = setInterval(() => {
            if (profile.activePotions.length > 0) {
                const now = Date.now();
                const validPotions = profile.activePotions.filter(p => p.endTime > now);
                if (validPotions.length !== profile.activePotions.length) {
                    saveProfile({ ...profile, activePotions: validPotions });
                }
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [profile]);

    // Battle Timer
    useEffect(() => {
        let interval: any;
        if (activeBattle && activeBattle.status === 'fighting') {
            interval = setInterval(() => {
                const remaining = activeBattle.endTime - Date.now();
                setBattleTimeLeft(Math.max(0, remaining));
                
                if (remaining <= 0) {
                    setActiveBattle(prev => prev ? { ...prev, status: 'finished' } : null);
                    playSFX('levelUp'); // Or alarm sound
                }
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [activeBattle]);

    // Sync current world tab with trophies
    useEffect(() => {
        const world = GAME_WORLDS.find(w => arenaStats.trophies >= w.minTrophies && arenaStats.trophies <= w.maxTrophies) || GAME_WORLDS[GAME_WORLDS.length - 1];
        if (world) setSelectedWorldId(world.id);
    }, [arenaStats.trophies]);

    const saveGoals = (newGoals: GoalNode[]) => {
        setGoals(newGoals);
        localStorage.setItem(`goals_${user.id}`, JSON.stringify(newGoals));
    };

    const saveSections = (newSections: Section[]) => {
        setSections(newSections);
        localStorage.setItem(`sections_${user.id}`, JSON.stringify(newSections));
    };

    const saveProfile = (newP: GamificationProfile) => {
        setProfile(newP);
        localStorage.setItem(`gamification_profile_${user.id}`, JSON.stringify(newP));
    };

    const saveArenaStats = (newStats: ArenaStats) => {
        setArenaStats(newStats);
        localStorage.setItem(`arena_stats_${user.id}`, JSON.stringify(newStats));
    }

    // --- SECTION MANAGEMENT ---
    const handleAddSection = () => {
        const newSection: Section = {
            id: `sec_${Date.now()}`,
            title: 'Nouvelle Section',
            color: '#78716c'
        };
        saveSections([...sections, newSection]);
    };

    const handleUpdateSection = (id: string, updates: Partial<Section>) => {
        const updated = sections.map(s => s.id === id ? { ...s, ...updates } : s);
        saveSections(updated);
        setEditingSectionId(null);
        setShowColorPalette(null);
    };

    const handleDeleteSection = (id: string) => {
        if (confirm("Supprimer cette section ? Les objectifs seront conservés dans 'Sans Section'.")) {
            // Update goals to remove sectionId
            const updatedGoals = goals.map(g => {
                if (g.sectionId === id) {
                    // Remove section association (move to 'Sans Section')
                    const { sectionId, ...rest } = g;
                    return rest;
                }
                return g;
            });
            saveGoals(updatedGoals);
            saveSections(sections.filter(s => s.id !== id));
        }
    };

    const handleCreateGoalInSection = (sectionId?: string) => {
        const newGoal: GoalNode = {
            id: `g_${Date.now()}`,
            title: "Nouvel Objectif",
            completed: false,
            progress: 0,
            type: 'quest',
            xpValue: 50,
            rarity: 'common',
            children: [],
            sectionId: sectionId,
            startDate: new Date().toISOString().split('T')[0],
            durationMinutes: 30
        };
        saveGoals([...goals, newGoal]);
        playSFX('click');
    };

    // --- GOAL ACTIONS ---
    const handleNodeAction = (id: string, action: string, payload?: any) => {
        if (id === 'NEW_TEMP' && action === 'update') {
            // Special case for calendar creation
            const newGoal: GoalNode = {
                id: `g_cal_${Date.now()}`,
                title: "Nouvel Objectif Calendrier",
                completed: false,
                progress: 0,
                type: 'task',
                xpValue: 20,
                rarity: 'common',
                children: [],
                startDate: payload.startDate,
                deadline: payload.deadline,
                durationMinutes: 60
            };
            saveGoals([...goals, newGoal]);
            playSFX('click');
            return;
        }

        if (action === 'toggle') {
            const findNode = (nodes: GoalNode[]): GoalNode | null => {
                for (const n of nodes) {
                    if (n.id === id) return n;
                    if (n.children) { const f = findNode(n.children); if(f) return f; }
                }
                return null;
            };
            const node = findNode(goals);
            if (node && !node.completed) {
                playSFX('success'); 
                let xpGain = node.xpValue;
                
                if (node.boostActive && node.boostEndTime && node.boostEndTime > Date.now()) xpGain *= 2; 

                const now = Date.now();
                const potionMultiplier = profile.activePotions
                    .filter(p => p.endTime > now)
                    .reduce((acc, p) => acc * p.multiplier, 1);
                
                if (potionMultiplier > 1) xpGain = Math.round(xpGain * potionMultiplier);

                saveProfile({ 
                    ...profile, 
                    battlePassXp: profile.battlePassXp + xpGain, 
                    coins: profile.coins + 10 
                });
            }
        }
        
        const newGoals = updateTree(goals, id, action as any, payload);
        saveGoals(newGoals);
    };

    const handleMoveNode = (sourceId: string, targetId: string) => {
        if (sourceId === targetId) return;
        if (isDescendant(goals, sourceId, targetId)) {
            alert("Action impossible : vous ne pouvez pas déplacer un objectif à l'intérieur de lui-même.");
            return;
        }

        let newTree = JSON.parse(JSON.stringify(goals)) as GoalNode[];
        let movedNode: GoalNode | null = null;

        const removeNode = (list: GoalNode[]): GoalNode[] => {
            const filtered: GoalNode[] = [];
            for (const node of list) {
                if (node.id === sourceId) {
                    movedNode = node; 
                } else {
                    if (node.children) {
                        node.children = removeNode(node.children);
                    }
                    filtered.push(node);
                }
            }
            return filtered;
        };

        newTree = removeNode(newTree);

        if (!movedNode) return; 

        const addNode = (list: GoalNode[]) => {
            for (const node of list) {
                if (node.id === targetId) {
                    node.children = [...node.children, movedNode!];
                    return true;
                }
                if (node.children) {
                    if (addNode(node.children)) return true;
                }
            }
            return false;
        };

        const added = addNode(newTree);
        if (added) saveGoals(newTree);
        else alert("Impossible de déplacer l'élément.");
    };

    // Handle Drop on Section Header (to change section)
    const handleDropOnSection = (e: React.DragEvent, sectionId: string | undefined) => {
        e.preventDefault();
        const sourceData = e.dataTransfer.getData('text/plain');
        if (sourceData) {
            try {
                const sourceNode = JSON.parse(sourceData);
                handleNodeAction(sourceNode.id, 'moveSection', { sectionId });
                playSFX('click');
            } catch (err) {
                console.error("Drop Error", err);
            }
        }
    };

    const handleDragStart = (e: React.DragEvent, node: GoalNode) => {
        setDraggedNode(node);
        e.dataTransfer.setData('text/plain', JSON.stringify(node));
        e.dataTransfer.effectAllowed = 'copy';
        setDropZoneActive(true);
    };

    const handleDragEnd = () => {
        setDraggedNode(null);
        setDropZoneActive(false);
    };

    const handleDropOnZone = (e: React.DragEvent) => {
        e.preventDefault();
        setDropZoneActive(false);
        if (draggedNode) {
            handleAddToPlanning(draggedNode);
        }
    };

    const handleAddToPlanning = (node: GoalNode) => {
        const backlogKey = `backlog_${user.id}`;
        const currentBacklog = JSON.parse(localStorage.getItem(backlogKey) || '[]');
        if (currentBacklog.find((i: any) => i.sourceId === node.id)) return;

        const newItem = { id: `bl_${Date.now()}`, title: node.title, xp: node.xpValue, sourceId: node.id };
        localStorage.setItem(backlogKey, JSON.stringify([...currentBacklog, newItem]));
        window.dispatchEvent(new Event('backlogUpdated'));
        if (navigator.vibrate) navigator.vibrate([50,50]);
    };

    const buyItem = (item: ShopItem) => {
        if (item.minLevel && currentLevel < item.minLevel) { playSFX('error'); alert(`Niveau ${item.minLevel} requis !`); return; }
        if (item.requiresItemId && !profile.inventory.includes(item.requiresItemId)) { playSFX('error'); alert(`Débloquez d'abord requis.`); return; }
        if (item.type === 'potion' && (profile.activePotions && profile.activePotions.length >= 3)) { playSFX('error'); alert("Trop de potions actives !"); return; }
        const isOwned = (item.type !== 'potion' && item.type !== 'template' && profile.inventory.includes(item.id)) || item.id === 'bn_starter';
        if (isOwned) {
            if (item.type === 'avatar' && item.value) { playSFX('click'); saveProfile({ ...profile, avatar: item.value }); alert(`Avatar équipé !`); }
            if (item.type === 'banner' && item.value) { playSFX('click'); saveProfile({ ...profile, banner: item.value }); alert(`Bannière déployée !`); }
            return;
        }
        const cost = item.price;
        const currency = item.currency;
        const userBalance = currency === 'coins' ? profile.coins : profile.gems;
        if (userBalance >= cost) {
            playSFX('success');
            const newProfile = { ...profile };
            if (currency === 'coins') newProfile.coins -= cost; else newProfile.gems -= cost;
            if (item.type === 'potion' && item.value) {
                const [mult, duration] = item.value.split('|').map(Number);
                newProfile.activePotions = [...(newProfile.activePotions || []), { id: item.id + '_' + Date.now(), name: item.name, multiplier: mult, endTime: Date.now() + (duration * 1000) }];
            } else {
                newProfile.inventory = [...newProfile.inventory, item.id];
                if (item.type === 'avatar' && item.value) newProfile.avatar = item.value;
                if (item.type === 'banner' && item.value) newProfile.banner = item.value;
            }
            saveProfile(newProfile);
            setPurchasedItem(item);
        } else {
            playSFX('error'); alert(`Fonds insuffisants.`);
        }
    };

    const handleBuyChest = (chest: ChestType) => {
        const cost = chest.price;
        const userBalance = chest.currency === 'coins' ? profile.coins : profile.gems;
        if (userBalance < cost) { playSFX('error'); alert("Fonds insuffisants !"); return; }
        playSFX('coin');
        const newProfile = { ...profile };
        if (chest.currency === 'coins') newProfile.coins -= cost; else newProfile.gems -= cost;
        saveProfile(newProfile);
        setOpeningChest(chest);
        setChestState('spinning');
        setLootResult(null);
        setTimeout(() => { playSFX('click'); setChestState('opening'); setTimeout(() => playSFX('chest'), 200); }, 1500);
        setTimeout(() => { generateLoot(chest, newProfile); }, 3000); 
    };

    const generateLoot = (chest: ChestType, currentProfile: GamificationProfile) => {
        let coins = 0, gems = 0, xp = 0; const itemsFound: ShopItem[] = [];
        if (chest.rarity === 'common') { coins = Math.floor(Math.random() * 100) + 50; xp = 100; } 
        else if (chest.rarity === 'rare') { coins = Math.floor(Math.random() * 200) + 200; xp = 300; if (Math.random() > 0.9) itemsFound.push(POTIONS[0]); } 
        else if (chest.rarity === 'epic') { coins = Math.floor(Math.random() * 500) + 500; gems = Math.floor(Math.random() * 10) + 5; xp = 1000; if (Math.random() > 0.8) itemsFound.push(POTIONS[1]); if (Math.random() > 0.9) itemsFound.push(AVATARS[0]); } 
        else if (chest.rarity === 'legendary') { gems = Math.floor(Math.random() * 50) + 50; xp = 2000; if (Math.random() > 0.5) itemsFound.push(POTIONS[2]); if (Math.random() > 0.7) itemsFound.push(AVATARS[1]); } 
        else if (chest.rarity === 'mythic') { gems = Math.floor(Math.random() * 150) + 150; xp = 5000; itemsFound.push(POTIONS[3]); if (Math.random() > 0.5) itemsFound.push(AVATARS[3]); }
        setLootResult({ coins, gems, xp, items: itemsFound }); playSFX('success');
        const updatedProfile = { ...currentProfile, coins: currentProfile.coins + coins, gems: currentProfile.gems + gems, battlePassXp: currentProfile.battlePassXp + xp, inventory: [...currentProfile.inventory, ...itemsFound.map(i => i.id)] };
        saveProfile(updatedProfile);
    };

    const installTemplate = (tplId: string, price: number) => {
        if (price > 0 && profile.coins < price) { playSFX('error'); alert("Pas assez d'or !"); return; }
        if (price > 0) { playSFX('coin'); saveProfile({...profile, coins: profile.coins - price}); }
        handleGenerate(true, tplId);
    };

    const generateGoalVisuals = async (nodesToVisualise: any[]) => {
        if ((window as any).aistudio) {
            const hasKey = await (window as any).aistudio.hasSelectedApiKey();
            if (!hasKey) {
                await (window as any).aistudio.openSelectKey();
            }
        }
        
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const updatedGoals = [...goals];
        let hasUpdates = false;

        const processNode = async (node: any) => {
             try {
                // Generate Image for this node - USING PRO MODEL
                const response = await ai.models.generateContent({
                    model: 'gemini-3-pro-image-preview', // NANOBANANA PRO
                    contents: { parts: [{ text: `Create a cinematic, futuristic, RPG style square icon/artwork representing this goal: "${node.title}". The style should be dark, neon, high contrast.` }] },
                    config: { imageConfig: { aspectRatio: "1:1", imageSize: "1K" } }
                });
                
                let imageUrl = "";
                // Attempt to extract image
                 if (response.candidates?.[0]?.content?.parts) {
                    for (const part of response.candidates[0].content.parts) {
                        if (part.inlineData) {
                            imageUrl = `data:image/png;base64,${part.inlineData.data}`;
                            break;
                        }
                    }
                }

                if (imageUrl) {
                    // Update the node in the tree
                    const updateInTree = (list: GoalNode[]): GoalNode[] => {
                        return list.map(g => {
                            if (g.id === node.id) return { ...g, imageUrl };
                            if (g.children) return { ...g, children: updateInTree(g.children) };
                            return g;
                        });
                    };
                    // We update state directly to trigger re-renders as images come in
                    setGoals(prev => {
                        const newTree = updateInTree(prev);
                        localStorage.setItem(`goals_${user.id}`, JSON.stringify(newTree));
                        return newTree;
                    });
                }
             } catch (e) {
                 console.error("Visual gen failed for", node.title, e);
             }
        };

        // Trigger for all flattened nodes in parallel
        await Promise.all(nodesToVisualise.map(n => processNode(n)));
    };

    const handleGenerate = async (isTemplate = false, templateId = "") => {
        const inputPrompt = isTemplate ? `Génère le template complet pour: ${TEMPLATES.find(t => t.id === templateId)?.name}` : prompt;
        if (!inputPrompt.trim()) return;
        playSFX('magic');
        setIsGenerating(true);
        try {
            const simplifiedGoals = goals.map(g => ({ id: g.id, title: g.title, type: g.type, childCount: g.children.length }));
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            const systemPrompt = `Tu es un Coach de Productivité Expert et Pragmatique. L'utilisateur veut ajouter : "${inputPrompt}". 
            Voici ses objectifs actuels (Top-Level) : ${JSON.stringify(simplifiedGoals)}. 
            
            ANALYSE : 
            1. Est-ce que ce nouvel objectif s'intègre logiquement comme sous-tâche d'un objectif existant ? Si oui, renvoie l'ID de ce parent dans "parentGoalId". 
            2. Sinon, c'est un nouvel objectif racine ("parentGoalId": null). 
            3. IMPORTANT: Les noms des "children" doivent être descriptifs et spécifiques. 
            4. AJOUTE le champ "durationMinutes" (int) pour chaque tâche/sous-tâche (ex: 30, 60, 90).
            
            CONTRAINTE STRICTE DE LANGAGE:
            INTERDICTION absolue d'utiliser du vocabulaire médiéval, fantaisiste, 'chevaleresque' ou 'RPG' (ex: pas de 'Quête', 'Bataille', 'Conquête').
            Utilise un langage professionnel, direct, concret et orienté action (ex: 'Rédiger le rapport', 'Faire 30min de cardio', 'Nettoyer le bureau').
            
            FORMAT DE SORTIE (JSON UNIQUEMENT) : 
            { 
                "parentGoalId": "ID_DU_PARENT_EXISTANT_OU_NULL", 
                "nodes": [ 
                    { 
                        "title": "Titre précis et actionnable", 
                        "description": "Courte desc", 
                        "completed": false, 
                        "progress": 0, 
                        "type": "quest" | "milestone" | "task", 
                        "xpValue": 20, 
                        "rarity": "common", 
                        "durationMinutes": 60,
                        "children": [] 
                    } 
                ] 
            }`;
            
            const response = await ai.models.generateContent({ model: 'gemini-3-flash-preview', contents: systemPrompt, config: { responseMimeType: "application/json" } });
            const result = JSON.parse(response.text);
            let newNodes: any[] = [];
            let targetParentId: string | null = null;
            if (result.nodes && Array.isArray(result.nodes)) { newNodes = result.nodes; targetParentId = result.parentGoalId || null; } 
            else if (Array.isArray(result)) { newNodes = result; } else if (result.goals) { newNodes = result.goals; }
            const addIds = (list: any[]) => { if (!Array.isArray(list)) return []; return list.map((x: any) => ({ ...x, id: `g_${Date.now()}_${Math.random().toString(36).substr(2,6)}`, children: x.children && Array.isArray(x.children) ? addIds(x.children) : [] })); };
            const processedNodes = addIds(newNodes);
            
            let finalGoals = [...goals];

            if (targetParentId) {
                let parentFound = false; const newTree = JSON.parse(JSON.stringify(goals));
                const addToParent = (list: any[]) => { for (const node of list) { if (node.id === targetParentId) { node.children = [...node.children, ...processedNodes]; parentFound = true; return true; } if (node.children) { if (addToParent(node.children)) return true; } } return false; };
                addToParent(newTree);
                if (parentFound) { finalGoals = newTree; alert(`Objectifs ajoutés au parent existant.`); } 
                else { finalGoals = [...goals, ...processedNodes]; }
            } else { finalGoals = [...goals, ...processedNodes]; }
            
            saveGoals(finalGoals);
            playSFX('success');
            if (!isTemplate) setPrompt(""); else alert("Template installé !");

            // Post-Generation: Visuals for ALL nodes (recursively) - Flatten the tree to ensure everything gets an image
            const flattenNodes = (nodes: any[]): any[] => {
                return nodes.reduce((acc, node) => {
                    return [...acc, node, ...(node.children ? flattenNodes(node.children) : [])];
                }, []);
            };
            
            generateGoalVisuals(flattenNodes(processedNodes));

        } catch (e) { console.error(e); playSFX('error'); alert("Erreur de génération."); } finally { setIsGenerating(false); }
    };

    const generateChestVisual = async (chestId: string, prompt: string) => {
        playSFX('magic'); setLoadingImageId(chestId);
        try {
            if ((window as any).aistudio) { const hasKey = await (window as any).aistudio.hasSelectedApiKey(); if (!hasKey) { await (window as any).aistudio.openSelectKey(); } }
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const response = await ai.models.generateContent({ model: 'gemini-3-pro-image-preview', contents: { parts: [{ text: prompt }] }, config: { imageConfig: { aspectRatio: "1:1", imageSize: "1K" } } });
            if (response.candidates?.[0]?.content?.parts) { for (const part of response.candidates[0].content.parts) { if (part.inlineData) { const base64EncodeString = part.inlineData.data; const imageUrl = `data:image/png;base64,${base64EncodeString}`; const newImages = { ...chestImages, [chestId]: imageUrl }; setChestImages(newImages); localStorage.setItem(`chest_images_${user.id}`, JSON.stringify(newImages)); break; } } }
        } catch (e) { console.error("Image Gen Error", e); alert("Erreur de matérialisation."); } finally { setLoadingImageId(null); }
    };

    // --- ARENA LOGIC ---

    const prepareBattle = (mode: MatchMode) => { setActiveBattle({ mode, goalId: '', goalTitle: '', startTime: 0, endTime: 0, status: 'setup' }); setShowBattleModal(true); setSelectedGoalId(null); setNewBattleGoalTitle(""); playSFX('click'); };
    
    // Direct Battle from Grid View
    const handleInstantBattle = (goal: GoalNode) => {
        // Determine mode based on duration
        const duration = goal.durationMinutes || 30;
        let mode = MATCH_MODES[0]; // Duel (25m)
        
        if (duration > 30 && duration <= 60) mode = MATCH_MODES[1]; // Marathon (60m)
        else if (duration > 60) mode = MATCH_MODES[2]; // Boss (90m)

        setActiveBattle({ 
            mode, 
            goalId: goal.id, 
            goalTitle: goal.title, 
            startTime: 0, 
            endTime: 0, 
            status: 'setup' 
        });
        setSelectedGoalId(goal.id); // Pre-select
        setNewBattleGoalTitle("");
        setShowBattleModal(true);
        playSFX('click');
    };

    const confirmBattleStart = () => {
        if (!activeBattle) return;
        let targetGoalId = selectedGoalId; let targetGoalTitle = "";
        if (!targetGoalId && newBattleGoalTitle.trim()) { const newGoal: GoalNode = { id: `g_battle_${Date.now()}`, title: newBattleGoalTitle, completed: false, progress: 0, type: 'task', xpValue: activeBattle.mode.xp, rarity: 'common', children: [] }; saveGoals([...goals, newGoal]); targetGoalId = newGoal.id; targetGoalTitle = newGoal.title; } 
        else if (targetGoalId) { const all = getAllGoals(goals); const found = all.find(g => g.id === targetGoalId); if (found) targetGoalTitle = found.title; } 
        else { alert("Veuillez sélectionner un objectif."); return; }
        const now = Date.now(); const durationMs = activeBattle.mode.durationMinutes * 60 * 1000;
        setActiveBattle({ ...activeBattle, goalId: targetGoalId!, goalTitle: targetGoalTitle, startTime: now, endTime: now + durationMs, status: 'fighting' });
        setBattleTimeLeft(durationMs);
        if (onBattleStatusChange) onBattleStatusChange(true);
        playSFX('click');
        
        // If triggered from Arena Bottom Sheet, close it
        if (showArenaSheet) setShowArenaSheet(false);
    };

    const handleBattleClaim = () => {
        if (!activeBattle) return;
        const xpWon = activeBattle.mode.xp;
        
        // Update Stats
        const newStats = {
            ...arenaStats,
            trophies: arenaStats.trophies + activeBattle.mode.reward,
            bestTrophies: Math.max(arenaStats.bestTrophies, arenaStats.trophies + activeBattle.mode.reward),
            history: [{ result: 'win' as const, mode: activeBattle.mode.name, date: new Date().toISOString(), diff: activeBattle.mode.reward }, ...arenaStats.history].slice(0, 10)
        };
        saveArenaStats(newStats);

        // Update Profile
        saveProfile({
            ...profile,
            battlePassXp: profile.battlePassXp + xpWon,
            coins: profile.coins + (activeBattle.mode.reward * 2) // Bonus coins
        });

        // Update Goal Progress (simple bump)
        handleNodeAction(activeBattle.goalId, 'update', { progress: Math.min(100, (goals.find(g => g.id === activeBattle.goalId)?.progress || 0) + 50) });

        setActiveBattle(null);
        setShowBattleModal(false);
        playSFX('success');
    };

    const handleBattleSurrender = () => {
        if (!activeBattle) return;
        const loss = activeBattle.mode.risk;
        
        // Update Stats
        const newStats = {
            ...arenaStats,
            trophies: Math.max(0, arenaStats.trophies - loss),
            history: [{ result: 'loss' as const, mode: activeBattle.mode.name, date: new Date().toISOString(), diff: -loss }, ...arenaStats.history].slice(0, 10)
        };
        saveArenaStats(newStats);
        
        setActiveBattle(null);
        setShowBattleModal(false);
        playSFX('error');
    };

    const surrenderBattle = () => {
        handleBattleSurrender();
    }

    const resolveMatch = (success: boolean) => {
        if (success) handleBattleClaim();
        else handleBattleSurrender();
    }

    const handleArenaClick = (arena: ArenaTier) => {
        setSelectedArenaDetail(arena);
        setShowArenaSheet(true);
        playSFX('click');
    };

    const getFilteredItems = (items: ShopItem[]) => { return items.filter(item => { if (filterBy === 'all') return true; if (filterBy === 'coins') return item.currency === 'coins' && (!item.minLevel || item.minLevel === 0); if (filterBy === 'gems') return item.currency === 'gems' && (!item.minLevel || item.minLevel === 0); if (filterBy === 'level') return !!item.minLevel && item.minLevel > 0; return true; }); };
    const getSortedItems = (items: ShopItem[]) => { const filtered = getFilteredItems(items); return [...filtered].sort((a, b) => { if (sortBy === 'price_asc') return a.price - b.price; if (sortBy === 'price_desc') return b.price - a.price; if (sortBy === 'name_asc') return a.name.localeCompare(b.name); if (sortBy === 'rarity_desc') { const rarityOrder = { common: 0, rare: 1, epic: 2, legendary: 3, mythic: 4 }; return rarityOrder[b.rarity] - rarityOrder[a.rarity]; } return 0; }); };
    const equippedAvatarRarity = useMemo(() => { const item = AVATARS.find(a => a.value === profile.avatar); return item ? item.rarity : 'common'; }, [profile.avatar]);
    const equippedBannerRarity = useMemo(() => { const item = BANNERS.find(b => b.value === profile.banner); return item ? item.rarity : 'common'; }, [profile.banner]);
    const hudRarityStyle = (RARITY_STYLES[equippedBannerRarity] || 'border-stone-800').split(' ').filter(c => !c.startsWith('bg-')).join(' ');
    
    const activeGoals = getAllGoals(goals).filter(g => !g.completed && !g.isArchived);

    // Filter goals by section
    const getGoalsBySection = (sectionId?: string) => {
        return goals.filter(g => !g.isArchived && g.sectionId === sectionId);
    };

    const uncategorizedGoals = goals.filter(g => !g.isArchived && !g.sectionId);
    
    const currentWorld = GAME_WORLDS.find(w => w.id === selectedWorldId) || GAME_WORLDS[0];

    return (
        <div className="min-h-screen text-stone-200 font-sans selection:bg-purple-500/30 pb-32">
            
            <style dangerouslySetInnerHTML={{__html: `
                .loot-scene { perspective: 800px; width: 150px; height: 150px; margin: 0 auto; }
                .loot-cube { width: 100%; height: 100%; position: relative; transform-style: preserve-3d; }
                
                .loot-cube.spinning { animation: spin 4s infinite linear; }
                .loot-cube.opening { animation: openLoot 1s forwards ease-out; }

                .l-face { 
                    position: absolute; width: 150px; height: 150px; 
                    border: 4px solid; display: flex; align-items: center; justify-content: center; 
                    box-shadow: inset 0 0 20px #000; 
                }
                
                /* Texture Overlay */
                .l-face::after { content: ''; position: absolute; width: 80%; height: 80%; border: 2px dashed rgba(255,255,255,0.2); opacity: 0.5; }

                .l-front  { transform: rotateY(  0deg) translateZ(75px); }
                .l-back   { transform: rotateY(180deg) translateZ(75px); }
                .l-right  { transform: rotateY( 90deg) translateZ(75px); }
                .l-left   { transform: rotateY(-90deg) translateZ(75px); }
                .l-top    { transform: rotateX( 90deg) translateZ(75px); transform-origin: bottom; }
                .l-bottom { transform: rotateX(-90deg) translateZ(75px); background: #000; border: none; }

                .loot-cube.opening .l-top { transform: rotateX(200deg) translateZ(75px); transition: transform 1s; }

                @keyframes spin {
                    0% { transform: rotateX(-15deg) rotateY(0deg); }
                    100% { transform: rotateX(-15deg) rotateY(360deg); }
                }

                @keyframes openLoot {
                    0% { transform: rotateX(-15deg) rotateY(45deg); }
                    100% { transform: rotateX(-15deg) rotateY(45deg) scale(1.1); }
                }

                @keyframes burst {
                    0% { transform: scale(0); opacity: 0; }
                    50% { transform: scale(1.2); opacity: 1; }
                    100% { transform: scale(1); opacity: 1; }
                }
                
                @keyframes shine {
                    100% { left: 125%; }
                }

                @keyframes gradient-xy {
                    0% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                    100% { background-position: 0% 50%; }
                }

                .animate-gradient-xy {
                    background-size: 200% 200%;
                    animation: gradient-xy 3s ease infinite;
                }

                .animate-pulse-slow {
                    animation: pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite;
                }
            `}} />

            <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
                 <div className="absolute top-0 right-0 w-96 h-96 bg-purple-600/5 blur-[100px] rounded-full"></div>
            </div>

            {/* --- MATCH BATTLE MODAL --- */}
            {showBattleModal && activeBattle && (
                <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/90 backdrop-blur-xl animate-in fade-in duration-300">
                    <div className={`relative max-w-md w-full p-8 rounded-3xl border-4 ${
                        activeBattle.status === 'finished' ? 'border-amber-500 bg-stone-900' : 'border-stone-700 bg-stone-900'
                    } shadow-2xl text-center overflow-hidden`}>
                        
                        {/* SETUP PHASE */}
                        {activeBattle.status === 'setup' && (
                            <div className="space-y-6">
                                <div className="flex justify-between items-center border-b border-stone-800 pb-4">
                                    <h3 className="text-xl font-black text-white uppercase tracking-widest">Préparation au Combat</h3>
                                    <button onClick={() => setShowBattleModal(false)} className="text-stone-500 hover:text-white"><X size={20}/></button>
                                </div>

                                <div className="flex items-center gap-4 bg-stone-950 p-4 rounded-xl border border-stone-800">
                                    <div className={`p-3 rounded-full bg-${activeBattle.mode.color}-900/20 text-${activeBattle.mode.color}-500`}>
                                        {activeBattle.mode.icon}
                                    </div>
                                    <div className="text-left">
                                        <p className="font-bold text-white">{activeBattle.mode.name}</p>
                                        <p className="text-xs text-stone-500">{activeBattle.mode.description}</p>
                                    </div>
                                    <div className="ml-auto text-right">
                                        <p className="text-lg font-mono font-bold text-white">{activeBattle.mode.duration}</p>
                                    </div>
                                </div>

                                <div className="text-left space-y-2">
                                    <label className="text-xs font-bold text-stone-400 uppercase">Objectif à Valider (La Mise)</label>
                                    
                                    {selectedGoalId ? (
                                         <div className="p-3 bg-emerald-900/30 border border-emerald-500 rounded-xl text-emerald-100 font-bold flex justify-between items-center">
                                             <span>{goals.find(g => g.id === selectedGoalId) || getAllGoals(goals).find(g => g.id === selectedGoalId)?.title}</span>
                                             <CheckCircle2 size={16} />
                                         </div>
                                    ) : (
                                        activeGoals.length > 0 && (
                                            <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto mb-4 custom-scrollbar">
                                                {activeGoals.map(g => (
                                                    <button 
                                                        key={g.id}
                                                        onClick={() => { setSelectedGoalId(g.id); setNewBattleGoalTitle(""); }}
                                                        className={`p-3 rounded-lg border text-left text-sm transition-all ${selectedGoalId === g.id ? 'bg-emerald-900/30 border-emerald-500 text-emerald-100' : 'bg-stone-950 border-stone-800 text-stone-400 hover:bg-stone-800'}`}
                                                    >
                                                        {g.title}
                                                    </button>
                                                ))}
                                            </div>
                                        )
                                    )}

                                    <div className="relative">
                                        <input 
                                            value={newBattleGoalTitle}
                                            onChange={(e) => { setNewBattleGoalTitle(e.target.value); setSelectedGoalId(null); }}
                                            placeholder={selectedGoalId ? "Ou changer pour un nouveau..." : "Ou créer un nouvel objectif..."}
                                            className={`w-full bg-stone-950 border p-3 rounded-xl outline-none text-white transition-colors ${newBattleGoalTitle ? 'border-emerald-500' : 'border-stone-800'}`}
                                        />
                                        {newBattleGoalTitle && <CheckCircle2 size={18} className="absolute right-3 top-3.5 text-emerald-500" />}
                                    </div>
                                </div>

                                <button 
                                    onClick={confirmBattleStart}
                                    disabled={!selectedGoalId && !newBattleGoalTitle}
                                    className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase rounded-xl shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    ENGAGER LE COMBAT
                                </button>
                            </div>
                        )}

                        {/* FIGHTING PHASE (TIMER) */}
                        {activeBattle.status === 'fighting' && (
                            <div className="space-y-8 py-4">
                                <div className="animate-pulse">
                                    <h2 className="text-sm font-bold text-stone-500 uppercase tracking-[0.3em]">Combat en cours</h2>
                                    <div className="text-7xl font-mono font-black text-white mt-4 drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]">
                                        {formatDuration(battleTimeLeft)}
                                    </div>
                                </div>

                                <div className="bg-stone-950/50 p-6 rounded-2xl border border-stone-800">
                                    <p className="text-xs font-bold text-stone-500 uppercase mb-2">Objectif Prioritaire</p>
                                    <p className="text-xl font-bold text-white">{activeBattle.goalTitle}</p>
                                </div>

                                <div className="flex justify-center">
                                    <button 
                                        onClick={surrenderBattle}
                                        className="text-red-500 hover:text-red-400 text-xs font-bold uppercase border border-red-900/30 hover:border-red-500/50 px-6 py-3 rounded-full transition-all"
                                    >
                                        Abandonner (-{activeBattle.mode.risk} 🏆)
                                    </button>
                                </div>
                                <p className="text-[10px] text-stone-600">
                                    L'interface est verrouillée jusqu'à la fin du combat.
                                </p>
                            </div>
                        )}

                        {/* FINISHED PHASE (VALIDATION) */}
                        {activeBattle.status === 'finished' && (
                            <div className="space-y-6 animate-in zoom-in duration-300">
                                <div className="p-4 bg-amber-900/20 border border-amber-500/50 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6 animate-bounce">
                                    <Timer size={40} className="text-amber-500" />
                                </div>
                                
                                <h2 className="text-3xl font-black text-white uppercase tracking-widest">Temps Écoulé !</h2>
                                <p className="text-stone-400">Avez-vous réussi à accomplir votre mission ?</p>
                                
                                <div className="bg-stone-950 p-4 rounded-xl border border-stone-800 mb-6">
                                    <span className="text-emerald-400 font-bold text-lg">{activeBattle.goalTitle}</span>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <button 
                                        onClick={() => resolveMatch(true)}
                                        className="py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase rounded-xl shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:scale-105 transition-all flex flex-col items-center justify-center gap-1"
                                    >
                                        <span className="text-xl">OUI</span>
                                        <span className="text-[10px] opacity-80">+ Récompenses</span>
                                    </button>
                                    <button 
                                        onClick={() => resolveMatch(false)}
                                        className="py-4 bg-stone-800 hover:bg-red-900 text-stone-400 hover:text-red-200 font-black uppercase rounded-xl hover:scale-105 transition-all flex flex-col items-center justify-center gap-1"
                                    >
                                        <span className="text-xl">NON</span>
                                        <span className="text-[10px] opacity-80">- Pénalité</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* --- PURCHASE SUCCESS POPUP --- */}
            {purchasedItem && (
                <div 
                    className="fixed inset-0 z-[250] flex items-center justify-center bg-black/90 backdrop-blur-xl animate-in fade-in duration-300"
                    onClick={() => setPurchasedItem(null)}
                >
                    <div 
                        className="relative bg-stone-900 border border-emerald-500/50 p-8 rounded-3xl max-w-md w-full text-center shadow-[0_0_50px_rgba(16,185,129,0.3)] transform scale-100 flex flex-col items-center gap-6"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent"></div>
                        <h2 className="text-3xl font-black text-white uppercase tracking-widest drop-shadow-md">Objet Acquis !</h2>
                        
                        {/* Visual Preview */}
                        <div className={`
                            w-48 h-48 flex items-center justify-center rounded-full bg-stone-950 shadow-[0_0_30px_rgba(255,255,255,0.1)] overflow-hidden border-4
                            ${RARITY_STYLES[purchasedItem.rarity] || RARITY_STYLES['common']}
                        `}>
                            {purchasedItem.type === 'banner' ? (
                                <div className={`w-full h-full ${purchasedItem.value}`}></div>
                            ) : purchasedItem.image ? (
                                <img src={purchasedItem.image} alt={purchasedItem.name} className="w-full h-full object-cover" />
                            ) : (
                                <div className="text-8xl transform scale-150">{purchasedItem.icon}</div>
                            )}
                        </div>

                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">{purchasedItem.name}</h3>
                            <p className="text-stone-400 text-sm">{purchasedItem.description}</p>
                        </div>

                        <div className="w-full">
                            <button 
                                onClick={() => setPurchasedItem(null)}
                                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase py-4 rounded-xl shadow-lg transition-transform hover:scale-105 active:scale-95"
                            >
                                Génial !
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- CHEST OPENING MODAL --- */}
            {openingChest && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-xl animate-in fade-in duration-300">
                    <div className="text-center relative">
                        {!lootResult ? (
                            <div className="flex flex-col items-center">
                                <div className="loot-scene mb-12">
                                    <div className={`loot-cube ${chestState}`}>
                                        <div className={`l-face l-front ${openingChest.visualClass}`}>
                                            <div className="w-4 h-4 bg-white/20 rounded-full shadow-[0_0_10px_white]"></div>
                                        </div>
                                        <div className={`l-face l-back ${openingChest.visualClass}`}></div>
                                        <div className={`l-face l-right ${openingChest.visualClass}`}></div>
                                        <div className={`l-face l-left ${openingChest.visualClass}`}></div>
                                        <div className={`l-face l-top ${openingChest.visualClass} border-b-8 border-b-black/30`}></div>
                                        <div className={`l-face l-bottom`}></div>
                                    </div>
                                </div>
                                <h2 className="text-2xl font-black text-white uppercase tracking-widest animate-pulse">
                                    {chestState === 'spinning' ? "Verrouillage..." : "Ouverture !"}
                                </h2>
                            </div>
                        ) : (
                            <div className="animate-[burst_0.5s_ease-out_forwards] space-y-6 max-w-md w-full p-8 rounded-3xl border border-stone-800 bg-stone-950/50 shadow-2xl relative overflow-hidden">
                                <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/10 to-transparent pointer-events-none"></div>
                                <h2 className="text-3xl font-black text-white uppercase tracking-widest text-shadow-lg">Butin Découvert !</h2>
                                
                                <div className="grid grid-cols-3 gap-4">
                                    {lootResult.coins > 0 && (
                                        <div className="flex flex-col items-center p-3 bg-stone-900 rounded-xl border border-yellow-500/30">
                                            <Coins className="text-yellow-400 mb-2" size={32}/>
                                            <span className="font-bold text-yellow-100">+{lootResult.coins}</span>
                                        </div>
                                    )}
                                    {lootResult.gems > 0 && (
                                        <div className="flex flex-col items-center p-3 bg-stone-900 rounded-xl border border-pink-500/30">
                                            <Sparkles className="text-pink-400 mb-2" size={32}/>
                                            <span className="font-bold text-pink-100">+{lootResult.gems}</span>
                                        </div>
                                    )}
                                    {lootResult.xp > 0 && (
                                        <div className="flex flex-col items-center p-3 bg-stone-900 rounded-xl border border-blue-500/30">
                                            <Zap className="text-blue-400 mb-2" size={32}/>
                                            <span className="font-bold text-blue-100">+{lootResult.xp} XP</span>
                                        </div>
                                    )}
                                </div>

                                {lootResult.items.length > 0 && (
                                    <div className="space-y-2">
                                        <p className="text-xs font-bold text-stone-500 uppercase">Objets Rares</p>
                                        <div className="grid grid-cols-2 gap-2">
                                            {lootResult.items.map((item, idx) => (
                                                <div key={idx} className="flex items-center gap-2 p-2 bg-stone-800 rounded-lg border border-stone-700">
                                                    <div className="w-8 h-8 flex items-center justify-center">{item.icon}</div>
                                                    <span className="text-xs font-bold truncate">{item.name}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <button 
                                    onClick={() => setOpeningChest(null)}
                                    className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase tracking-widest rounded-xl transition-all hover:scale-105 shadow-lg shadow-emerald-500/20"
                                >
                                    Récupérer
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
            
            {/* --- ARENA BOTTOM SHEET DETAIL --- */}
            {showArenaSheet && selectedArenaDetail && (
                <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
                    <div 
                        onClick={() => setShowArenaSheet(false)}
                        className="absolute inset-0"
                    ></div>
                    <div className="relative w-full max-w-lg bg-stone-900 border-t border-stone-700 rounded-t-3xl p-6 shadow-2xl animate-in slide-in-from-bottom-full duration-500 max-h-[85vh] overflow-y-auto">
                        <div className="w-12 h-1 bg-stone-700 rounded-full mx-auto mb-6"></div>
                        
                        <div className="text-center mb-6">
                            <div className={`w-20 h-20 mx-auto rounded-full bg-gradient-to-br ${selectedArenaDetail.visualBg} flex items-center justify-center shadow-lg border-4 border-stone-800 mb-4`}>
                                {getIcon(selectedArenaDetail.iconName)}
                            </div>
                            <h3 className="text-2xl font-black text-white uppercase tracking-tight">{selectedArenaDetail.name}</h3>
                            <p className="text-stone-400 font-medium">{selectedArenaDetail.minTrophies} - {selectedArenaDetail.maxTrophies} Trophées</p>
                            <p className="text-sm text-stone-500 mt-2 max-w-xs mx-auto">{selectedArenaDetail.description}</p>
                        </div>

                        <div className="space-y-4">
                            <button 
                                onClick={() => prepareBattle(MATCH_MODES[0])} // Default Duel
                                className={`w-full py-4 rounded-xl font-black uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all
                                    ${arenaStats.trophies >= selectedArenaDetail.minTrophies 
                                        ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white' 
                                        : 'bg-stone-800 text-stone-500 cursor-not-allowed'}
                                `}
                                disabled={arenaStats.trophies < selectedArenaDetail.minTrophies}
                            >
                                <Swords size={20} />
                                {arenaStats.trophies >= selectedArenaDetail.minTrophies ? "COMBATTRE ICI" : "VERROUILLÉ"}
                            </button>

                            <div className="bg-stone-950 p-4 rounded-2xl border border-stone-800">
                                <h4 className="text-xs font-bold text-stone-500 uppercase mb-4 flex items-center gap-2">
                                    <Gift size={14} /> Récompenses d'Arène
                                </h4>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3 bg-stone-900 rounded-xl border border-stone-800 flex flex-col items-center gap-2">
                                        <Box size={24} className="text-amber-400" />
                                        <span className="text-xs font-bold text-stone-300">Coffres +20%</span>
                                    </div>
                                    <div className="p-3 bg-stone-900 rounded-xl border border-stone-800 flex flex-col items-center gap-2">
                                        <Coins size={24} className="text-yellow-400" />
                                        <span className="text-xs font-bold text-stone-300">Or / Victoire +15</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* --- DROP ZONE --- */}
            <div 
                className={`fixed bottom-24 left-1/2 -translate-x-1/2 w-[90%] max-w-lg h-32 rounded-3xl border-4 border-dashed transition-all duration-300 z-[100] flex flex-col items-center justify-center backdrop-blur-xl shadow-[0_0_50px_rgba(16,185,129,0.3)] ${
                    dropZoneActive 
                    ? 'border-emerald-400 bg-emerald-900/80 scale-100 opacity-100 translate-y-0' 
                    : 'border-transparent opacity-0 translate-y-20 pointer-events-none'
                }`}
                onDragOver={(e) => { e.preventDefault(); }}
                onDragLeave={() => setDropZoneActive(false)} 
                onDrop={handleDropOnZone}
            >
                <div className="text-emerald-300 animate-bounce mb-2"><Calendar size={48} /></div>
                <p className="text-white font-black text-xl uppercase tracking-widest drop-shadow-md">Planifier Aujourd'hui</p>
            </div>

            <div className="relative max-w-5xl mx-auto p-4 space-y-8 z-10">
                
                {/* --- HEADER PROFILE (RPG HUD) --- */}
                <div className={`relative transition-all duration-700 backdrop-blur-md border rounded-b-3xl p-6 shadow-2xl flex flex-col md:flex-row gap-6 items-center justify-between overflow-hidden ${hudRarityStyle}`}>
                    
                    {/* The Banner Layer (Below Content) */}
                    <div className={`absolute inset-0 ${profile.banner || 'bg-stone-950'} z-0 transition-all duration-500`}></div>
                    
                    {/* The Gradient Overlay (Below Content) */}
                    <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 to-transparent pointer-events-none z-0"></div>
                    
                    <div className="flex items-center gap-6 relative z-10">
                        {/* Avatar with Rarity Border and Click Nav */}
                        <div 
                            className="relative cursor-pointer hover:scale-105 transition-transform" 
                            onClick={() => { playSFX('click'); if (onGoToProfile) onGoToProfile(); }}
                            title="Voir mon Profil"
                        >
                            <div className={`w-24 h-24 bg-gradient-to-br from-stone-800 to-stone-950 rounded-2xl rotate-3 border-4 shadow-lg flex items-center justify-center text-5xl overflow-hidden ${RARITY_STYLES[equippedAvatarRarity] || 'border-stone-700'}`}>
                                {profile.avatar.startsWith('data:') ? <img src={profile.avatar} className="w-full h-full object-cover" /> : profile.avatar}
                            </div>
                            <div className="absolute -bottom-3 z-50 -right-3 bg-stone-950 text-yellow-500 font-black text-sm px-3 py-1 rounded-full border border-yellow-500/30 shadow-lg neon-border">
                                Lvl {currentLevel}
                            </div>
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-white uppercase tracking-tight drop-shadow-lg">{user.username}</h1>
                            <div className="flex gap-4 mt-2 flex-wrap">
                                <Badge icon={<Coins size={14} className="text-yellow-400"/>} value={profile.coins} label="OR" />
                                <Badge icon={<Sparkles size={14} className="text-pink-400"/>} value={profile.gems} label="GEMMES" />
                                
                                {/* Active Potions Indicators */}
                                {profile.activePotions && profile.activePotions.map(p => (
                                    <div key={p.id} className="flex flex-col items-center p-2 bg-indigo-900/50 rounded-lg border border-indigo-500/50 min-w-[70px] animate-pulse">
                                        <div className="flex items-center gap-1 text-lg font-bold text-indigo-300 mb-0.5 font-mono">
                                            <FlaskConical size={14} /> x{p.multiplier}
                                        </div>
                                        <span className="text-[9px] font-bold text-indigo-200 uppercase tracking-wider">
                                            {Math.ceil((p.endTime - Date.now()) / 60000)}m
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="w-full md:w-80 relative z-10">
                        <div className="flex justify-between text-xs font-bold text-stone-400 mb-1 uppercase tracking-wider drop-shadow-md">
                            <span>Battle Pass - Saison 1</span>
                            <span>{currentLevelXp} / {XP_PER_LEVEL} XP</span>
                        </div>
                        <div className="h-5 bg-stone-950 rounded-full border border-stone-800 overflow-hidden relative shadow-inner">
                            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-30"></div>
                            <div 
                                className="h-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 shadow-[0_0_15px_rgba(168,85,247,0.5)] transition-all duration-1000 ease-out relative overflow-hidden" 
                                style={{ width: `${(currentLevelXp / XP_PER_LEVEL) * 100}%` }}
                            >
                                <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                            </div>
                        </div>
                         <p className="text-[10px] text-right mt-1 text-stone-500 drop-shadow">Prochain Palier: {XP_PER_LEVEL - currentLevelXp} XP requis</p>
                    </div>
                </div>

                {/* --- NAVIGATION (TABS) --- */}
                <div className="flex justify-center gap-4 flex-wrap">
                    <TabButton active={viewMode === 'arena'} onClick={() => setViewMode('arena')} icon={<Map/>} label="CARTE" />
                    <TabButton active={viewMode === 'active'} onClick={() => setViewMode('active')} icon={<Target/>} label="QUÊTES" />
                    <TabButton active={viewMode === 'chests'} onClick={() => setViewMode('chests')} icon={<Gift/>} label="LOOT" />
                    <TabButton active={viewMode === 'shop'} onClick={() => setViewMode('shop')} icon={<ShoppingBag/>} label="TEMPLATES" />
                    <TabButton active={viewMode === 'avatars'} onClick={() => setViewMode('avatars')} icon={<UserIcon/>} label="AVATARS" />
                    <TabButton active={viewMode === 'banners'} onClick={() => setViewMode('banners')} icon={<Layout/>} label="BANNIÈRES" />
                    <TabButton active={viewMode === 'potions'} onClick={() => setViewMode('potions')} icon={<FlaskConical/>} label="ALCHIMISTE" />
                    <TabButton active={viewMode === 'archive'} onClick={() => setViewMode('archive')} icon={<Archive/>} label="ARCHIVES" />
                </div>

                {/* --- SORTING & FILTERING CONTROLS --- */}
                {(viewMode === 'avatars' || viewMode === 'potions' || viewMode === 'shop' || viewMode === 'banners') && (
                    <div className="flex flex-col md:flex-row justify-end gap-3 animate-in fade-in">
                        {/* Filters */}
                        <div className="flex bg-stone-900 border border-stone-800 rounded-lg p-1">
                            <button onClick={() => { playSFX('click'); setFilterBy('all'); }} className={`px-3 py-1.5 rounded text-xs font-bold uppercase transition-colors ${filterBy === 'all' ? 'bg-stone-700 text-white' : 'text-stone-500 hover:text-stone-300'}`}>Tout</button>
                            <button onClick={() => { playSFX('click'); setFilterBy('coins'); }} className={`px-3 py-1.5 rounded text-xs font-bold uppercase transition-colors ${filterBy === 'coins' ? 'bg-amber-600/20 text-amber-400' : 'text-stone-500 hover:text-stone-300'}`}>Or</button>
                            <button onClick={() => { playSFX('click'); setFilterBy('gems'); }} className={`px-3 py-1.5 rounded text-xs font-bold uppercase transition-colors ${filterBy === 'gems' ? 'bg-pink-600/20 text-pink-400' : 'text-stone-500 hover:text-stone-300'}`}>Gemmes</button>
                            <button onClick={() => { playSFX('click'); setFilterBy('level'); }} className={`px-3 py-1.5 rounded text-xs font-bold uppercase transition-colors ${filterBy === 'level' ? 'bg-blue-600/20 text-blue-400' : 'text-stone-500 hover:text-stone-300'}`}>Niveaux</button>
                        </div>

                        {/* Sorting */}
                        <div className="flex bg-stone-900 border border-stone-800 rounded-lg p-1">
                            <button onClick={() => { playSFX('click'); setSortBy('price_asc'); }} className={`p-2 rounded ${sortBy === 'price_asc' ? 'bg-stone-800 text-white' : 'text-stone-500'}`} title="Prix Croissant"><ArrowDownWideNarrow size={16}/></button>
                            <button onClick={() => { playSFX('click'); setSortBy('price_desc'); }} className={`p-2 rounded ${sortBy === 'price_desc' ? 'bg-stone-800 text-white' : 'text-stone-500'}`} title="Prix Décroissant"><ArrowUpWideNarrow size={16}/></button>
                            <button onClick={() => { playSFX('click'); setSortBy('rarity_desc'); }} className={`p-2 rounded ${sortBy === 'rarity_desc' ? 'bg-stone-800 text-white' : 'text-stone-500'}`} title="Rareté"><Star size={16}/></button>
                        </div>
                    </div>
                )}

                {/* --- CONTENT AREA --- */}
                <div className="min-h-[400px]">
                    
                    {/* ARENA MODE V2 (MAP) */}
                    {viewMode === 'arena' && (
                        <div className="animate-in fade-in slide-in-from-bottom-8 duration-500 space-y-8">
                            
                            {/* --- HEADER ARENA --- */}
                            <div className="flex flex-col md:flex-row justify-between items-end bg-stone-900/50 p-6 rounded-3xl border border-stone-800 gap-4">
                                <div>
                                    <div className="flex items-center gap-3">
                                        <h2 className="text-4xl font-black text-white uppercase tracking-tighter drop-shadow-lg">
                                            {arenaStats.trophies}
                                        </h2>
                                        <Trophy size={32} className="text-amber-500" />
                                    </div>
                                    <p className="text-stone-400 text-xs font-bold uppercase tracking-widest mt-1">
                                        Saison 1 - Fin dans 14 jours
                                    </p>
                                </div>
                                <div className="flex gap-4">
                                    <div className="flex flex-col items-center bg-stone-950 p-3 rounded-xl border border-stone-800 shadow-lg">
                                        <ShieldAlert size={20} className={arenaStats.shieldCharges > 0 ? "text-emerald-400" : "text-stone-600"}/>
                                        <span className="text-xs font-bold text-stone-500 mt-1">Bouclier: {arenaStats.shieldCharges}</span>
                                    </div>
                                    <div className="flex flex-col items-center bg-stone-950 p-3 rounded-xl border border-stone-800 shadow-lg">
                                        <Flame size={20} className={arenaStats.currentWinStreak > 2 ? "text-orange-500 animate-pulse" : "text-stone-600"}/>
                                        <span className="text-xs font-bold text-stone-500 mt-1">Série: {arenaStats.currentWinStreak}</span>
                                    </div>
                                </div>
                            </div>

                            {/* --- WORLD TABS (MOBILE SCROLLABLE) --- */}
                            <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide snap-x">
                                {GAME_WORLDS.map(world => {
                                    const isUnlocked = arenaStats.trophies >= world.minTrophies;
                                    const isSelected = selectedWorldId === world.id;
                                    
                                    return (
                                        <button
                                            key={world.id}
                                            onClick={() => { playSFX('click'); setSelectedWorldId(world.id); }}
                                            disabled={!isUnlocked}
                                            className={`snap-center shrink-0 px-5 py-3 rounded-xl font-bold uppercase tracking-wider text-xs border-2 transition-all duration-300
                                                ${isSelected 
                                                    ? 'bg-stone-100 text-black border-white shadow-lg scale-105' 
                                                    : isUnlocked 
                                                        ? 'bg-stone-900 text-stone-400 border-stone-800 hover:border-stone-600' 
                                                        : 'bg-stone-950 text-stone-600 border-stone-800 opacity-50 cursor-not-allowed'
                                                }
                                            `}
                                        >
                                            {world.name}
                                            {!isUnlocked && <Lock size={12} className="inline ml-2 -mt-0.5" />}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* --- VISUAL MAP --- */}
                            <ArenaMap 
                                world={currentWorld} 
                                currentTrophies={arenaStats.trophies}
                                onArenaClick={handleArenaClick}
                            />

                            {/* --- QUICK PLAY BUTTON --- */}
                            <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4">
                                <button 
                                    onClick={() => prepareBattle(MATCH_MODES[0])} // Quick Play Duel
                                    className="w-full bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white font-black uppercase text-xl py-5 rounded-2xl shadow-[0_0_30px_rgba(220,38,38,0.5)] border-t border-white/20 transition-transform hover:scale-105 active:scale-95 flex items-center justify-center gap-3"
                                >
                                    <Swords size={28} /> COMBATTRE
                                </button>
                            </div>
                            
                            {/* Spacer for bottom button */}
                            <div className="h-24"></div>

                            {/* --- MODE SELECTOR MODAL --- */}
                            {showBattleModal && !activeBattle && (
                                <div className="fixed inset-0 z-[200] flex items-end md:items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in">
                                    <div className="bg-stone-900 border-t md:border border-stone-700 w-full max-w-2xl md:rounded-3xl rounded-t-3xl p-6 shadow-2xl relative max-h-[80vh] overflow-y-auto">
                                        <div className="flex justify-between items-center mb-6">
                                            <h3 className="text-2xl font-black text-white uppercase tracking-widest">Choisir le Mode</h3>
                                            <button onClick={() => setShowBattleModal(false)} className="p-2 hover:bg-stone-800 rounded-full"><X/></button>
                                        </div>
                                        
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {MATCH_MODES.map(mode => (
                                                <button 
                                                    key={mode.id}
                                                    onClick={() => prepareBattle(mode)}
                                                    className={`relative group overflow-hidden bg-stone-950 border border-stone-800 p-5 rounded-2xl text-left hover:border-${mode.color}-500 transition-all hover:scale-[1.02]`}
                                                >
                                                    <div className={`absolute top-0 right-0 p-2 bg-${mode.color}-900/20 text-${mode.color}-500 rounded-bl-xl`}>
                                                        {mode.icon}
                                                    </div>
                                                    <h4 className={`text-lg font-black text-${mode.color}-400 mb-1`}>{mode.name}</h4>
                                                    <p className="text-stone-400 text-xs mb-4 min-h-[32px]">{mode.description}</p>
                                                    
                                                    <div className="flex items-center gap-4 text-xs font-bold">
                                                        <div className="flex items-center gap-1 text-emerald-400 bg-emerald-900/20 px-2 py-1 rounded">
                                                            <Trophy size={12}/> +{mode.reward}
                                                        </div>
                                                        <div className="flex items-center gap-1 text-red-400 bg-red-900/20 px-2 py-1 rounded">
                                                            <TrendingUp size={12} className="rotate-180"/> -{mode.risk}
                                                        </div>
                                                        <div className="ml-auto text-stone-500 flex items-center gap-1">
                                                            <Timer size={12}/> {mode.duration}
                                                        </div>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ACTIVE QUESTS - WITH CALENDAR TOGGLE */}
                    {viewMode === 'active' && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
                            
                            {/* --- AI Generator --- */}
                            <div className="relative group">
                                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-pink-500 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-500"></div>
                                <div className="relative bg-stone-950 border border-stone-800 p-2 rounded-2xl flex gap-4 shadow-xl">
                                    <input 
                                        value={prompt}
                                        onChange={e => setPrompt(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleGenerate()}
                                        placeholder="Générer de nouveaux objectifs via IA..."
                                        className="flex-1 bg-transparent text-lg px-4 outline-none text-white placeholder-stone-600 font-medium"
                                    />
                                    <button 
                                        onClick={() => handleGenerate(false)} 
                                        disabled={isGenerating}
                                        className="bg-stone-100 text-black px-6 py-3 rounded-xl font-bold hover:scale-105 active:scale-95 transition-transform flex items-center gap-2"
                                    >
                                        {isGenerating ? <Loader2 className="animate-spin"/> : <Wand2/>} 
                                        <span className="hidden sm:inline">GÉNÉRER</span>
                                    </button>
                                </div>
                            </div>

                            {/* --- VIEW SWITCHER (LIST / GRID / CALENDAR) --- */}
                            <div className="flex justify-center mb-4">
                                <div className="flex bg-stone-900 p-1 rounded-xl border border-stone-800">
                                    <button 
                                        onClick={() => setVisualizationMode('list')}
                                        className={`px-6 py-2 rounded-lg text-xs font-bold uppercase transition-all ${visualizationMode === 'list' ? 'bg-indigo-600 text-white shadow-lg' : 'text-stone-500 hover:text-white'}`}
                                    >
                                        <div className="flex items-center gap-2"><List size={14}/> Liste</div>
                                    </button>
                                    <button 
                                        onClick={() => setVisualizationMode('grid')}
                                        className={`px-6 py-2 rounded-lg text-xs font-bold uppercase transition-all ${visualizationMode === 'grid' ? 'bg-indigo-600 text-white shadow-lg' : 'text-stone-500 hover:text-white'}`}
                                    >
                                        <div className="flex items-center gap-2"><Grid size={14}/> Grille</div>
                                    </button>
                                    <button 
                                        onClick={() => setVisualizationMode('calendar')}
                                        className={`px-6 py-2 rounded-lg text-xs font-bold uppercase transition-all ${visualizationMode === 'calendar' ? 'bg-indigo-600 text-white shadow-lg' : 'text-stone-500 hover:text-white'}`}
                                    >
                                        <div className="flex items-center gap-2"><Calendar size={14}/> Calendrier</div>
                                    </button>
                                </div>
                            </div>

                            {/* --- CALENDAR VIEW --- */}
                            {visualizationMode === 'calendar' ? (
                                <GoalsCalendar 
                                    goals={goals} 
                                    onUpdateDate={(id, start, end) => handleNodeAction(id, 'update', { startDate: start, deadline: end })} 
                                />
                            ) : visualizationMode === 'grid' ? (
                                /* --- GRID VIEW --- */
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-in fade-in">
                                    {activeGoals.map(goal => (
                                        <GoalGridItem 
                                            key={goal.id}
                                            goal={goal}
                                            onFight={handleInstantBattle}
                                        />
                                    ))}
                                    {activeGoals.length === 0 && (
                                        <div className="col-span-full p-8 text-center text-stone-500 italic">
                                            Aucun objectif actif. Utilisez le générateur IA.
                                        </div>
                                    )}
                                </div>
                            ) : (
                                /* --- LIST VIEW --- */
                                <div className="space-y-8">
                                    {sections.map(section => {
                                        const sectionGoals = getGoalsBySection(section.id);
                                        const isEditing = editingSectionId === section.id;

                                        return (
                                            <div 
                                                key={section.id} 
                                                className="space-y-2 animate-in fade-in slide-in-from-bottom-2"
                                                onDragOver={(e) => { e.preventDefault(); }} // Allow Drop
                                                onDrop={(e) => handleDropOnSection(e, section.id)}
                                            >
                                                {/* Section Header */}
                                                <div 
                                                    className="flex items-center justify-between p-3 rounded-lg border-l-4 bg-stone-900/50 backdrop-blur-sm transition-all"
                                                    style={{ borderColor: section.color }}
                                                >
                                                    <div className="flex items-center gap-3 flex-1">
                                                        {isEditing ? (
                                                            <div className="flex items-center gap-2 w-full">
                                                                <input 
                                                                    value={sectionTitleEdit}
                                                                    onChange={(e) => setSectionTitleEdit(e.target.value)}
                                                                    className="bg-stone-950 text-white px-2 py-1 rounded border border-stone-700 outline-none flex-1 text-sm font-bold"
                                                                    autoFocus
                                                                />
                                                                <div className="relative">
                                                                    <button 
                                                                        onClick={() => setShowColorPalette(showColorPalette === section.id ? null : section.id)}
                                                                        className="w-6 h-6 rounded-full border border-stone-600"
                                                                        style={{ backgroundColor: section.color }}
                                                                    />
                                                                    {showColorPalette === section.id && (
                                                                        <div className="absolute top-8 left-0 z-50 bg-stone-900 border border-stone-700 p-2 rounded-xl flex gap-2 shadow-xl">
                                                                            {SECTION_COLORS.map(c => (
                                                                                <button 
                                                                                    key={c}
                                                                                    onClick={() => { handleUpdateSection(section.id, { color: c }); }}
                                                                                    className="w-6 h-6 rounded-full border border-stone-600 hover:scale-110 transition-transform"
                                                                                    style={{ backgroundColor: c }}
                                                                                />
                                                                            ))}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <button onClick={() => handleUpdateSection(section.id, { title: sectionTitleEdit })} className="p-1 text-emerald-500 hover:bg-emerald-900/20 rounded"><Check size={16}/></button>
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <h3 className="font-black uppercase tracking-widest text-sm text-stone-300" style={{ color: section.color }}>{section.title}</h3>
                                                                <span className="text-[10px] text-stone-600 bg-stone-950 px-2 py-0.5 rounded-full border border-stone-800">{sectionGoals.length}</span>
                                                            </>
                                                        )}
                                                    </div>

                                                    <div className="flex items-center gap-1 opacity-50 hover:opacity-100 transition-opacity">
                                                        {!isEditing && (
                                                            <>
                                                                <button onClick={() => handleCreateGoalInSection(section.id)} className="p-1.5 text-stone-400 hover:text-white hover:bg-stone-800 rounded" title="Ajouter Objectif">
                                                                    <Plus size={14} />
                                                                </button>
                                                                <button onClick={() => { setEditingSectionId(section.id); setSectionTitleEdit(section.title); }} className="p-1.5 text-stone-400 hover:text-blue-400 hover:bg-blue-900/20 rounded" title="Modifier Section">
                                                                    <Edit2 size={14} />
                                                                </button>
                                                                <button onClick={() => handleDeleteSection(section.id)} className="p-1.5 text-stone-400 hover:text-red-400 hover:bg-red-900/20 rounded" title="Supprimer Section">
                                                                    <Trash2 size={14} />
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Goals in Section */}
                                                <div className="pl-2 space-y-2 min-h-[10px]">
                                                    {sectionGoals.length > 0 ? (
                                                        sectionGoals.map(node => (
                                                            <GoalNodeItem 
                                                                key={node.id} 
                                                                node={node} 
                                                                depth={0} 
                                                                onAction={handleNodeAction} 
                                                                onDragStart={handleDragStart}
                                                                onDragEnd={handleDragEnd}
                                                                onMove={handleMoveNode} 
                                                            />
                                                        ))
                                                    ) : (
                                                        <div className="p-4 border-2 border-dashed border-stone-800 rounded-xl text-center text-xs text-stone-600 italic">
                                                            Glissez des objectifs ici ou cliquez sur +
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {/* --- SANS SECTION (Uncategorized) --- */}
                                    <div 
                                        className="space-y-2 opacity-80"
                                        onDragOver={(e) => { e.preventDefault(); }} 
                                        onDrop={(e) => handleDropOnSection(e, undefined)}
                                    >
                                        <div className="flex items-center justify-between p-3 rounded-lg border-l-4 border-stone-700 bg-stone-900/30">
                                            <h3 className="font-bold uppercase tracking-widest text-xs text-stone-500">Sans Section</h3>
                                            <button onClick={() => handleCreateGoalInSection(undefined)} className="p-1.5 text-stone-500 hover:text-white hover:bg-stone-800 rounded">
                                                <Plus size={14} />
                                            </button>
                                        </div>
                                        <div className="pl-2 space-y-2">
                                            {uncategorizedGoals.map(node => (
                                                <GoalNodeItem 
                                                    key={node.id} 
                                                    node={node} 
                                                    depth={0} 
                                                    onAction={handleNodeAction} 
                                                    onDragStart={handleDragStart}
                                                    onDragEnd={handleDragEnd}
                                                    onMove={handleMoveNode} 
                                                />
                                            ))}
                                            {uncategorizedGoals.length === 0 && sections.length > 0 && (
                                                <p className="text-[10px] text-stone-700 text-center italic py-2">Tout est rangé.</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Add New Section Button */}
                                    <button 
                                        onClick={handleAddSection}
                                        className="w-full py-3 border-2 border-dashed border-stone-800 rounded-xl text-stone-500 hover:text-stone-300 hover:border-stone-600 transition-colors flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest"
                                    >
                                        <Plus size={16} /> Nouvelle Section
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* CHESTS */}
                    {viewMode === 'chests' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in zoom-in-95 duration-300">
                            {CHESTS.map(chest => {
                                const staticImg = chest.staticImage;
                                const generatedImg = chestImages[chest.id];
                                const imageSrc = staticImg || generatedImg;
                                const hasImage = !!imageSrc;
                                const isLoading = loadingImageId === chest.id;

                                return (
                                    <div key={chest.id} onClick={() => handleBuyChest(chest)} className={`group relative p-1 rounded-3xl transition-all duration-300 hover:scale-[1.02] cursor-pointer`}>
                                        <div className={`absolute inset-0 rounded-3xl blur opacity-20 group-hover:opacity-50 transition-opacity ${chest.visualClass}`}></div>
                                        <div className="relative h-full bg-stone-950 rounded-[22px] border border-stone-800 p-6 overflow-hidden flex flex-col items-center text-center">
                                            
                                            {/* VISUAL AREA */}
                                            <div className={`w-32 h-32 mb-4 rounded-2xl flex items-center justify-center shadow-inner ${chest.visualClass} bg-opacity-20 relative overflow-hidden`}>
                                                {isLoading ? (
                                                    <Loader2 className="animate-spin text-white" size={32} />
                                                ) : hasImage ? (
                                                    <img src={imageSrc} alt={chest.name} className="w-full h-full object-cover transition-transform duration-700 hover:scale-110" />
                                                ) : (
                                                    <div className={`transform transition-transform group-hover:scale-110 duration-500 ${chest.color}`}>
                                                        {chest.icon}
                                                    </div>
                                                )}
                                                
                                                {/* GENERATE BUTTON */}
                                                {!staticImg && !hasImage && !isLoading && (
                                                    <button 
                                                        onClick={(e) => { e.stopPropagation(); generateChestVisual(chest.id, chest.visualPrompt); }}
                                                        className="absolute bottom-1 right-1 p-1.5 bg-stone-900/80 rounded-lg text-stone-400 hover:text-white hover:bg-indigo-600 transition-colors opacity-0 group-hover:opacity-100"
                                                        title="Matérialiser (IA)"
                                                    >
                                                        <ImageIcon size={14} />
                                                    </button>
                                                )}
                                            </div>

                                            <h3 className={`text-xl font-black uppercase tracking-wider mb-2 ${chest.color}`}>{chest.name}</h3>
                                            <p className="text-stone-400 text-sm mb-4 min-h-[40px]">{chest.description}</p>
                                            
                                            <div className="mt-auto w-full">
                                                <ModernBuyButton 
                                                    price={chest.price} 
                                                    currency={chest.currency} 
                                                    label="OUVRIR" 
                                                    onClick={(e) => { e.stopPropagation(); handleBuyChest(chest); }} 
                                                />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* SHOP (TEMPLATES) */}
                    {viewMode === 'shop' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in slide-in-from-right-8">
                            {getSortedItems(TEMPLATES).map(tpl => (
                                <div key={tpl.id} className="relative group bg-stone-950 border border-stone-800 p-6 rounded-2xl hover:border-indigo-500/50 transition-all cursor-pointer">
                                    <div className="flex items-start gap-4 mb-4">
                                        <div className={`shrink-0 ${tpl.image ? 'w-20 h-20' : 'p-4'} bg-stone-900 rounded-xl border border-stone-800 group-hover:scale-105 transition-transform text-indigo-400 overflow-hidden`}>
                                            {tpl.image ? (
                                                <img src={tpl.image} alt={tpl.name} className="w-full h-full object-cover" />
                                            ) : (
                                                tpl.icon
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="text-lg font-bold text-white uppercase">{tpl.name}</h4>
                                            <p className="text-stone-500 text-sm">{tpl.description}</p>
                                        </div>
                                    </div>
                                    <ModernBuyButton 
                                        price={tpl.price} 
                                        currency={tpl.currency} 
                                        label="ACQUÉRIR" 
                                        onClick={() => installTemplate(tpl.id, tpl.price)} 
                                    />
                                </div>
                            ))}
                        </div>
                    )}

                    {/* POTIONS */}
                    {viewMode === 'potions' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-right-8">
                             {getSortedItems(POTIONS).map(potion => {
                                 const isLocked = potion.minLevel && currentLevel < potion.minLevel;
                                 return (
                                    <div key={potion.id} onClick={() => !isLocked && buyItem(potion)} className={`relative group p-6 rounded-3xl border-2 transition-all cursor-pointer flex flex-col items-center text-center ${RARITY_STYLES[potion.rarity]} ${isLocked ? 'opacity-50 grayscale' : ''}`}>
                                        <div className="absolute top-3 right-3 flex flex-col items-end gap-1">
                                            {potion.minLevel && (
                                                <span className={`text-[10px] font-black px-2 py-0.5 rounded bg-black/50 ${isLocked ? 'text-red-400' : 'text-emerald-400'}`}>
                                                    LVL {potion.minLevel}
                                                </span>
                                            )}
                                            <span className="text-[9px] uppercase font-bold px-2 py-0.5 rounded bg-black/30">
                                                {potion.rarity}
                                            </span>
                                        </div>

                                        <div className={`mb-4 group-hover:scale-110 transition-transform duration-300 rounded-full border-4 border-black/20 shadow-inner overflow-hidden ${potion.image ? 'w-24 h-24 p-0' : 'p-4 bg-stone-900/50 text-4xl'}`}>
                                            {potion.image ? <img src={potion.image} alt={potion.name} className="w-full h-full object-cover" /> : potion.icon}
                                        </div>
                                        <h4 className="text-lg font-black mb-1 drop-shadow-md">{potion.name}</h4>
                                        <p className="text-xs opacity-80 mb-4">{potion.description}</p>
                                        
                                        <div className="w-full mt-auto">
                                            <ModernBuyButton 
                                                price={potion.price} 
                                                currency={potion.currency} 
                                                label={isLocked ? `Verrouillé` : "BOIRE"} 
                                                onClick={(e) => { e.stopPropagation(); buyItem(potion); }} 
                                                disabled={!!isLocked}
                                            />
                                        </div>
                                    </div>
                                 );
                             })}
                        </div>
                    )}

                    {/* AVATARS */}
                    {viewMode === 'avatars' && (
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 animate-in slide-in-from-right-8">
                             {getSortedItems(AVATARS).map(avatar => {
                                 const isOwned = profile.inventory.includes(avatar.id);
                                 const isEquipped = profile.avatar === avatar.value;
                                 const isLevelLocked = avatar.minLevel && currentLevel < avatar.minLevel;
                                 const isDependencyLocked = avatar.requiresItemId && !profile.inventory.includes(avatar.requiresItemId);
                                 const isLocked = isLevelLocked || isDependencyLocked;

                                 return (
                                    <div key={avatar.id} onClick={() => !isLocked && buyItem(avatar)} className={`relative group p-4 rounded-3xl border-2 transition-all cursor-pointer flex flex-col items-center text-center ${RARITY_STYLES[avatar.rarity]} ${isEquipped ? 'ring-2 ring-emerald-500 scale-105' : ''} ${isLocked ? 'opacity-50 grayscale' : ''}`}>
                                        
                                        {/* Status Indicators */}
                                        <div className="absolute top-2 right-2 flex flex-col gap-1 items-end z-10">
                                            {isLocked ? <Lock size={14} className="text-stone-400" /> : null}
                                            {avatar.minLevel && !isOwned && (
                                                <span className={`text-[8px] font-black px-1.5 py-0.5 rounded bg-black/50 ${currentLevel >= avatar.minLevel ? 'text-emerald-400' : 'text-red-400'}`}>
                                                    LVL {avatar.minLevel}
                                                </span>
                                            )}
                                        </div>

                                        <div className={`mb-3 group-hover:scale-110 transition-transform duration-500 overflow-hidden rounded-full border-4 border-black/20 shadow-lg ${avatar.image ? 'w-20 h-20' : 'text-5xl w-20 h-20 flex items-center justify-center bg-black/20'}`}>
                                            {avatar.image ? <img src={avatar.image} alt={avatar.name} className="w-full h-full object-cover" /> : avatar.icon}
                                        </div>
                                        <h4 className="text-xs font-black uppercase tracking-wider mb-1 truncate w-full drop-shadow-sm">{avatar.name}</h4>
                                        <p className="text-[10px] opacity-70 mb-3 line-clamp-2 h-6 leading-tight">{avatar.description}</p>
                                        
                                        {/* Requirement Text */}
                                        {isDependencyLocked && !isOwned && (
                                            <div className="text-[9px] text-red-400 font-bold mb-2 flex items-center justify-center gap-1">
                                                <LinkIcon size={8} /> 
                                                Requiert: {AVATARS.find(a => a.id === avatar.requiresItemId)?.name}
                                            </div>
                                        )}

                                        <div className="w-full mt-auto">
                                            {isOwned ? (
                                                <button className={`w-full py-2 text-[10px] font-black rounded-lg uppercase shadow-lg ${isEquipped ? 'bg-emerald-500 text-black' : 'bg-stone-800 text-stone-400'}`}>
                                                    {isEquipped ? 'ÉQUIPÉ' : 'POSSÉDÉ'}
                                                </button>
                                            ) : (
                                                <ModernBuyButton 
                                                    price={avatar.price} 
                                                    currency={avatar.currency} 
                                                    label={isLocked ? "Bloqué" : "ACHETER"} 
                                                    onClick={(e) => { e.stopPropagation(); buyItem(avatar); }} 
                                                    disabled={!!isLocked}
                                                />
                                            )}
                                        </div>
                                    </div>
                                 );
                             })}
                        </div>
                    )}

                    {/* BANNERS */}
                    {viewMode === 'banners' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-right-8">
                             {getSortedItems(BANNERS).map(banner => {
                                 // Fixed: Ensure 'bn_starter' is always considered owned for the UI check
                                 const isOwned = banner.id === 'bn_starter' || profile.inventory.includes(banner.id);
                                 const isEquipped = profile.banner === banner.value;
                                 const isLevelLocked = banner.minLevel && currentLevel < banner.minLevel;
                                 const isDependencyLocked = banner.requiresItemId && !profile.inventory.includes(banner.requiresItemId);
                                 const isLocked = isLevelLocked || isDependencyLocked;
                                 
                                 return (
                                    <div key={banner.id} onClick={() => !isLocked && buyItem(banner)} className={`relative group overflow-hidden rounded-3xl border-2 transition-all cursor-pointer h-48 flex flex-col justify-end ${RARITY_STYLES[banner.rarity]} ${isLocked ? 'opacity-60 grayscale' : ''}`}>
                                        
                                        {/* Visual Preview */}
                                        <div className={`absolute inset-0 ${banner.value || 'bg-stone-900'} group-hover:scale-105 transition-transform duration-700`}></div>
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent"></div>

                                        <div className="relative z-10 p-5 flex justify-between items-end gap-4">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    {banner.minLevel && (
                                                        <span className={`text-[10px] font-black px-2 py-0.5 rounded bg-black/60 backdrop-blur-sm ${currentLevel >= banner.minLevel ? 'text-emerald-400' : 'text-red-400'}`}>
                                                            LVL {banner.minLevel}
                                                        </span>
                                                    )}
                                                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-black/60 text-white/80">
                                                        {banner.rarity}
                                                    </span>
                                                </div>
                                                <h4 className="text-2xl font-black text-white uppercase tracking-tight shadow-black drop-shadow-md">{banner.name}</h4>
                                                
                                                {/* Dependency Alert */}
                                                {isDependencyLocked && !isOwned ? (
                                                    <p className="text-xs text-red-400 font-bold mt-1 flex items-center gap-1 bg-black/50 w-fit px-2 py-1 rounded">
                                                        <LinkIcon size={10} />
                                                        Requiert: {[...AVATARS, ...BANNERS].find(i => i.id === banner.requiresItemId)?.name}
                                                    </p>
                                                ) : (
                                                    <p className="text-xs text-stone-300 line-clamp-1 mb-2">{banner.description}</p>
                                                )}
                                            </div>

                                            <div className="w-32 shrink-0">
                                                {isOwned ? (
                                                    <button 
                                                        // Added Explicit onClick handler for the owned button to ensure equipping works
                                                        onClick={(e) => { e.stopPropagation(); buyItem(banner); }}
                                                        className={`w-full py-2 text-[10px] font-bold rounded-lg uppercase ${isEquipped ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/50' : 'bg-black/50 backdrop-blur text-stone-300 border border-stone-600 hover:bg-black/80'}`}
                                                    >
                                                        {isEquipped ? 'ACTIVE' : 'ACTIVER'}
                                                    </button>
                                                ) : (
                                                    <ModernBuyButton 
                                                        price={banner.price} 
                                                        currency={banner.currency} 
                                                        label={isLocked ? "Bloqué" : "ACHETER"} 
                                                        onClick={(e) => { e.stopPropagation(); buyItem(banner); }} 
                                                        disabled={!!isLocked}
                                                    />
                                                )}
                                            </div>
                                        </div>
                                        {isLocked && (
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px] z-20">
                                                <Lock size={48} className="text-white/50" />
                                            </div>
                                        )}
                                    </div>
                                 );
                             })}
                        </div>
                    )}

                     {viewMode === 'archive' && (
                        <div className="space-y-4 animate-in slide-in-from-bottom-4">
                            <h3 className="text-xl font-bold text-stone-500 uppercase tracking-widest">Archives</h3>
                            {/* Render all archived nodes (flattened) so children are visible here too */}
                            {allArchivedGoals.map(g => (
                                <div key={g.id} className="p-4 bg-stone-900/50 border border-stone-800 rounded-xl opacity-70 flex justify-between items-center">
                                    <div>
                                        <h4 className="font-bold line-through decoration-stone-600 text-stone-500">{g.title}</h4>
                                        <p className="text-xs text-red-900">Expiré / Archivé</p>
                                    </div>
                                    <button onClick={() => handleNodeAction(g.id, 'restore')} className="text-emerald-500 flex items-center gap-1 hover:underline">
                                        <RotateCcw size={16}/> Restaurer
                                    </button>
                                </div>
                            ))}
                            {allArchivedGoals.length === 0 && (
                                <p className="text-stone-500 italic text-sm">Aucune archive.</p>
                            )}
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
};

export default GoalsView;
