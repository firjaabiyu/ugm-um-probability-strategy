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
  Cell,
  ReferenceLine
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

  const totalBestScore = useMemo(() => {
    return calculatedSubjects.reduce((acc, curr) => acc + curr.bestRawScore, 0);
  }, [calculatedSubjects]);

  const maxPossibleScore = useMemo(() => {
    return subjects.reduce((acc, sub) => acc + (sub.totalSoal * sub.scoreCorrect), 0);
  }, [subjects]);

  const percentageScore = (totalExpectedScore / maxPossibleScore) * 100;
  const worstPercentageScore = (totalWorstScore / maxPossibleScore) * 100;
  const bestPercentageScore = (totalBestScore / maxPossibleScore) * 100;

  // Monte Carlo Simulation
  const monteCarloData = useMemo(() => {
    const iters = 10000;
    const scores = new Float32Array(iters);
    for(let i=0; i<iters; i++) {
        let runScore = 0;
        for (const sub of calculatedSubjects) {
            let correctGuesses = 0;
            const p = sub.probPerGuess;
            for(let g=0; g<sub.ditembak; g++) {
                if(Math.random() < p) correctGuesses++;
            }
            const wrongGuesses = sub.ditembak - correctGuesses;
            runScore += sub.targetBenar * sub.scoreCorrect + (sub.kosong * sub.scoreEmpty) + correctGuesses * sub.scoreCorrect + wrongGuesses * sub.scoreWrong;
        }
        scores[i] = runScore;
    }
    scores.sort();
    const p5 = scores[Math.floor(iters * 0.05)];
    const p95 = scores[Math.floor(iters * 0.95)];
    
    const minScore = scores[0];
    const maxScore = scores[iters-1];
    const binCount = 40;
    const binSize = (maxScore - minScore) / binCount || 1;
    
    // Group into bins
    const bins = Array.from({length: binCount}, (_, i) => ({
      rangeStart: minScore + i * binSize,
      rangeEnd: minScore + (i + 1) * binSize,
      count: 0
    }));
    
    for(let i=0; i<iters; i++) {
      const bIdx = Math.floor((scores[i] - minScore) / binSize);
      const idx = Math.min(bIdx, binCount - 1);
      bins[idx].count++;
    }
    
    const histogram = bins.map(b => ({
       name: `${Math.round(b.rangeStart)}-${Math.round(b.rangeEnd)}`,
       binCenter: b.rangeStart + binSize/2,
       prob: (b.count / iters) * 100
    }));

    return { p5, p95, minScore, maxScore, histogram };
  }, [calculatedSubjects]);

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


  const getClosestBinCenter = (targetValue: number) => {
    if (!monteCarloData.histogram.length) return 0;
    return monteCarloData.histogram.reduce((prev, curr) => 
      Math.abs(curr.binCenter - targetValue) < Math.abs(prev.binCenter - targetValue) ? curr : prev
    ).binCenter;
  };

  return (
    <div className="bg-slate-50 text-slate-900 font-sans min-h-screen flex flex-col overflow-x-hidden">
      <header className="bg-blue-900 text-white p-4 md:p-6 flex flex-col md:flex-row justify-between items-start md:items-center border-b-4 border-blue-700 shrink-0 gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight uppercase flex items-center gap-2">
            <Target className="w-6 h-6 text-blue-300" />
            UM UGM CBT Strategy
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
      <div className="flex-1 max-w-full w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 p-4 md:p-6 overflow-y-auto">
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
              <div className="flex justify-center gap-2 mt-1 mb-2">
                <div className="text-xs text-red-500 font-bold bg-red-50 inline-block px-2 py-0.5 rounded border border-red-100">
                  Worst: {worstPercentageScore.toFixed(2)}%
                </div>
                <div className="text-xs text-green-600 font-bold bg-green-50 inline-block px-2 py-0.5 rounded border border-green-200">
                  Max: {bestPercentageScore.toFixed(2)}%
                </div>
              </div>
              <div className="text-[10px] text-slate-500 mt-2 font-mono bg-slate-50 p-1.5 rounded inline-block w-full">
                <div className="flex justify-between w-full border-b border-slate-200 pb-1 mb-1">
                   <span>Maks Skor:</span> <strong className="text-slate-700">{maxPossibleScore}</strong>
                </div>
                <div className="flex justify-between w-full">
                   <span>Eks: <strong className="text-blue-600">{totalExpectedScore.toFixed(1)}</strong></span>
                   <span className="text-slate-300">|</span>
                   <span>Worst: <strong className="text-red-500">{totalWorstScore.toFixed(1)}</strong></span>
                   <span className="text-slate-300">|</span>
                   <span>Max: <strong className="text-green-600">{totalBestScore.toFixed(1)}</strong></span>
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
              <div className="mb-4">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                 Simulasi (10.000 Iterasi)
                </h4>
                <p className="text-[11px] text-slate-500 mt-1">Distribusi probabilitas skor akhir global. Area tinggi menunjukkan rentang skor yang paling mungkin tercapai.</p>
              </div>
              
              <div className="flex-1 w-[105%] -ml-4 mt-2 mb-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monteCarloData.histogram} margin={{ top: 10, right: 10, bottom: 20, left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0"/>
                    <XAxis 
                      dataKey="binCenter" 
                      tick={{fontSize: 10, fill: '#64748B'}} 
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => v.toFixed(0)}
                      label={{ value: 'Skor Akhir', position: 'bottom', fontSize: 10, fill: '#64748B', offset: 0 }}
                    />
                    <YAxis tick={{fontSize: 10, fill: '#94A3B8'}} axisLine={false} tickLine={false} />
                    <Tooltip 
                      cursor={{fill: '#F8FAFC'}} 
                      contentStyle={{borderRadius: '6px', border: '1px solid #CBD5E1', padding: '10px', fontSize: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'}}
                      formatter={(value: number) => [`${value.toFixed(2)}%`, 'Probabilitas']}
                      labelFormatter={(label, payload) => `Skor: ${payload?.[0]?.payload?.name || label}`}
                    />
                    <ReferenceLine x={getClosestBinCenter(monteCarloData.p5)} stroke="#EF4444" strokeDasharray="3 3" label={{ position: 'insideTopLeft', value: '5% Apes', fill: '#EF4444', fontSize: 10, fontWeight: 'bold' }} />
                    <ReferenceLine x={getClosestBinCenter(totalExpectedScore)} stroke="#3B82F6" strokeWidth={2} label={{ position: 'top', value: 'Mean', fill: '#3B82F6', fontSize: 10, fontWeight: 'bold' }} />
                    <ReferenceLine x={getClosestBinCenter(monteCarloData.p95)} stroke="#22C55E" strokeDasharray="3 3" label={{ position: 'insideTopRight', value: '95% Hoki', fill: '#22C55E', fontSize: 10, fontWeight: 'bold' }} />
                    <Bar dataKey="prob" radius={[3, 3, 0, 0]} maxBarSize={32} fill="#6366F1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                 <div className="bg-red-50 border border-red-100 rounded p-2">
                    <div className="text-[9px] text-red-600 font-bold uppercase">5% Bawah (Apes)</div>
                    <div className="font-mono text-sm font-bold text-red-800">{monteCarloData.p5.toFixed(1)}</div>
                 </div>
                 <div className="bg-blue-50 border border-blue-100 rounded p-2">
                    <div className="text-[9px] text-blue-600 font-bold uppercase">Ekspektasi / Mean</div>
                    <div className="font-mono text-sm font-bold text-blue-800">{totalExpectedScore.toFixed(1)}</div>
                 </div>
                 <div className="bg-green-50 border border-green-100 rounded p-2">
                    <div className="text-[9px] text-green-600 font-bold uppercase">95% Atas (Hoki)</div>
                    <div className="font-mono text-sm font-bold text-green-800">{monteCarloData.p95.toFixed(1)}</div>
                 </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-6 rounded-md shadow-sm relative overflow-hidden flex flex-col text-white">
              <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                <TrendingUp className="w-48 h-48" />
              </div>
              
              <div className="z-10 flex-1">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase mb-3 tracking-widest border-b border-slate-700 pb-2 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-orange-400" /> Risk Heatmap (Risiko Defisit & Gagal Target)
                </h4>
                <p className="text-[10px] text-slate-400 mb-3 leading-relaxed">
                   Tabel ini memetakan probabilitas <b>gagal</b> mendapat nilai poin tebakan &gt; 0. Semakin banyak soal ditebak, terkadang risikonya justru bertambah (merah = risiko tinggi terhindar defisit poin). Persentase di bawah merupakan Peluang Defisit.
                </p>

                <div className="overflow-x-auto">
                    <table className="w-full text-left bg-slate-800 rounded text-[10px] font-mono border-collapse">
                        <thead>
                            <tr className="bg-slate-800 text-slate-400">
                                <th className="p-2 border-b border-slate-700">Sub-Test</th>
                                <th className="p-2 border-b border-slate-700 text-center">Tebak 25%</th>
                                <th className="p-2 border-b border-slate-700 text-center">Tebak 50%</th>
                                <th className="p-2 border-b border-slate-700 text-center">Tebak 75%</th>
                                <th className="p-2 border-b border-slate-700 text-center">Tebak 100%</th>
                            </tr>
                        </thead>
                        <tbody>
                            {calculatedSubjects.map(sub => {
                                // Hitung maks tebakan
                                const maxTebak = sub.totalSoal - sub.targetBenar;
                                const fractions = [0.25, 0.5, 0.75, 1.0];
                                
                                return (
                                    <tr key={sub.id} className="border-b border-slate-700">
                                        <td className="p-2 font-sans font-bold text-slate-300 truncate max-w-[100px]" title={sub.name}>{sub.name}</td>
                                        {fractions.map(frac => {
                                            const n = Math.round(maxTebak * frac);
                                            if (n === 0) return <td key={frac} className="p-2 text-center text-slate-600">-</td>;
                                            
                                            // Probabilitas defisit = Prob(Net Score <= 0)
                                            // Score = C*win + (n-C)*lose = C*(win - lose) + n*lose
                                            // We want Score <= 0  => C*(win-lose) <= -n*lose
                                            let pDefisit = 0;
                                            if (sub.category === 'TPA') {
                                               pDefisit = 0; // TPA tidak bisa defisit
                                            } else {
                                               for (let c=0; c<=n; c++) {
                                                   const score = c*sub.scoreCorrect + (n-c)*sub.scoreWrong;
                                                   if (score <= 0) {
                                                       pDefisit += binomialProb(n, c, sub.probPerGuess);
                                                   }
                                               }
                                            }
                                            
                                            const probPercent = pDefisit * 100;
                                            // Color coding: green (< 20%), yellow (< 50%), red (> 50%)
                                            let colorClass = "bg-green-900/50 text-green-300";
                                            if (probPercent > 50) colorClass = "bg-red-900/50 text-red-300";
                                            else if (probPercent > 20) colorClass = "bg-amber-900/50 text-amber-300";
                                            if (sub.category === 'TPA') colorClass = "bg-green-900/50 text-green-300 opacity-50";

                                            return (
                                                <td key={frac} className="p-1">
                                                    <div className={`p-1 text-center rounded ${colorClass} font-bold`} title={`Probabilitas defisit jika menembak ${n} soal`}>
                                                        {probPercent.toFixed(0)}% <span className="font-sans text-[8px] font-normal opacity-70">({n}Q)</span>
                                                    </div>
                                                </td>
                                            );
                                        })}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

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

         <div className="bg-white rounded-md overflow-x-auto border border-slate-200 shadow-sm overflow-hidden">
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

         <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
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
               <div className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden w-full">
                  <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center gap-2">
                     <TrendingUp className="w-5 h-5 text-blue-500" />
                     <h3 className="font-bold text-slate-700">Simulasi Monte Carlo (Mesin Waktu Ujian)</h3>
                  </div>
                  <div className="p-4 text-sm text-slate-600">
                     <p className="mb-4">Bayangkan kamu memiliki mesin waktu dan mengikuti ujian dengan formasi tebakan yang sama persis sebanyak <strong>10.000 kali</strong>. Algoritma Monte Carlo melakukan hal ini secara otomatis di dalam sistem untuk membaca masa depan nilaimu.</p>
                     
                     <div className="space-y-4">
                        <div className="bg-slate-50 p-3 rounded border border-slate-100">
                           <strong className="text-blue-700 block mb-1">Cara Kerja Mesin (Langkah demi Langkah)</strong>
                           <ol className="list-decimal ml-4 text-xs space-y-1.5 text-slate-600">
                              <li><b>Kloning Ujian:</b> Sistem menduplikasi konfigurasi tebakanmu dan membuat 10.000 lembar jawaban virtual "kosong".</li>
                              <li><b>Melempar Dadu Digital:</b> Untuk <i>setiap soal</i> yang kamu "tebak", sistem melempar dadu. Jika opsimu 5 (20%), peluang dadu mendarat di sisi "Benar" juga murni disetel di 20%.</li>
                              <li><b>Penilaian Otomatis:</b> Setelah setiap 1 lembar selesai ditebak, sistem menghitung total Poin Plus (Benar) dan Poin Minus (Salah). Ini dilakukan secepat kilat untuk seluruh 10.000 lembar virtual.</li>
                              <li><b>Menggambar Nasib:</b> Ribuan lembar jawaban yang sudah dinilai itu lalu ditumpuk. Tumpukan nilai terbanyak akan membentuk bukit di tengah grafik (Ekspektasi), sementara nilai ajaib yang sangat tinggi (Hoki) atau gagal total (Apes) berada di pinggiran.</li>
                           </ol>
                        </div>

                        <div className="bg-blue-50 p-3 rounded border border-blue-100">
                           <strong className="text-blue-800 block mb-1">Ekspektasi (Puncak Grafik Termampat)</strong>
                           <p>Sebagian besar dari 10.000 ujian simulasi akan menghasilkan skor di sekitar bukit tertinggi ini. Ini adalah Rata-rata hukum probabilitasmu.</p>
                        </div>
                        
                        <div className="bg-red-50 p-3 rounded border border-red-100">
                           <strong className="text-red-700 block mb-1">5% Bawah (Skenario Apes)</strong>
                           <p>Mewakili nasib buruk mutlak. Jika kamu sedang sangat di luar keberuntungan, tebakanmu yang meleset akan menarik skormu jatuh hingga titik ini. Gunakan angka ini untuk mengukur <b>"Apakah batas bawah nasib buruk ini masih lolos standar passing grade jurusanku?"</b></p>
                        </div>

                        <div className="bg-green-50 p-3 rounded border border-green-100">
                           <strong className="text-green-700 block mb-1">95% Atas (Skenario Hoki)</strong>
                           <p>Mewakili hari keberuntunganmu dimana tebakan butamu banyak yang tepat sasaran dengan indah.</p>
                        </div>
                     </div>
                  </div>
               </div>

            </div>
         </div>
         <div className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden w-full">
            <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-orange-500" />
                <h3 className="font-bold text-slate-700">Risk Heatmap (Peta Kebocoran Poin)</h3>
            </div>
            <div className="p-4 text-sm text-slate-600">
                <p className="mb-4">Heatmap (Tabel Berwarna) menjawab 1 pertanyaan krusial ujian bersistem minus: <i className="text-slate-700 font-semibold">"Apakah menembak soal-soal kosong ini akan menambah skor saya, atau justru menjerumuskan nilai saya jadi minus?"</i></p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="border border-red-200 rounded p-3">
                      <div className="w-6 h-6 bg-red-900/50 rounded flex items-center justify-center text-red-100 font-bold border border-red-500/30 mb-2">!</div>
                      <strong className="text-slate-800 block mb-1">Merah (&gt;50% Risiko)</strong>
                      <p className="text-xs text-slate-500 leading-relaxed">Peluang di atas 50% bahwa tebakanmu akan berujung <b>pengurangan poin/defisit mutlak</b> dari nilai yang sudah yakin. <br/><br/><b>Saran: KOSONGKAN</b> soal ini, kecuali kamu bisa mengeliminasi opsi.</p>
                  </div>

                  <div className="border border-amber-200 rounded p-3">
                      <div className="w-6 h-6 bg-amber-900/50 rounded flex items-center justify-center text-amber-100 font-bold border border-amber-500/30 mb-2"></div>
                      <strong className="text-slate-800 block mb-1">Kuning (20% - 50% Risiko)</strong>
                      <p className="text-xs text-slate-500 leading-relaxed">Berisiko menengah. Bagaikan melempar koin, menembak di zona ini menempatkan tebakanmu murni di tangan nasib (gambling tipis).</p>
                  </div>

                  <div className="border border-green-200 rounded p-3">
                      <div className="w-6 h-6 bg-green-900/50 rounded flex items-center justify-center text-green-100 font-bold border border-green-500/30 mb-2"></div>
                      <strong className="text-slate-800 block mb-1">Hijau (&lt;20% Risiko)</strong>
                      <p className="text-xs text-slate-500 leading-relaxed">Aman terpapar risiko. Sangat layak ditembak karena hampir pasti menyumbang poin positif. Selalu terjadi pada <b>Ujian tanpa minus (TPA)</b> atau jika kamu berhasil <b>Mengeliminasi 1-2 opsi salah</b>.</p>
                  </div>
                </div>
            </div>
          </div>
      </div>
      )}

      <footer className="bg-slate-200 p-4 text-[10px] text-slate-500 flex flex-col md:flex-row justify-between items-center border-t border-slate-300 shrink-0 gap-2 font-mono">
        <div className="flex gap-4">
          <span>{`{ "author": `}<a href="https://firja-abiyu.vercel.app/" target="_blank" className="underline" rel="noopener noreferrer">"ABIYU"</a>{`, "sys_status": "LIVE" }`}</span>
        </div>
        <div className="font-semibold tracking-widest text-slate-400">UM CBT STRATEGY MODEL</div>
      </footer>
    </div>
  );
}
