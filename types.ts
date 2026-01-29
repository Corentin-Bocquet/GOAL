import React from 'react';

export enum Category {
  DEEP_WORK = 'Travail Profond',
  SHALLOW_WORK = 'Travail Léger',
  MEETING = 'Réunion',
  LEARNING = 'Apprentissage',
  ADMIN = 'Logistique',
  HEALTH = 'Sport / Santé',
  SOCIAL = 'Social',
  RELAXATION = 'Détente',
  DISTRACTION = 'Distraction',
  NOTHING = 'Rien fait',
  SLEEP = 'Sommeil'
}

export interface Shift {
  id: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  interval: number; // minutes
}

export interface DayConfig {
  date: string;
  shifts: Shift[];
}

export interface LogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  
  category: Category;
  description: string; // What was actually done
  
  // Planning / Intent
  plannedActivity?: string; 
  userIntention?: string;
  motivation?: string;

  // Gamification / Tracking
  focusScore: number; // 1-5
  energyScore: number; // 1-5
  satisfactionScore: number; // 1-5
  isFilled: boolean;
}

export interface AppSettings {
  dailyDeepWorkGoal: number; // hours
  dailyProductiveGoal: number; // hours
  notificationsEnabled: boolean;
  googleClientId?: string;
  googleApiKey?: string;
}

export interface User {
  id: string;
  username: string;
  password?: string; // Simple hash/local storage
  authMethod: 'local' | 'google';
  createdAt: number;
  avatar?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  dailyDeepWorkGoal: 4,
  dailyProductiveGoal: 8,
  notificationsEnabled: false
};

// --- GAMIFICATION TYPES ---

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export interface ShopItem {
    id: string;
    name: string;
    icon: React.ReactNode;
    image?: string;
    price: number;
    currency: 'coins' | 'gems';
    type: 'avatar' | 'title' | 'boost' | 'banner' | 'template' | 'potion';
    description: string;
    value?: string; // Avatar URL, Banner Class, Potion Multiplier
    rarity: ItemRarity;
    minLevel?: number;
    requiresItemId?: string;
}

export interface ActivePotion {
    id: string;
    name: string;
    multiplier: number;
    endTime: number;
}

export interface GamificationProfile {
    coins: number;
    gems: number;
    streak: number;
    lastLogin: string;
    inventory: string[]; // item IDs
    activePotions: ActivePotion[];
    
    // Customization
    avatar: string; // Emoji or Image URL
    banner: string; // CSS Class or Image URL
    
    // Progression
    unlockedBadges: string[];
    battlePassXp: number;
}

export interface Section {
    id: string;
    title: string;
    color: string;
}

export interface GoalNode {
    id: string;
    title: string;
    completed: boolean;
    progress: number; // 0-100
    children: GoalNode[];
    type: 'quest' | 'milestone' | 'task';
    xpValue: number;
    rarity?: ItemRarity;
    
    // Dates
    startDate?: string;
    deadline?: string;
    startTime?: string;
    endTime?: string;

    // Optional: Boost
    boostActive?: boolean;
    boostEndTime?: number;

    // Organization
    sectionId?: string;

    // New Properties for Task Management
    durationMinutes?: number;
    imageUrl?: string;
    isArchived?: boolean;
}

// --- WORLD & ARENA TYPES ---

export interface ArenaReward {
    type: 'chest' | 'coins' | 'gems' | 'xp';
    value: number;
    chance: number;
}

export interface ArenaTier {
    id: string;
    name: string;
    minTrophies: number;
    maxTrophies: number;
    color: string;
    iconName: string;
    visualBg: string;
    description: string;
    milestones: number[]; // Trophies milestones for rewards
}

export interface World {
    id: string;
    name: string;
    description: string;
    minTrophies: number;
    maxTrophies: number;
    color: string;
    arenas: ArenaTier[];
}

// --- BUDGET TYPES ---

export type RecurrenceType = 'mensuel' | 'hebdomadaire' | 'unique';

export interface FinancialItem {
    id: string;
    label: string;
    amount: number;
    type: 'income' | 'expense';
    recurrence: RecurrenceType;
    startDate: string;
    endDate?: string;
    dayOfMonth?: number; // 1-31
}

export interface BudgetConfig {
    monthlyNetSalary: number;
    salaryDayOfMonth: number;
    initialBalance: number;
    currency: string;
}

// COLORS
export const CATEGORY_COLORS: Record<Category, string> = {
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