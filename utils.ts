
import { LogEntry, Category, AppSettings, DayConfig, Shift } from './types';

export const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseTime = (time: string): number => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

export const formatTime = (minutes: number): string => {
  let h = Math.floor(minutes / 60);
  let m = minutes % 60;
  
  // Handle overflow (24:00 -> 00:00)
  if (h >= 24) h = h % 24;

  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
};

export const addMinutes = (time: string, minsToAdd: number): string => {
  const currentMinutes = parseTime(time);
  return formatTime(currentMinutes + minsToAdd);
};

export const generateSlotsFromShifts = (shifts: Shift[], date: string): LogEntry[] => {
  const logs: LogEntry[] = [];

  shifts.forEach(shift => {
    let currentMin = parseTime(shift.startTime);
    const endMin = parseTime(shift.endTime);
    const interval = shift.interval;

    // Safety check to prevent infinite loops
    if (interval <= 0) return;

    while (currentMin < endMin) {
      const startTime = formatTime(currentMin);
      let nextMin = currentMin + interval;
      
      // Don't exceed shift end time
      if (nextMin > endMin) nextMin = endMin;
      
      const endTime = formatTime(nextMin);
      const duration = nextMin - currentMin;

      logs.push(createEmptyLog(date, startTime, endTime, duration));
      currentMin = nextMin;
    }
  });

  return logs.sort((a, b) => parseTime(a.startTime) - parseTime(b.startTime));
};

export const createEmptyLog = (date: string, startTime: string, endTime: string, durationMinutes: number): LogEntry => ({
  id: `${date}-${startTime}`,
  date,
  startTime,
  endTime,
  durationMinutes,
  category: Category.NOTHING,
  description: '',
  plannedActivity: '',
  userIntention: '',
  motivation: '',
  focusScore: 3,
  energyScore: 3,
  satisfactionScore: 3,
  isFilled: false,
});

export const getDayLogs = (
  allLogs: LogEntry[], 
  date: string, 
  dayConfig?: DayConfig
): LogEntry[] => {
  const existingDayLogs = allLogs.filter(l => l.date === date);
  
  if (!dayConfig) {
    return existingDayLogs;
  }

  // 1. Generate the base template from config
  const generatedTemplate = generateSlotsFromShifts(dayConfig.shifts, date);
  
  // 2. Merge existing logs into the template
  let mergedLogs = generatedTemplate.map(templateLog => {
    const existing = existingDayLogs.find(l => l.startTime === templateLog.startTime);
    if (existing) return existing;
    return templateLog;
  });

  // 3. Add logs that might exist but weren't in the template
  existingDayLogs.forEach(exLog => {
      if (!mergedLogs.find(m => m.startTime === exLog.startTime)) {
          mergedLogs.push(exLog);
      }
  });

  // 4. Sort by time
  mergedLogs.sort((a, b) => parseTime(a.startTime) - parseTime(b.startTime));

  // 5. Filter overlaps (The "Merging" Logic)
  const finalLogs: LogEntry[] = [];
  let coveredUntil = -1; // Time in minutes

  for (const log of mergedLogs) {
      const logStart = parseTime(log.startTime);
      
      if (logStart >= coveredUntil) {
          finalLogs.push(log);
          coveredUntil = logStart + log.durationMinutes;
      } 
  }

  return finalLogs;
};

export const calculateProductivityScore = (logs: LogEntry[]): number => {
  const filledLogs = logs.filter(l => l.isFilled);
  if (filledLogs.length === 0) return 0;

  let totalScore = 0;
  let totalDuration = 0;

  filledLogs.forEach(log => {
    let multiplier = 1;
    if (log.category === Category.DEEP_WORK) multiplier = 1.5;
    if (log.category === Category.DISTRACTION || log.category === Category.NOTHING) multiplier = 0.2;
    if (log.category === Category.SHALLOW_WORK) multiplier = 1;
    
    const durationWeight = log.durationMinutes / 30; 
    
    totalScore += ((log.focusScore + log.satisfactionScore) * multiplier) * durationWeight;
    totalDuration += durationWeight;
  });

  if (totalDuration === 0) return 0;

  const averageScore = totalScore / totalDuration;
  return Math.min(100, Math.round((averageScore / 15) * 100));
};

