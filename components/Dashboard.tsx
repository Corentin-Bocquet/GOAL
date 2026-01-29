
import React, { useState, useMemo } from 'react';
import { LogEntry, Category, AppSettings, CATEGORY_COLORS } from '../types';
import { getRangeLogs, calculateProductivityScore } from '../utils';
import { 
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, 
    PieChart, Pie, LineChart, Line, CartesianGrid, Legend 
} from 'recharts';
import { TrendingUp, Battery, AlertTriangle, Clock, Activity, Share2, BrainCircuit } from 'lucide-react';

interface DashboardProps {
  currentDate: string;
  allLogs: LogEntry[];
  settings: AppSettings;
  dayConfig?: any;
  isDarkMode?: boolean;
}

const Dashboard: React.FC<DashboardProps> = ({ currentDate, allLogs, settings }) => {
  const [range, setRange] = useState<'day' | 'week' | 'month' | 'year'>('day');
  
  const { kpiData, chartsData } = useMemo(() => {
      const rangeLogs = getRangeLogs(allLogs, currentDate, range);
      const filledLogs = rangeLogs.filter(l => l.isFilled);
      
      const totalMins = filledLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
      const deepMins = filledLogs.filter(l => l.category === Category.DEEP_WORK).reduce((acc, l) => acc + l.durationMinutes, 0);
      const wastedMins = filledLogs.filter(l => l.category === Category.DISTRACTION || l.category === Category.NOTHING).reduce((acc, l) => acc + l.durationMinutes, 0);
      const score = calculateProductivityScore(filledLogs);

      // Simple Chart Data Gen
      const categoryData = Object.values(Category).map(cat => ({
        name: cat, value: filledLogs.filter(l => l.category === cat).reduce((acc, l) => acc + l.durationMinutes, 0) / 60
      })).filter(d => d.value > 0);

      const trendData = rangeLogs.map(l => ({ name: l.startTime, score: l.focusScore * 20 })).slice(0, 20); // Simplified

      return {
          kpiData: { score, deep: (deepMins/60).toFixed(1), wasted: (wastedMins/60).toFixed(1), total: (totalMins/60).toFixed(1) },
          chartsData: { category: categoryData, trend: trendData }
      };
  }, [currentDate, allLogs, range]);

  return (
    <div className="w-full max-w-6xl mx-auto pb-20 space-y-8 animate-in fade-in duration-500">
      
      <div className="flex justify-between items-end">
        <div>
            <h2 className="text-3xl font-black text-stone-100 uppercase tracking-widest">Analytics</h2>
            <p className="text-stone-500 font-mono text-xs">PERFORMANCE MONITORING</p>
        </div>
        <div className="flex bg-stone-900 border border-stone-800 p-1 rounded-lg">
            {(['day', 'week', 'month', 'year'] as const).map(r => (
                <button key={r} onClick={() => setRange(r)} className={`px-4 py-1 text-xs font-bold uppercase rounded ${range === r ? 'bg-stone-100 text-black' : 'text-stone-500 hover:text-white'}`}>
                    {r}
                </button>
            ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Score" value={kpiData.score} unit="PTS" icon={<TrendingUp/>} color="emerald" />
        <KpiCard title="Deep Work" value={kpiData.deep} unit="HRS" icon={<Battery/>} color="blue" />
        <KpiCard title="Perte" value={kpiData.wasted} unit="HRS" icon={<AlertTriangle/>} color="red" />
        <KpiCard title="Total" value={kpiData.total} unit="HRS" icon={<Clock/>} color="stone" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-stone-900/50 border border-stone-800 p-6 rounded-2xl">
              <h3 className="text-sm font-bold text-stone-400 uppercase mb-6 flex items-center gap-2"><Activity size={16}/> Distribution Activité</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={chartsData.category} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" stroke="none">
                            {chartsData.category.map((e, i) => <Cell key={i} fill={CATEGORY_COLORS[e.name as Category] ? CATEGORY_COLORS[e.name as Category].match(/bg-(.*?)-/)?.[0]?.replace('bg-', '').replace('-', '') || '#555' : '#555'} />)}
                        </Pie>
                        <Tooltip contentStyle={{backgroundColor: '#1c1917', border: '1px solid #333', color: '#fff'}} />
                    </PieChart>
                </ResponsiveContainer>
              </div>
          </div>
          
          <div className="bg-stone-900/50 border border-stone-800 p-6 rounded-2xl">
              <h3 className="text-sm font-bold text-stone-400 uppercase mb-6 flex items-center gap-2"><TrendingUp size={16}/> Tendance Focus</h3>
              <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartsData.trend}>
                          <CartesianGrid stroke="#333" strokeDasharray="3 3" vertical={false} />
                          <XAxis hide />
                          <Tooltip contentStyle={{backgroundColor: '#1c1917', border: '1px solid #333', color: '#fff'}} />
                          <Line type="step" dataKey="score" stroke="#10b981" strokeWidth={2} dot={false} />
                      </LineChart>
                  </ResponsiveContainer>
              </div>
          </div>
      </div>
    </div>
  );
};

const KpiCard: React.FC<{title: string, value: string | number, unit: string, icon: any, color: string}> = ({title, value, unit, icon, color}) => (
    <div className={`p-5 bg-stone-900/40 border border-stone-800 rounded-xl relative overflow-hidden group hover:border-${color}-500/50 transition-colors`}>
        <div className={`absolute top-0 right-0 p-3 opacity-20 group-hover:opacity-50 transition-opacity text-${color}-500`}>{icon}</div>
        <p className="text-[10px] font-bold text-stone-500 uppercase tracking-widest">{title}</p>
        <div className="flex items-baseline gap-1 mt-2">
            <span className={`text-3xl font-black text-stone-200 group-hover:text-${color}-400 transition-colors`}>{value}</span>
            <span className="text-[10px] font-mono text-stone-600">{unit}</span>
        </div>
    </div>
);

export default Dashboard;
