
import React, { useState, useEffect, useMemo } from 'react';
import { FinancialItem, BudgetConfig, RecurrenceType, User } from '../types';
import { Plus, Trash2, DollarSign, Wallet, TrendingUp, TrendingDown, AlertTriangle, Save, RefreshCw, Calendar as CalendarIcon } from 'lucide-react';
import { 
    ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, Area 
} from 'recharts';

interface ExpensesViewProps {
    user: User;
}

const ExpensesView: React.FC<ExpensesViewProps> = ({ user }) => {
    // --- State ---
    const [config, setConfig] = useState<BudgetConfig>({
        monthlyNetSalary: 2000,
        salaryDayOfMonth: 27,
        initialBalance: 0,
        currency: '€'
    });
    
    const [items, setItems] = useState<FinancialItem[]>([]);
    const [viewMode, setViewMode] = useState<'month' | 'year' | 'week'>('month');
    const [activeTab, setActiveTab] = useState<'dashboard' | 'edit'>('dashboard');

    // --- Persistence ---
    useEffect(() => {
        const savedConfig = localStorage.getItem(`budget_config_${user.id}`);
        const savedItems = localStorage.getItem(`budget_items_${user.id}`);
        if (savedConfig) setConfig(JSON.parse(savedConfig));
        if (savedItems) setItems(JSON.parse(savedItems));
    }, [user.id]);

    const saveAll = () => {
        localStorage.setItem(`budget_config_${user.id}`, JSON.stringify(config));
        localStorage.setItem(`budget_items_${user.id}`, JSON.stringify(items));
        alert("Données sauvegardées !");
    };

    // --- Form Management ---
    const addItem = (type: 'income' | 'expense') => {
        const newItem: FinancialItem = {
            id: Math.random().toString(36).substr(2, 9),
            label: type === 'income' ? 'Nouveau Revenu' : 'Nouvelle Dépense',
            amount: 0,
            type,
            recurrence: 'mensuel',
            startDate: new Date().toISOString().split('T')[0],
            dayOfMonth: 1
        };
        setItems([...items, newItem]);
    };

    const updateItem = (id: string, field: keyof FinancialItem, value: any) => {
        setItems(items.map(i => i.id === id ? { ...i, [field]: value } : i));
    };

    const removeItem = (id: string) => {
        setItems(items.filter(i => i.id !== id));
    };

    // --- Cashflow Logic ---
    const cashflowData = useMemo(() => {
        const data = [];
        const today = new Date();
        const daysToProject = viewMode === 'week' ? 90 : viewMode === 'month' ? 365 : 730; // 3 months, 1 year, 2 years
        
        let currentBalance = config.initialBalance;
        let minBalance = currentBalance;
        let runningDate = new Date(today);

        // Map for grouping by period (for charts)
        const groupedData: Record<string, { income: number, expense: number, balance: number, date: string, count: number }> = {};

        for (let i = 0; i < daysToProject; i++) {
            const dateStr = runningDate.toISOString().split('T')[0];
            const dayOfMonth = runningDate.getDate();
            const dayOfWeek = runningDate.getDay(); // 0 = Sunday

            let dailyIncome = 0;
            let dailyExpense = 0;

            // 1. Auto Salary
            if (dayOfMonth === config.salaryDayOfMonth) {
                dailyIncome += config.monthlyNetSalary;
            }

            // 2. Custom Items
            items.forEach(item => {
                const start = new Date(item.startDate);
                if (runningDate < start) return;
                if (item.endDate && runningDate > new Date(item.endDate)) return;

                let applies = false;
                if (item.recurrence === 'unique') {
                    applies = dateStr === item.startDate;
                } else if (item.recurrence === 'mensuel') {
                    applies = dayOfMonth === (item.dayOfMonth || start.getDate());
                } else if (item.recurrence === 'hebdomadaire') {
                    applies = dayOfWeek === start.getDay();
                }

                if (applies) {
                    if (item.type === 'income') dailyIncome += item.amount;
                    else dailyExpense += item.amount;
                }
            });

            currentBalance = currentBalance + dailyIncome - dailyExpense;
            if (currentBalance < minBalance) minBalance = currentBalance;

            // Grouping Logic for Charts
            let groupKey = dateStr;
            if (viewMode === 'month') {
                groupKey = dateStr.substring(0, 7); // YYYY-MM
            } else if (viewMode === 'week') {
                // Get ISO Week roughly
                const onejan = new Date(runningDate.getFullYear(), 0, 1);
                const week = Math.ceil((((runningDate.getTime() - onejan.getTime()) / 86400000) + onejan.getDay() + 1) / 7);
                groupKey = `S${week}-${runningDate.getFullYear()}`;
            }

            if (!groupedData[groupKey]) {
                groupedData[groupKey] = { income: 0, expense: 0, balance: 0, date: groupKey, count: 0 };
            }
            groupedData[groupKey].income += dailyIncome;
            groupedData[groupKey].expense += dailyExpense;
            groupedData[groupKey].balance = currentBalance; // End of period balance
            groupedData[groupKey].count++;

            runningDate.setDate(runningDate.getDate() + 1);
        }

        const chartData = Object.values(groupedData).map(d => ({
            ...d,
            net: d.income - d.expense
        }));

        return { chartData, minBalance, finalBalance: currentBalance };
    }, [config, items, viewMode]);

    const requiredSafety = cashflowData.minBalance < 0 ? Math.abs(cashflowData.minBalance) + 500 : 0;

    return (
        <div className="w-full max-w-6xl mx-auto space-y-6 pb-24 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white dark:bg-stone-900 p-6 rounded-2xl shadow-sm border border-stone-100 dark:border-stone-800 gap-4 transition-colors">
                <div>
                    <h2 className="text-2xl font-bold text-stone-800 dark:text-stone-100 flex items-center gap-2">
                        <Wallet className="text-emerald-600" />
                        Gestion Dépenses & Cashflow
                    </h2>
                    <p className="text-stone-500 dark:text-stone-400 text-sm mt-1">
                        Anticipez vos soldes et évitez le découvert.
                    </p>
                </div>
                <div className="flex bg-stone-100 dark:bg-stone-800 p-1 rounded-xl">
                    <button 
                        onClick={() => setActiveTab('dashboard')} 
                        className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'dashboard' ? 'bg-white dark:bg-stone-700 shadow-sm text-stone-800 dark:text-stone-100' : 'text-stone-500 hover:text-stone-700 dark:text-stone-400'}`}
                    >
                        Tableau de Bord
                    </button>
                    <button 
                         onClick={() => setActiveTab('edit')} 
                         className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'edit' ? 'bg-white dark:bg-stone-700 shadow-sm text-stone-800 dark:text-stone-100' : 'text-stone-500 hover:text-stone-700 dark:text-stone-400'}`}
                    >
                        Éditer Budget
                    </button>
                </div>
            </div>

            {/* Content Switch */}
            {activeTab === 'dashboard' ? (
                <div className="space-y-6">
                    {/* KPI Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-100 dark:border-stone-800 shadow-sm">
                            <p className="text-stone-500 dark:text-stone-400 text-xs font-bold uppercase">Solde Actuel (Estimé)</p>
                            <div className="text-3xl font-bold text-stone-800 dark:text-stone-100 mt-2">
                                {config.initialBalance.toFixed(2)} {config.currency}
                            </div>
                        </div>
                        <div className={`p-6 rounded-2xl border shadow-sm ${cashflowData.minBalance < 0 ? 'bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-800' : 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-800'}`}>
                            <p className="text-stone-500 dark:text-stone-400 text-xs font-bold uppercase flex items-center gap-2">
                                {cashflowData.minBalance < 0 ? <AlertTriangle size={14} className="text-red-500" /> : <TrendingUp size={14} className="text-emerald-500" />}
                                Point Bas (Projection)
                            </p>
                            <div className={`text-3xl font-bold mt-2 ${cashflowData.minBalance < 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                {cashflowData.minBalance.toFixed(2)} {config.currency}
                            </div>
                            {cashflowData.minBalance < 0 && (
                                <p className="text-xs text-red-500 mt-1 font-medium">Attention au découvert !</p>
                            )}
                        </div>
                        <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-100 dark:border-stone-800 shadow-sm">
                            <p className="text-stone-500 dark:text-stone-400 text-xs font-bold uppercase">Matelas de Sécurité Requis</p>
                            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-2">
                                {requiredSafety.toFixed(0)} {config.currency}
                            </div>
                            <p className="text-xs text-stone-400 mt-1">Pour ne jamais passer sous 0 (avec marge de 500)</p>
                        </div>
                    </div>

                    {/* Chart Section */}
                    <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-100 dark:border-stone-800 shadow-sm h-[500px] flex flex-col">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-bold text-stone-700 dark:text-stone-200">Projection Cashflow</h3>
                            <div className="flex gap-2 text-xs">
                                <button onClick={() => setViewMode('week')} className={`px-3 py-1 rounded-full border ${viewMode === 'week' ? 'bg-stone-800 text-white dark:bg-stone-100 dark:text-stone-900' : 'text-stone-500 dark:text-stone-400'}`}>Semaine</button>
                                <button onClick={() => setViewMode('month')} className={`px-3 py-1 rounded-full border ${viewMode === 'month' ? 'bg-stone-800 text-white dark:bg-stone-100 dark:text-stone-900' : 'text-stone-500 dark:text-stone-400'}`}>Mois</button>
                            </div>
                        </div>
                        <div className="flex-1 w-full min-h-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <ComposedChart data={cashflowData.chartData} margin={{top: 20, right: 30, left: 20, bottom: 5}}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" opacity={0.5} />
                                    <XAxis dataKey="date" fontSize={10} tickMargin={10} stroke="#a8a29e" />
                                    <YAxis yAxisId="left" fontSize={10} stroke="#a8a29e" />
                                    <YAxis yAxisId="right" orientation="right" fontSize={10} stroke="#a8a29e" />
                                    <Tooltip 
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                                        formatter={(value: any, name: string) => [`${parseFloat(value).toFixed(2)} ${config.currency}`, name === 'balance' ? 'Solde Fin Période' : name === 'income' ? 'Revenus' : name === 'expense' ? 'Dépenses' : name]}
                                        labelStyle={{ color: '#444', fontWeight: 'bold' }}
                                    />
                                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                                    <Bar yAxisId="left" dataKey="income" name="Revenus" fill="#059669" radius={[4, 4, 0, 0]} barSize={20} stackId="a" />
                                    <Bar yAxisId="left" dataKey="expense" name="Dépenses" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={20} stackId="a" />
                                    
                                    <Area yAxisId="right" type="monotone" dataKey="balance" name="Solde Cumulé" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.1} strokeWidth={3} dot={false} />
                                    <ReferenceLine yAxisId="right" y={0} stroke="red" strokeDasharray="3 3" />
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    {/* General Settings */}
                    <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-100 dark:border-stone-800 shadow-sm">
                        <h3 className="font-bold text-stone-800 dark:text-stone-100 mb-4 flex items-center gap-2">
                            <Save size={18} className="text-blue-500" /> Configuration Générale
                        </h3>
                        <div className="space-y-4">
                             <div>
                                <label className="block text-xs font-bold text-stone-500 dark:text-stone-400 uppercase mb-1">Salaire Net Mensuel</label>
                                <input 
                                    type="number" 
                                    value={config.monthlyNetSalary}
                                    onChange={(e) => setConfig({...config, monthlyNetSalary: parseFloat(e.target.value) || 0})}
                                    className="w-full p-2 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-stone-500 dark:text-stone-400 uppercase mb-1">Jour de versement (1-31)</label>
                                <input 
                                    type="number" min="1" max="31"
                                    value={config.salaryDayOfMonth}
                                    onChange={(e) => setConfig({...config, salaryDayOfMonth: parseInt(e.target.value) || 1})}
                                    className="w-full p-2 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-stone-500 dark:text-stone-400 uppercase mb-1">Solde Initial (Banque)</label>
                                <input 
                                    type="number"
                                    value={config.initialBalance}
                                    onChange={(e) => setConfig({...config, initialBalance: parseFloat(e.target.value) || 0})}
                                    className="w-full p-2 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg outline-none"
                                />
                            </div>
                            <button 
                                onClick={saveAll}
                                className="w-full bg-stone-800 dark:bg-stone-700 text-white py-2 rounded-xl font-medium hover:bg-stone-700 dark:hover:bg-stone-600 transition-colors"
                            >
                                Enregistrer Tout
                            </button>
                        </div>
                    </div>

                    {/* Items Lists */}
                    <div className="space-y-6">
                        {/* Incomes */}
                        <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-100 dark:border-stone-800 shadow-sm">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold text-emerald-700 dark:text-emerald-400">Revenus Complémentaires</h3>
                                <button onClick={() => addItem('income')} className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100"><Plus size={18}/></button>
                            </div>
                            <div className="space-y-3">
                                {items.filter(i => i.type === 'income').map(item => (
                                    <FinancialItemRow key={item.id} item={item} onUpdate={updateItem} onDelete={removeItem} />
                                ))}
                                {items.filter(i => i.type === 'income').length === 0 && <p className="text-sm text-stone-400 italic">Aucun revenu supplémentaire.</p>}
                            </div>
                        </div>

                         {/* Expenses */}
                         <div className="bg-white dark:bg-stone-900 p-6 rounded-2xl border border-stone-100 dark:border-stone-800 shadow-sm">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold text-red-700 dark:text-red-400">Charges & Dépenses</h3>
                                <button onClick={() => addItem('expense')} className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"><Plus size={18}/></button>
                            </div>
                             <div className="space-y-3">
                                {items.filter(i => i.type === 'expense').map(item => (
                                    <FinancialItemRow key={item.id} item={item} onUpdate={updateItem} onDelete={removeItem} />
                                ))}
                                {items.filter(i => i.type === 'expense').length === 0 && <p className="text-sm text-stone-400 italic">Aucune dépense récurrente.</p>}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// Sub-component for item row
const FinancialItemRow: React.FC<{ 
    item: FinancialItem, 
    onUpdate: (id: string, field: keyof FinancialItem, value: any) => void,
    onDelete: (id: string) => void
}> = ({ item, onUpdate, onDelete }) => {
    return (
        <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center bg-stone-50 dark:bg-stone-800/50 p-3 rounded-lg border border-stone-100 dark:border-stone-700">
            <input 
                type="text" 
                value={item.label} 
                onChange={(e) => onUpdate(item.id, 'label', e.target.value)}
                className="flex-1 bg-transparent font-medium text-sm outline-none min-w-[120px]"
                placeholder="Nom..."
            />
            <div className="flex items-center gap-2 w-full sm:w-auto">
                <input 
                    type="number" 
                    value={item.amount} 
                    onChange={(e) => onUpdate(item.id, 'amount', parseFloat(e.target.value))}
                    className="w-20 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded px-2 py-1 text-sm outline-none text-right"
                    placeholder="0.00"
                />
                <select 
                    value={item.recurrence}
                    onChange={(e) => onUpdate(item.id, 'recurrence', e.target.value)}
                    className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded px-2 py-1 text-xs outline-none"
                >
                    <option value="mensuel">Mensuel</option>
                    <option value="unique">Unique</option>
                    <option value="hebdomadaire">Hebdo</option>
                </select>
            </div>
            {item.recurrence === 'mensuel' && (
                 <div className="flex items-center gap-1 text-xs text-stone-400">
                    <span>Jour:</span>
                    <input 
                        type="number" min="1" max="31"
                        value={item.dayOfMonth || 1} 
                        onChange={(e) => onUpdate(item.id, 'dayOfMonth', parseInt(e.target.value))}
                        className="w-10 bg-transparent border-b border-stone-300 text-center"
                    />
                 </div>
            )}
             {item.recurrence === 'unique' && (
                 <input 
                    type="date"
                    value={item.startDate}
                    onChange={(e) => onUpdate(item.id, 'startDate', e.target.value)}
                    className="text-xs bg-transparent border-b border-stone-300 w-24"
                 />
            )}
            <button onClick={() => onDelete(item.id)} className="text-stone-400 hover:text-red-500 ml-auto sm:ml-0"><Trash2 size={16} /></button>
        </div>
    );
};

export default ExpensesView;
