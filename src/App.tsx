import React, { useState, useMemo } from 'react';
import { 
  Calculator, 
  Target, 
  TrendingUp, 
  AlertTriangle,
  BarChart2,
  Settings,
  LayoutDashboard,
  BrainCircuit,
  Info,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  TrendingDown
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';

type CategoryType = 'TKA' | 'TKDU' | 'TPA';

interface Subject {
  id: string;
  category: CategoryType;
  name: string;
  totalSoal: number;
  optionsCount: number;
  eliminatedCount: number;
  scoreCorrect: number;
  scoreWrong: number;
  scoreEmpty: number;
  targetBenar: number;
  ditembak: number;
}

const DEFAULT_SUBJECTS: Subject[] = [
  { id: 'fis', category: 'TKA', name: 'Fisika', totalSoal: 20, optionsCount: 5, eliminatedCount: 0, scoreCorrect: 4, scoreWrong: -1, scoreEmpty: 0, targetBenar: 3, ditembak: 17 },
  { id: 'matipa', category: 'TKA', name: 'Matematika IPA', totalSoal: 20, optionsCount: 5, eliminatedCount: 0, scoreCorrect: 4, scoreWrong: -1, scoreEmpty: 0, targetBenar: 4, ditembak: 16 },
  { id: 'matdas', category: 'TKDU', name: 'Matematika Dasar', totalSoal: 20, optionsCount: 5, eliminatedCount: 0, scoreCorrect: 4, scoreWrong: -1, scoreEmpty: 0, targetBenar: 6, ditembak: 14 },
  { id: 'bindo', category: 'TKDU', name: 'Bahasa Indonesia', totalSoal: 20, optionsCount: 5, eliminatedCount: 0, scoreCorrect: 4, scoreWrong: -1, scoreEmpty: 0, targetBenar: 14, ditembak: 6 },
  { id: 'bing', category: 'TKDU', name: 'Bahasa Inggris', totalSoal: 20, optionsCount: 5, eliminatedCount: 0, scoreCorrect: 4, scoreWrong: -1, scoreEmpty: 0, targetBenar: 12, ditembak: 8 },
  { id: 'tpa', category: 'TPA', name: 'Potensi (TPA)', totalSoal: 60, optionsCount: 5, eliminatedCount: 0, scoreCorrect: 1, scoreWrong: 0, scoreEmpty: 0, targetBenar: 45, ditembak: 15 },
];

function combinations(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  let c = 1;
  k = Math.min(k, n - k);
  for (let i = 0; i < k; i++) {
    c = c * (n - i) / (i + 1);
  }
  return c;
}

function binomialProb(n: number, k: number, p: number): number {
  return combinations(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'config' | 'guide'>('dashboard');
  const [subjects, setSubjects] = useState<Subject[]>(DEFAULT_SUBJECTS);
  
  // Dashboard states
  const [selectedChartId, setSelectedChartId] = useState<string>('fis');
  const [targetGuesses, setTargetGuesses] = useState<Record<string, number>>({
    'fis': 3, 'matipa': 4, 'matdas': 4, 'bindo': 2, 'bing': 2, 'tpa': 5
  });

  const handleSubjectChange = (id: string, field: keyof Subject, value: number) => {
    setSubjects(prev =>
      prev.map(sub => {
        if (sub.id === id) {
          const newSub = { ...sub, [field]: value };
          // Enforce relational logic between constraints
          if (field === 'targetBenar') {
            newSub.ditembak = Math.min(newSub.ditembak, newSub.totalSoal - newSub.targetBenar);
          } else if (field === 'ditembak') {
            newSub.ditembak = Math.min(value, newSub.totalSoal - newSub.targetBenar);
          } else if (field === 'totalSoal') {
            newSub.targetBenar = Math.min(newSub.targetBenar, value);
            newSub.ditembak = Math.min(newSub.ditembak, value - newSub.targetBenar);
          } else if (field === 'optionsCount') {
            newSub.eliminatedCount = Math.min(newSub.eliminatedCount, Math.max(0, value - 2));
          }
          return newSub;
        }
        return sub;
      })
    );
  };

  const handleTargetGuessChange = (id: string, val: number) => {
    setTargetGuesses(prev => ({ ...prev, [id]: val }));
  };

  const calculatedSubjects = useMemo(() => {
    return subjects.map(sub => {
      const activeOptionsCount = Math.max(1, sub.optionsCount - sub.eliminatedCount);
      const probPerGuess = 1 / activeOptionsCount;
      const eRightGuessCount = sub.ditembak * probPerGuess;
      const eWrongGuessCount = sub.ditembak * (1 - probPerGuess);
      
      const targetRawScore = sub.targetBenar * sub.scoreCorrect;
      const kosong = sub.totalSoal - sub.targetBenar - sub.ditembak;
      const emptyRawScore = kosong * sub.scoreEmpty;
      
      // Expected Value calculation combining both correct points and negative points
      const guessExpectedScore = (eRightGuessCount * sub.scoreCorrect) + (eWrongGuessCount * sub.scoreWrong);
      const expectedRawScore = targetRawScore + guessExpectedScore + emptyRawScore;

      const worstRawScore = targetRawScore + emptyRawScore + (sub.ditembak * sub.scoreWrong);
      const bestRawScore = targetRawScore + emptyRawScore + (sub.ditembak * sub.scoreCorrect);

      // Mathematical logic definition
      const isGuessingProfitable = ((probPerGuess * sub.scoreCorrect) + ((1 - probPerGuess) * sub.scoreWrong)) > 0;
      const EV_per_guess = (probPerGuess * sub.scoreCorrect) + ((1 - probPerGuess) * sub.scoreWrong);

      return {
        ...sub,
        probPerGuess,
        eRightGuessCount,
        eWrongGuessCount,
        guessExpectedScore,
        expectedRawScore,
        worstRawScore,
        bestRawScore,
        kosong,
        EV_per_guess,
        isGuessingProfitable
      };
    });
  }, [subjects]);

  const totalExpectedScore = useMemo(() => {
    return calculatedSubjects.reduce((acc, curr) => acc + curr.expectedRawScore, 0);
  }, [calculatedSubjects]);

  const totalWorstScore = useMemo(() => {
    return calculatedSubjects.reduce((acc, curr) => acc + curr.worstRawScore, 0);
  }, [calculatedSubjects]);

  const maxPossibleScore = useMemo(() => {
    return subjects.reduce((acc, sub) => acc + (sub.totalSoal * sub.scoreCorrect), 0);
  }, [subjects]);

  const percentageScore = (totalExpectedScore / maxPossibleScore) * 100;
  const worstPercentageScore = (totalWorstScore / maxPossibleScore) * 100;

  // Selected chart focus Data
  const activeChartSub = calculatedSubjects.find(s => s.id === selectedChartId) || calculatedSubjects[0];
  const activeTargetGuessCount = targetGuesses[activeChartSub.id] || 0;

  const chartData = useMemo(() => {
    const data = [];
    const n = activeChartSub.ditembak;
    const p = activeChartSub.probPerGuess;
    
    // We limit display to a reasonable range for rendering, up to min(n, 20) or dynamically centered
    const maxDraw = Math.min(n, Math.max(n, 20));
    for (let i = 0; i <= maxDraw; i++) {
        const prob = binomialProb(n, i, p);
        if (prob * 100 < 0.01 && i > n * p * 2.5) continue; // Cutoff irrelevant tail logic
        data.push({
          correct: i,
          probability: prob * 100
        });
    }
    return data;
  }, [activeChartSub]);

  const probAtLeastTarget = useMemo(() => {
    let prob = 0;
    const n = activeChartSub.ditembak;
    const p = activeChartSub.probPerGuess;
    for (let i = activeTargetGuessCount; i <= n; i++) {
        prob += binomialProb(n, i, p);
    }
    return prob * 100;
  }, [activeChartSub, activeTargetGuessCount]);


  return (
    <div className="bg-slate-50 text-slate-900 font-sans min-h-screen flex flex-col overflow-x-hidden">
      <header className="bg-blue-900 text-white p-4 md:p-6 flex flex-col md:flex-row justify-between items-start md:items-center border-b-4 border-blue-700 shrink-0 gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight uppercase flex items-center gap-2">
            <Target className="w-6 h-6 text-blue-300" />
            UM UGM CBT Strategy Dashboard
          </h1>
          <p className="text-blue-200 text-sm italic mt-1">Advanced Probabilistic Success Modeling</p>
        </div>
        
        <div className="flex bg-blue-950 p-1 rounded-lg border border-blue-800 self-stretch md:self-auto overflow-x-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-3 md:px-4 py-2 rounded-md text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'dashboard' ? 'bg-blue-600 text-white shadow' : 'text-blue-300 hover:text-white hover:bg-blue-800/50'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Simulasi Strategi
          </button>
          <button
            onClick={() => setActiveTab('config')}
            className={`flex items-center gap-2 px-3 md:px-4 py-2 rounded-md text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'config' ? 'bg-blue-600 text-white shadow' : 'text-blue-300 hover:text-white hover:bg-blue-800/50'
            }`}
          >
            <Settings className="w-4 h-4" />
            Config Soal
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`flex items-center gap-2 px-3 md:px-4 py-2 rounded-md text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'guide' ? 'bg-blue-600 text-white shadow' : 'text-blue-300 hover:text-white hover:bg-blue-800/50'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Panduan & Bacaan
          </button>
        </div>
      </header>

      {activeTab === 'dashboard' && (
      <div className="flex-1 max-w-7xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 p-4 md:p-6 overflow-y-auto">
        <aside className="md:col-span-4 lg:col-span-3 flex flex-col gap-4">
          <div className="bg-white p-4 border border-slate-200 rounded-md shadow-sm">
            <h3 className="text-xs font-bold text-slate-500 uppercase mb-3 border-b pb-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-orange-500" />
              Weakness Tracker
            </h3>
            <div className="space-y-4">
              {calculatedSubjects.filter(sub => (sub.targetBenar / sub.totalSoal) < 0.4).map(sub => {
                const percentage = (sub.targetBenar / sub.totalSoal) * 100;
                const isCritical = percentage < 25;
                return (
                  <div key={sub.id}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold">{sub.name}</span>
                      <span className={isCritical ? "text-red-600 font-bold" : "text-orange-600 font-bold"}>
                        {isCritical ? 'Critical' : 'High Risk'}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200 relative">
                      <div 
                        className={`h-full ${isCritical ? 'bg-red-500' : 'bg-orange-500'}`} 
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1 text-right">
                      {sub.targetBenar} / {sub.totalSoal} secure ({percentage.toFixed(0)}%)
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="bg-blue-50 p-4 border border-blue-100 rounded-md shadow-sm flex-col flex h-full">
            <h3 className="text-xs font-bold text-blue-800 uppercase mb-3 flex items-center gap-1">
              <Calculator className="w-4 h-4 text-blue-600" />
              Expected Final Output
            </h3>
            <div className="text-[11px] leading-relaxed text-blue-900 opacity-80 flex-1">
              <p className="mb-2">
                Simulasi menghitung ekspektasi poin (Expected Value B(n, p)) pada setiap sub-test dengan skema opsi dan penalti dinamis.
              </p>
            </div>
            <div className="mt-4 p-4 bg-white rounded border border-blue-200 shadow-sm text-center transform hover:scale-105 transition-transform">
              <div className="text-[10px] uppercase font-bold text-blue-400 mb-1">Kalkulasi Nilai Akhir (Ekspektasi)</div>
              <div className="text-4xl font-mono font-bold text-blue-900">
                {percentageScore.toFixed(2)}%
              </div>
              <div className="text-xs text-red-500 font-bold mt-1 mb-2 bg-red-50 inline-block px-2 py-0.5 rounded border border-red-100">
                Worst Case: {worstPercentageScore.toFixed(2)}%
              </div>
              <div className="text-[10px] text-slate-500 mt-2 font-mono bg-slate-50 p-1.5 rounded inline-block w-full">
                <div className="flex justify-between w-full border-b border-slate-200 pb-1 mb-1">
                   <span>Maks Skor:</span> <strong className="text-slate-700">{maxPossibleScore}</strong>
                </div>
                <div className="flex justify-between w-full">
                   <span>Ekspektasi: <strong className="text-blue-600">{totalExpectedScore.toFixed(2)}</strong></span>
                   <span className="text-slate-300">|</span>
                   <span>Worst: <strong className="text-red-500">{totalWorstScore.toFixed(1)}</strong></span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        <main className="md:col-span-8 lg:col-span-9 flex flex-col gap-4">
          <div className="bg-white border border-slate-200 rounded-md shadow-sm overflow-hidden flex flex-col">
            <div className="bg-slate-100 px-4 py-3 border-b border-slate-200 flex justify-between items-center shrink-0">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-widest flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-slate-500" />
                Matriks Eksekusi Ujian
              </span>
              <span className="bg-green-500 text-white text-[10px] px-3 py-1 rounded font-bold uppercase tracking-wide flex items-center gap-1 shadow-sm">
                <BrainCircuit className="w-3 h-3" /> Predictive Optimization
              </span>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[950px]">
                <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500">
                  <tr>
                    <th className="px-4 py-3 border-b w-48 shrink-0">Sub-Test Category</th>
                    <th className="px-3 py-3 border-b text-center border-l border-slate-200/50 bg-green-50/30 text-green-700">Target Yakin</th>
                    <th className="px-3 py-3 border-b text-center text-slate-500 bg-slate-50">Kosong</th>
                    <th className="px-3 py-3 border-b text-center text-blue-600 bg-blue-50/30">Ditembak</th>
                    <th className="px-3 py-3 border-b text-center text-amber-600 bg-amber-50/30 w-28">Kemampuan Eliminasi</th>
                    <th className="px-3 py-3 border-b text-center text-indigo-600 border-l border-slate-200/50 bg-indigo-50/20 whitespace-nowrap">Distribusi Tebakan (Ekspektasi)</th>
                    <th className="px-3 py-3 border-b text-right text-purple-600 bg-purple-50/30">Net ∆ Poin</th>
                    <th className="px-4 py-3 border-b text-right text-slate-800 bg-slate-100/30 w-32">Proyeksi Skor</th>
                  </tr>
                </thead>
                <tbody className="text-sm border-t border-slate-200">
                  {calculatedSubjects.map((sub, idx) => (
                    <tr key={sub.id} className={`border-b border-slate-100 hover:bg-slate-50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/10'}`}>
                      <td className="px-4 py-4">
                        <span className="font-bold text-[10px] text-slate-400 uppercase block leading-none mb-1 tracking-wider">{sub.category} ({sub.totalSoal} Soal)</span>
                        <span className="font-semibold text-slate-700 tracking-tight">{sub.name}</span>
                      </td>
                      <td className="px-3 py-3 text-center border-l border-slate-100 bg-green-50/10 hover:bg-green-50/30 transition-colors">
                        <input 
                          type="number" 
                          className="w-16 text-center bg-white border border-green-200/80 rounded py-1 font-bold text-green-700 focus:outline-none focus:ring-2 ring-green-400 shadow-sm"
                          value={sub.targetBenar}
                          onChange={(e) => handleSubjectChange(sub.id, 'targetBenar', parseInt(e.target.value) || 0)}
                          min={0}
                          max={sub.totalSoal}
                        />
                      </td>
                      <td className="px-3 py-3 text-center text-slate-400 font-mono text-xs">
                        {sub.kosong}
                      </td>
                      <td className="px-3 py-3 text-center bg-blue-50/10 hover:bg-blue-50/30 transition-colors">
                        <input 
                          type="number" 
                          className="w-16 text-center bg-white border border-blue-200/80 rounded py-1 font-semibold text-blue-700 focus:outline-none focus:ring-2 ring-blue-400 shadow-sm"
                          value={sub.ditembak}
                          onChange={(e) => handleSubjectChange(sub.id, 'ditembak', parseInt(e.target.value) || 0)}
                          min={0}
                          max={sub.totalSoal - sub.targetBenar}
                        />
                      </td>
                      <td className="px-3 py-3 text-center bg-amber-50/5 hover:bg-amber-50/20 transition-colors">
                         <select 
                            className="w-24 text-xs text-center bg-white border border-amber-200/80 rounded py-1.5 font-semibold text-amber-700 focus:outline-none focus:ring-2 ring-amber-400 shadow-sm"
                            value={sub.eliminatedCount}
                            onChange={(e) => handleSubjectChange(sub.id, 'eliminatedCount', parseInt(e.target.value) || 0)}
                         >
                            {Array.from({length: Math.max(1, sub.optionsCount - 1)}).map((_, i) => {
                               const p = (1 / (sub.optionsCount - i)) * 100;
                               return <option key={i} value={i}>{i} Opsi (P={p.toFixed(0)}%)</option>
                            })}
                         </select>
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-xs border-l border-slate-100 bg-indigo-50/10">
                         <div className="flex justify-center items-center gap-2 w-full">
                             <div className="text-green-700 bg-green-100/60 px-2 py-1 rounded shrink-0 w-16 whitespace-nowrap" title="Ekspektasi Soal Benar">
                                {sub.eRightGuessCount.toFixed(1)} <span className="text-[9px] font-bold">B</span>
                             </div>
                             <span className="text-slate-300">/</span>
                             <div className="text-red-600 bg-red-100/60 px-2 py-1 rounded shrink-0 w-16 whitespace-nowrap" title="Ekspektasi Soal Salah">
                                {sub.eWrongGuessCount.toFixed(1)} <span className="text-[9px] font-bold">S</span>
                             </div>
                         </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-xs bg-purple-50/10 whitespace-nowrap">
                        {sub.guessExpectedScore > 0 ? (
                           <span className="text-purple-600 font-bold">+{sub.guessExpectedScore.toFixed(2)} pts</span>
                        ) : sub.guessExpectedScore < 0 ? (
                           <span className="text-red-500 font-bold">{sub.guessExpectedScore.toFixed(2)} pts</span>
                        ) : (
                           <span className="text-slate-400 font-bold">0.00 pts</span>
                        )}
                        <div className="text-[9px] text-slate-400 mt-1" title="Net Expected Value per Question">
                           EV/Q= {sub.EV_per_guess > 0 ? '+' : ''}{sub.EV_per_guess.toFixed(2)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono bg-slate-50/50">
                        <div className="font-bold text-slate-800 text-base">{sub.expectedRawScore.toFixed(1)}</div>
                        <div className="flex flex-col gap-0.5 mt-1 items-end">
                            <span className="text-[9px] text-red-500 font-medium bg-red-50 px-1 rounded shadow-sm">Worst: {sub.worstRawScore}</span>
                            <span className="text-[9px] text-green-600 font-medium bg-green-50 px-1 rounded shadow-sm">Max: +{sub.bestRawScore}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1">
            <div className="bg-white border border-slate-200 p-5 rounded-md shadow-sm flex flex-col min-h-[300px]">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                  Distrib. Probabilitas
                </h4>
                <select 
                  className="text-xs bg-slate-50 border border-slate-200 text-slate-700 rounded p-1 font-semibold focus:outline-none focus:ring-2 ring-blue-300 shadow-sm"
                  value={selectedChartId}
                  onChange={(e) => setSelectedChartId(e.target.value)}
                >
                  {calculatedSubjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.ditembak} ditebak)</option>)}
                </select>
              </div>
              
              <div className="flex-1 w-[105%] -ml-4 mt-2 mb-2">
                {activeChartSub.ditembak > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, bottom: 20, left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0"/>
                    <XAxis 
                      dataKey="correct" 
                      tick={{fontSize: 10, fill: '#64748B'}} 
                      axisLine={false}
                      tickLine={false}
                      label={{ value: 'Jumlah Jawaban Benar', position: 'bottom', fontSize: 10, fill: '#64748B', offset: 0 }}
                    />
                    <YAxis tick={{fontSize: 10, fill: '#94A3B8'}} axisLine={false} tickLine={false} />
                    <Tooltip 
                      cursor={{fill: '#F8FAFC'}} 
                      contentStyle={{borderRadius: '6px', border: '1px solid #CBD5E1', padding: '10px', fontSize: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'}}
                      formatter={(value: number) => [`${value.toFixed(2)}%`, 'Probabilitas']}
                      labelFormatter={(label) => `${label} Benar (dari tebakan)`}
                    />
                    <Bar dataKey="probability" radius={[3, 3, 0, 0]} maxBarSize={32}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.correct >= activeTargetGuessCount ? '#3B82F6' : '#CBD5E1'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                     <BrainCircuit className="w-12 h-12 mb-2 opacity-20" />
                     <p className="text-xs">Tidak ada soal yang ditembak.</p>
                  </div>
                )}
              </div>

              <div className="mt-2 flex items-center justify-between p-3 bg-blue-50/50 border border-blue-100 rounded-md">
                <div className="text-xs text-blue-800">
                  <span className="font-medium">Target tebakan:</span> minimal <input type="number" className="w-10 text-center font-bold bg-white border border-blue-200 rounded mx-1 text-blue-700" min={0} max={activeChartSub.ditembak} value={activeTargetGuessCount} onChange={(e) => handleTargetGuessChange(activeChartSub.id, parseInt(e.target.value)||0)} /> benar.
                </div>
                <div className="font-mono text-xl font-bold tracking-tight text-blue-600">
                  {probAtLeastTarget.toFixed(2)}%
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-6 rounded-md shadow-sm relative overflow-hidden flex flex-col justify-between text-white">
              <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                <TrendingUp className="w-48 h-48" />
              </div>
              
              <div>
                <h4 className="text-[10px] font-bold text-slate-400 uppercase mb-5 tracking-widest border-b border-slate-700 pb-2 flex items-center gap-2">
                  <Info className="w-4 h-4" /> Strategic Advice (Algorithm)
                </h4>
                <ul className="text-sm space-y-4 font-medium text-slate-300 relative z-10 leading-relaxed">
                  <li className="flex items-start gap-3">
                    <span className="text-blue-400 text-xl leading-none font-bold mt-[-2px]">•</span>
                    <span>
                       <strong className="text-white block mb-1">TPA Domination (+1/0/0)</strong>
                       Nilai Expected Value untuk menebak adalah <span className="text-green-400">Positif</span>. Jangan sampai ada jawaban TPA yang kosong. Jika waktu habis, blokir 1 opsi serentak.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-blue-400 text-xl leading-none font-bold mt-[-2px]">•</span>
                    <span>
                       <strong className="text-white block mb-1">Saintek/Soshum (+4/-1/0)</strong>
                       Secara matematis, jika 5 Opsi (20%), Expected Value = <span className="text-red-400">0 pts</span>. Menembak buta hanya memperbesar <i>variance</i> tanpa menaikkan harapan poin. <strong className="text-amber-300">Gunakan Eliminasi Opsi:</strong> Eliminasi minimal 1 jawaban yang pasti salah (Probabilitas jd 25%) agar tebakan menyumbang poin positif (+0.25 pts/soal).
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-blue-400 text-xl leading-none font-bold mt-[-2px]">•</span>
                    <span>
                       <strong className="text-white block mb-1">Rincian Ekspektasi (B/S)</strong>
                       Kolom <i>Distribusi Tebakan</i> menunjukkan secara konkret taksiran matematis berapa soal yang akan menjawab Benar (B) dan Salah (S). Selisih poin dari Benar vs Salah akan terakumulasi di <i>Net ∆ Poin</i> tiap sub-test.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </main>
      </div>)}

      {activeTab === 'config' && (
      <div className="flex-1 max-w-5xl mx-auto w-full p-4 md:p-8 animate-in fade-in duration-300">
         <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-800">Konfigurasi Struktur Ujian</h2>
            <p className="text-sm text-slate-500 mt-1">Sesuaikan format soal, bobot penilaian (Correct/Wrong/Blank), dan jumlah standar opsi pada masing-masing sub-test spesifik CBT yang kamu tuju.</p>
         </div>

         <div className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left">
               <thead className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                     <th className="px-5 py-4 w-1/4">Materi Ujian</th>
                     <th className="px-3 py-4 text-center">Total Soal</th>
                     <th className="px-3 py-4 text-center">Opsi (Pg)</th>
                     <th className="px-3 py-4 text-center text-green-600">Poin Benar</th>
                     <th className="px-3 py-4 text-center text-red-600">Poin Salah</th>
                     <th className="px-3 py-4 text-center text-slate-400">Poin Kosong</th>
                  </tr>
               </thead>
               <tbody className="text-sm divide-y divide-slate-100">
                  {subjects.map(sub => (
                     <tr key={sub.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-5 py-4">
                           <div className="font-bold text-[10px] text-slate-400 uppercase mb-1">{sub.category}</div>
                           <div className="font-semibold text-slate-700">{sub.name}</div>
                        </td>
                        <td className="px-3 py-4 text-center">
                           <input 
                              type="number"
                              className="w-16 bg-slate-50 border border-slate-200 text-center rounded py-1.5 focus:ring-2 focus:ring-blue-400 focus:outline-none"
                              value={sub.totalSoal}
                              onChange={(e) => handleSubjectChange(sub.id, 'totalSoal', parseInt(e.target.value) || 0)}
                              min={1}
                           />
                        </td>
                        <td className="px-3 py-4 text-center">
                           <select 
                              className="w-20 bg-slate-50 border border-slate-200 text-center text-slate-700 rounded py-1.5 font-medium focus:ring-2 focus:ring-blue-400 focus:outline-none"
                              value={sub.optionsCount}
                              onChange={(e) => handleSubjectChange(sub.id, 'optionsCount', parseInt(e.target.value) || 5)}
                           >
                              <option value="3">3 Opsi</option>
                              <option value="4">4 Opsi</option>
                              <option value="5">5 Opsi</option>
                              <option value="6">6 Opsi</option>
                           </select>
                        </td>
                        <td className="px-3 py-4 text-center">
                           <input 
                              type="number"
                              className="w-16 bg-green-50 border border-green-200 text-green-700 font-bold text-center rounded py-1.5 focus:ring-2 focus:ring-green-400 focus:outline-none"
                              value={sub.scoreCorrect}
                              onChange={(e) => handleSubjectChange(sub.id, 'scoreCorrect', parseFloat(e.target.value) || 0)}
                           />
                        </td>
                        <td className="px-3 py-4 text-center">
                           <input 
                              type="number"
                              className="w-16 bg-red-50 border border-red-200 text-red-700 font-semibold text-center rounded py-1.5 focus:ring-2 focus:ring-red-400 focus:outline-none"
                              value={sub.scoreWrong}
                              onChange={(e) => handleSubjectChange(sub.id, 'scoreWrong', parseFloat(e.target.value) || 0)}
                           />
                        </td>
                        <td className="px-3 py-4 text-center">
                           <input 
                              type="number"
                              className="w-16 bg-slate-100 border border-slate-200 text-slate-500 text-center rounded py-1.5 focus:ring-2 focus:ring-slate-400 focus:outline-none"
                              value={sub.scoreEmpty}
                              onChange={(e) => handleSubjectChange(sub.id, 'scoreEmpty', parseFloat(e.target.value) || 0)}
                           />
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>

         <div className="mt-6 p-4 bg-blue-50 border border-blue-100 rounded-md flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
            <div>
               <h4 className="text-sm font-bold text-blue-900 mb-1">Catatan Konfigurasi Otomatis</h4>
               <p className="text-xs text-blue-800/80 leading-relaxed">
                  Perubahan pada kolom <strong>Total Soal</strong> akan secara otomatis menyesuaikan nilai "Target Jawaban Yakin" dan "Ditembak" di menu Dashboard jika melebihi batas batas maksimum soal yang ada. 
                  Model <i>Expected Value</i> juga akan seketika terkalkulasi ulang berdasarkan probabilitas Opsi Pg (P=1/N).
               </p>
            </div>
         </div>
      </div>
      )}

      {activeTab === 'guide' && (
      <div className="flex-1 max-w-5xl mx-auto w-full p-4 md:p-8 animate-in fade-in duration-300">
         <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-800">Panduan Membaca Visualisasi Dashboard</h2>
            <p className="text-sm text-slate-500 mt-1">Penjelasan lengkap fungsi dari setiap komponen metrik dan visualisasi probabilitas.</p>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden flex flex-col">
               <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-indigo-500" />
                  <h3 className="font-bold text-slate-700">Matriks Eksekusi Ujian (Tabel Utama)</h3>
               </div>
               <div className="p-4 space-y-4 text-sm text-slate-600 flex-1">
                  <div>
                     <strong className="text-green-700 bg-green-50 px-1 rounded block mb-1 uppercase text-xs tracking-wider">Target Yakin & Kosong</strong>
                     <p><b>Target Yakin:</b> Jumlah soal yang kamu targetkan untuk dijawab dengan benar dan yakin. Ini adalah skor fundamental/tabungan utama kamu.</p>
                     <p className="mt-1"><b>Kosong:</b> Sisa soal yang tidak kamu sentuh sama sekali. Nilainya murni 0 poin. Kosongkan soal jika EV (Expected Value) bernilai sangat negatif.</p>
                  </div>
                  <div>
                     <strong className="text-amber-700 bg-amber-50 px-1 rounded block mb-1 uppercase text-xs tracking-wider">Kemampuan Eliminasi</strong>
                     <p>Kunci dari sistem minus (+4/-1). Jika ada 5 opsi, peluang menembak benar murni adalah 1/5 (20%). Dengan membuang opsi yang <i>pasti salah</i>, peluangmu meningkat. Membuang 2 opsi membuat sisa opsi menjadi 3, sehingga peluang menebak benar meroket menjadi 33%.</p>
                  </div>
                  <div>
                     <strong className="text-blue-700 bg-blue-50 px-1 rounded block mb-1 uppercase text-xs tracking-wider">Distribusi Tebakan (Ekspektasi)</strong>
                     <p>Translasi matematika murni dari tebakanmu. Jika menebak 16 soal dengan peluang 25%, tabel memprediksi secara realistis kamu akan mendapat <span className="font-mono bg-green-100 text-green-700 px-1 rounded text-xs">4.0 B</span> (Benar) dan <span className="font-mono bg-red-100 text-red-600 px-1 rounded text-xs">12.0 S</span> (Salah).</p>
                  </div>
                  <div>
                     <strong className="text-purple-700 bg-purple-50 px-1 rounded block mb-1 uppercase text-xs tracking-wider">Net ∆ Poin & EV/Q</strong>
                     <p>Hasil akumulasi agregat poin plus dan poin minus. <b>EV/Q (Expected Value per Question)</b> menunjukkan rerata poin setiap menembak 1 soal.</p>
                  </div>
                  <div>
                     <strong className="text-slate-700 bg-slate-200 px-1 rounded block mb-1 uppercase text-xs tracking-wider">Proyeksi Skor (Max & Worst Case)</strong>
                     <p>Nilai akhir akumulasi sub-test (Target Yakin + Net Poin Tebakan). Angka besar adalah skor <b className="text-blue-600">Ekspektasi/Rata-Rata</b>. Di bawahnya terdapat kalkulasi poin mutlak:</p>
                     <ul className="list-disc ml-4 text-xs mt-1 text-slate-500 space-y-1">
                        <li><span className="text-red-500 font-bold bg-red-50 px-1 rounded">Worst:</span> Skenario terburuk mutlak, di mana <i>seluruh tebakanmu salah total (-1)</i>. Batas bawah risiko dari judi opsi.</li>
                        <li><span className="text-green-600 font-bold bg-green-50 px-1 rounded">Max:</span> Jika Dewi Fortuna tersenyum dan seluruh tebakanmu benar semuanya.</li>
                     </ul>
                  </div>
               </div>
            </div>

            <div className="flex flex-col gap-6">
               <div className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
                  <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center gap-2">
                     <TrendingUp className="w-5 h-5 text-blue-500" />
                     <h3 className="font-bold text-slate-700">Distrib. Probabilitas (Grafik Binomial)</h3>
                  </div>
                  <div className="p-4 text-sm text-slate-600">
                     <p className="mb-3">Tabel Matriks di atas menghitung <i>Rata-rata (Ekspektasi)</i>. Namun di dunia nyata terdapat elemen keberuntungan. Grafik Bar Chart memperlihatkan kurva <b>Probabilitas Kejadian Mutlak (Distribusi Binomial)</b>.</p>
                     <ul className="space-y-2 list-disc ml-4 text-slate-500">
                        <li><b>Sumbu Horizontal:</b> Jumlah tebakan yang berujung Benar.</li>
                        <li><b>Sumbu Vertikal / Bar:</b> Tinggi persentase (Peluang % kejadian tersebut terjadi). Bar tertinggi adalah skenario peluang yang paling sering terjadi (sesuai ekspektasi tabel).</li>
                        <li><b>Hitung Target Minimal:</b> Fitur input target menunjukkan seberapa besar probabilitas gabungan di mana kamu mendapatkan <i>setidaknya N tebakan benar</i> atau lebih. Semakin tinggi targetnya, persentasenya akan semakin curam turun.</li>
                     </ul>
                  </div>
               </div>

               <div className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden flex-1">
                  <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center gap-2">
                     <HelpCircle className="w-5 h-5 text-orange-500" />
                     <h3 className="font-bold text-slate-700">Weakness Tracker (Tracker Kelemahan)</h3>
                  </div>
                  <div className="p-4 text-sm text-slate-600">
                     <p className="mb-2">Indikator di sisi kiri dashboard untuk mengetahui tingkat kesiapanmu berdasarkan <b>Target Yakin</b>.</p>
                     <div className="space-y-2 mt-3">
                        <div className="flex items-center gap-2">
                           <div className="flex-1 h-2 bg-red-500 rounded-full w-4"></div>
                           <span className="text-xs font-bold text-slate-500 w-24">Critical (&lt;25%)</span>
                        </div>
                        <p className="text-[11px] text-slate-500 ml-6">Target amanmu terlalu rendah. Kamu sangat bergantung pada nasib tebakan (Gambling Tiers).</p>
                        <div className="flex items-center gap-2 mt-2">
                           <div className="flex-1 h-2 bg-orange-500 rounded-full w-4"></div>
                           <span className="text-xs font-bold text-slate-500 w-24">High Risk (&lt;40%)</span>
                        </div>
                        <p className="text-[11px] text-slate-500 ml-6">Berisiko. Masih butuh probabilitas tebakan yang wajar agar tidak defisit poin.</p>
                     </div>
                  </div>
               </div>
            </div>
         </div>
      </div>
      )}

      <footer className="bg-slate-200 p-4 text-[10px] text-slate-500 flex flex-col md:flex-row justify-between items-center border-t border-slate-300 shrink-0 gap-2 font-mono">
        <div className="flex gap-4">
          <span>{`{ "sys": "UGM_CBT_OPT_2.0", "status": "LIVE" }`}</span>
        </div>
        <div className="font-semibold tracking-widest text-slate-400">CONFIDENTIAL STRATEGY MODEL</div>
      </footer>
    </div>
  );
}