export const calculateMedian = (values: number[]): number => {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

export const splitLogsByHour = (logs: LogEntry[]): { hour: number, duration: number, category: Category }[] => {
    const hourlyData: { hour: number, duration: number, category: Category }[] = [];

    logs.forEach(log => {
        if (!log.isFilled) return;
        
        let currentMin = parseTime(log.startTime);
        const endMin = parseTime(log.endTime);
        const category = log.category;

        while (currentMin < endMin) {
            const currentHour = Math.floor(currentMin / 60);
            const nextHourMin = (currentHour + 1) * 60;
            
            const segmentEnd = Math.min(endMin, nextHourMin);
            const duration = segmentEnd - currentMin;

            if (duration > 0) {
                hourlyData.push({
                    hour: currentHour,
                    duration: duration,
                    category: category
                });
            }

            currentMin = segmentEnd;
        }
    });

    return hourlyData;
};

export const getRangeLogs = (allLogs: LogEntry[], endDate: string, range: 'day' | 'week' | 'month' | 'year') => {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    
    let start = new Date(endDate);
    
    if (range === 'day') {
        start.setHours(0, 0, 0, 0);
    } else if (range === 'week') {
        start.setDate(start.getDate() - 6);
        start.setHours(0,0,0,0);
    } else if (range === 'month') {
        start.setDate(start.getDate() - 29);
        start.setHours(0,0,0,0);
    } else if (range === 'year') {
        start.setDate(start.getDate() - 364);
        start.setHours(0,0,0,0);
    }

    return allLogs.filter(l => {
        const logDate = new Date(l.date);
        return logDate >= start && logDate <= end;
    });
};

// --- Simple AI/Heuristic for Calendar Mapping ---

export const guessCategoryFromTitle = (title: string): Category => {
    const t = title.toLowerCase();
    
    if (t.includes('sport') || t.includes('gym') || t.includes('yoga') || t.includes('run') || t.includes('manger') || t.includes('repas') || t.includes('dej')) return Category.HEALTH;
    if (t.includes('dormir') || t.includes('sieste')) return Category.SLEEP;
    if (t.includes('réunion') || t.includes('point') || t.includes('meeting') || t.includes('call') || t.includes('zoom') || t.includes('meet')) return Category.MEETING;
    if (t.includes('mail') || t.includes('admin') || t.includes('facture') || t.includes('logistique') || t.includes('courses')) return Category.ADMIN;
    if (t.includes('lire') || t.includes('cours') || t.includes('apprendre') || t.includes('tuto')) return Category.LEARNING;
    if (t.includes('apéro') || t.includes('verre') || t.includes('famille') || t.includes('amis') || t.includes('soirée')) return Category.SOCIAL;
    if (t.includes('netflix') || t.includes('jeu') || t.includes('film') || t.includes('youtube')) return Category.DISTRACTION;
    if (t.includes('pause') || t.includes('café') || t.includes('detente')) return Category.RELAXATION;
    
    if (t.includes('code') || t.includes('projet') || t.includes('redaction') || t.includes('deep') || t.includes('focus')) return Category.DEEP_WORK;

    return Category.SHALLOW_WORK; // Default for calendar events
};

// --- Pattern Analysis & Smart Suggestions ---

export interface Suggestion {
    description: string;
    category: Category;
    confidence: number;
}

export const analyzeAndSuggest = (allLogs: LogEntry[], timeSlot: string, currentDate: string): Suggestion | null => {
    // 1. Filter valid past logs
    const validLogs = allLogs.filter(l => l.isFilled && l.description && l.description.trim().length > 2);
    if (validLogs.length === 0) return null;

    const targetMin = parseTime(timeSlot);
    const dayOfWeek = new Date(currentDate).getDay();

    const frequencyMap: Record<string, { count: number, category: Category }> = {};

    validLogs.forEach(log => {
        const logMin = parseTime(log.startTime);
        const logDay = new Date(log.date).getDay();
        const diff = Math.abs(logMin - targetMin);

        let weight = 0;

        // Pattern 1: Same time of day (+/- 30 mins)
        if (diff <= 15) weight += 10;
        else if (diff <= 30) weight += 8;
        else if (diff <= 60) weight += 4;
        else return; 

        // Pattern 2: Same day of week bonus
        if (logDay === dayOfWeek) weight += 5;

        // Pattern 3: Recent bias (last 7 days)
        const daysDiff = (new Date(currentDate).getTime() - new Date(log.date).getTime()) / (1000 * 3600 * 24);
        if (daysDiff < 7 && daysDiff > 0) weight += 3;

        const key = log.description.toLowerCase().trim();
        
        if (!frequencyMap[key]) {
            frequencyMap[key] = { count: 0, category: log.category };
        }
        frequencyMap[key].count += weight;
    });

    let bestKey = '';
    let maxScore = 0;

    Object.entries(frequencyMap).forEach(([key, data]) => {
        if (data.count > maxScore) {
            maxScore = data.count;
            bestKey = key;
        }
    });

    if (maxScore > 8 && bestKey) { 
        const displayDesc = bestKey.charAt(0).toUpperCase() + bestKey.slice(1);
        return {
            description: displayDesc,
            category: frequencyMap[bestKey].category,
            confidence: maxScore
        };
    }

    return null;
};

export const getHabitStats = (allLogs: LogEntry[]) => {
    const filled = allLogs.filter(l => l.isFilled && l.category !== Category.NOTHING);
    
    const timeRanges = {
        morning: { label: 'Matin (06h-12h)', start: 360, end: 720, counts: {} as Record<string, number> },
        afternoon: { label: 'Après-midi (12h-18h)', start: 720, end: 1080, counts: {} as Record<string, number> },
        evening: { label: 'Soir (18h-00h)', start: 1080, end: 1440, counts: {} as Record<string, number> },
    };

    filled.forEach(log => {
        const start = parseTime(log.startTime);
        let rangeKey: keyof typeof timeRanges | null = null;
        
        if (start >= 360 && start < 720) rangeKey = 'morning';
        else if (start >= 720 && start < 1080) rangeKey = 'afternoon';
        else if (start >= 1080 && start < 1440) rangeKey = 'evening';

        if (rangeKey) {
            const cat = log.category;
            timeRanges[rangeKey].counts[cat] = (timeRanges[rangeKey].counts[cat] || 0) + 1;
        }
    });

    const habits = Object.keys(timeRanges).map(key => {
        const k = key as keyof typeof timeRanges;
        const counts = timeRanges[k].counts;
        const topCat = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
        
        return {
            range: timeRanges[k].label,
            topCategory: topCat ? (topCat[0] as Category) : null,
            count: topCat ? topCat[1] : 0
        };
    });

    return habits;
};

// --- ICS PARSER (For Manual Import) ---
export const parseICS = (icsContent: string) => {
    const events: any[] = [];
    const lines = icsContent.split(/\r\n|\n|\r/);
    let currentEvent: any = null;

    lines.forEach(line => {
        if (line.startsWith('BEGIN:VEVENT')) {
            currentEvent = {};
        } else if (line.startsWith('END:VEVENT')) {
            if (currentEvent) events.push(currentEvent);
            currentEvent = null;
        } else if (currentEvent) {
            const [key, ...valueParts] = line.split(':');
            const value = valueParts.join(':');
            
            if (key.startsWith('SUMMARY')) currentEvent.summary = value;
            if (key.startsWith('DESCRIPTION')) currentEvent.description = value;
            if (key.startsWith('DTSTART')) currentEvent.start = value;
            if (key.startsWith('DTEND')) currentEvent.end = value;
        }
    });

    // Helper to format ICS date string (YYYYMMDDTHHMMSSZ) to ISO
    const formatICSDate = (icsDate: string) => {
        if (!icsDate) return null;
        // Handle value params (e.g. DTSTART;VALUE=DATE:20230101)
        const cleanDate = icsDate.split(':').pop() || ''; 
        
        if (cleanDate.length === 8) {
            // YYYYMMDD
            return { date: `${cleanDate.slice(0,4)}-${cleanDate.slice(4,6)}-${cleanDate.slice(6,8)}` };
        }
        
        // YYYYMMDDTHHMMSS...
        const year = cleanDate.slice(0,4);
        const month = cleanDate.slice(4,6);
        const day = cleanDate.slice(6,8);
        const hour = cleanDate.slice(9,11);
        const min = cleanDate.slice(11,13);
        const sec = cleanDate.slice(13,15);
        
        return { dateTime: `${year}-${month}-${day}T${hour}:${min}:${sec}` };
    };

    return events.map(e => ({
        id: Math.random().toString(36),
        summary: e.summary,
        description: e.description,
        start: formatICSDate(e.start),
        end: formatICSDate(e.end),
        htmlLink: '#',
    }));
};
