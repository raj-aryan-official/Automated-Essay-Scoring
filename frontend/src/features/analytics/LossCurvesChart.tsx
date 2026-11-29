import React, { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceDot,
} from 'recharts';
import { LossCurvePoint } from '../../api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge } from '../../components/ui';
import { Table as TableIcon, LineChart as LineChartIcon, Activity, Trophy } from 'lucide-react';
import { useReducedMotion } from '../../hooks';

export interface LossCurvesChartProps {
  lossCurves?: Record<string, LossCurvePoint[]>;
  initialPromptId?: number;
  onPromptSelect?: (promptId: number) => void;
  className?: string;
}

const LossCurvesChartComponent: React.FC<LossCurvesChartProps> = ({
  lossCurves,
  initialPromptId,
  onPromptSelect,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const curvesData = lossCurves ?? {};
  const promptIds = React.useMemo(
    () => Object.keys(curvesData).map(Number).filter((n) => Number.isFinite(n)).sort((a, b) => a - b),
    [curvesData]
  );
  const [selectedPrompt, setSelectedPrompt] = useState<number>(
    initialPromptId ?? promptIds[0] ?? 1
  );
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');

  React.useEffect(() => {
    if (initialPromptId !== undefined) setSelectedPrompt(initialPromptId);
  }, [initialPromptId]);

  const currentPoints: LossCurvePoint[] = curvesData[String(selectedPrompt)] ?? [];

  const handleSelectPrompt = (pid: number) => {
    setSelectedPrompt(pid);
    if (onPromptSelect) onPromptSelect(pid);
  };

  // Find minimum val_loss (best checkpoint)
  let bestPoint: LossCurvePoint | undefined = currentPoints.find((p) => p.val_loss !== undefined);
  currentPoints.forEach((p) => {
    if (p.val_loss !== undefined && bestPoint?.val_loss !== undefined && p.val_loss < bestPoint.val_loss) {
      bestPoint = p;
    }
  });

  const latestPoint = currentPoints[currentPoints.length - 1] || {};
  const gap = latestPoint.val_loss && latestPoint.train_loss
    ? Number((latestPoint.val_loss - latestPoint.train_loss).toFixed(4))
    : 0;

  // Custom Glassmorphism Tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const p = payload[0]?.payload as LossCurvePoint;
      const train = p?.train_loss ?? 0;
      const val = p?.val_loss ?? 0;
      const diff = Number((val - train).toFixed(4));
      const isBest = bestPoint && bestPoint.step === p?.step;

      return (
        <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700/80 p-3.5 rounded-xl shadow-2xl backdrop-blur-md text-xs space-y-2 min-w-[200px]">
          <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between border-b border-slate-200 dark:border-slate-700/60 pb-1.5">
            <span className="font-mono">Training Step {label}</span>
            {isBest && (
              <span className="flex items-center gap-1 bg-zinc-100 text-zinc-900 border border-zinc-300 px-1.5 py-0.5 rounded text-[10px] font-semibold">
                <Trophy className="w-3 h-3 text-zinc-900" /> Best Epoch
              </span>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1.5 text-zinc-600">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-900 inline-block" />
                <span className="text-zinc-500">Train Loss:</span>
              </span>
              <span className="font-mono font-bold text-zinc-950">
                {train.toFixed(4)}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1.5 text-zinc-600">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-500 inline-block" />
                <span className="text-zinc-500">Val Loss:</span>
              </span>
              <span className="font-mono font-bold text-zinc-950">
                {val.toFixed(4)}
              </span>
            </div>
          </div>

          <div className="pt-1.5 border-t border-zinc-200 flex justify-between items-center text-zinc-500">
            <span>Gen Gap:</span>
            <span className="font-mono font-semibold text-zinc-900">
              +{diff.toFixed(4)}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <Card id="loss-curves-section" className={`bg-white border border-zinc-200 shadow-sm ${className}`}>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="w-4 h-4 text-zinc-700" />
            <span className="text-zinc-950">Loss Curves & Generalization Convergence - Prompt {selectedPrompt}</span>
          </CardTitle>
          <CardDescription className="text-zinc-500">
            BERT encoder with regression head - training and validation loss per step for Prompt {selectedPrompt}.
          </CardDescription>
        </div>

        {/* View Toggle */}
        <div className="flex items-center bg-zinc-100 p-0.5 rounded-lg border border-zinc-200 self-start sm:self-auto text-xs">
          <button
            onClick={() => setViewMode('chart')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
              viewMode === 'chart'
                ? 'bg-zinc-900 text-white shadow-sm font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
            title="Switch to Line Chart"
            aria-label="Switch to Line Chart"
          >
            <LineChartIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Curves</span>
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
              viewMode === 'table'
                ? 'bg-zinc-900 text-white shadow-sm font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
            title="Switch to Accessible Table View"
            aria-label="Switch to Accessible Table View"
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Table</span>
          </button>
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {currentPoints.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No loss curve data has been recorded for this prompt yet.
          </div>
        ) : (
        <>
        {/* Prompt Selector Bar */}
        <div className="flex items-center justify-between flex-wrap gap-2 pb-2">
          <div className="flex items-center gap-1 text-xs font-semibold text-zinc-500">
            <span>Select Prompt:</span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto py-1 max-w-full">
            {promptIds.map((pid) => (
              <button
                key={pid}
                id={`tab-prompt-${pid}`}
                onClick={() => handleSelectPrompt(pid)}
                className={`px-3 py-1.5 min-h-[38px] text-xs font-mono font-bold rounded-md border transition-all flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
                  selectedPrompt === pid
                    ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:text-zinc-950 hover:bg-zinc-50'
                }`}
              >
                Prompt {pid}
              </button>
            ))}
          </div>
        </div>

        {/* Model Metrics Status Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded-lg bg-zinc-50 border border-zinc-200 text-xs">
          <div>
            <div className="text-zinc-500 text-[11px]">Best Checkpoint</div>
            <div className="font-mono font-bold text-zinc-950 flex items-center gap-1">
              Step {bestPoint?.step ?? '-'}
            </div>
          </div>
          <div>
            <div className="text-zinc-500 text-[11px]">Best Val Loss</div>
            <div className="font-mono font-bold text-zinc-950">
              {bestPoint?.val_loss?.toFixed(4) ?? '-'}
            </div>
          </div>
          <div>
            <div className="text-zinc-500 text-[11px]">Final Train Loss</div>
            <div className="font-mono font-bold text-zinc-950">
              {latestPoint?.train_loss?.toFixed(4) ?? '-'}
            </div>
          </div>
          <div>
            <div className="text-zinc-500 text-[11px]">Overfitting Gap</div>
            <div className="font-mono font-bold text-zinc-950">
              +{gap.toFixed(4)}
            </div>
          </div>
        </div>

        {viewMode === 'chart' ? (
          <div id="loss-chart-container" className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={currentPoints}
                margin={{ top: 12, right: 12, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
                <XAxis
                  dataKey="step"
                  stroke="#a1a1aa"
                  fontSize={11}
                  tickLine={false}
                  tick={{ fill: '#52525b' }}
                  axisLine={{ stroke: '#d4d4d8' }}
                  tickFormatter={(val) => `${val}`}
                />
                <YAxis
                  stroke="#a1a1aa"
                  fontSize={11}
                  tickLine={false}
                  tick={{ fill: '#52525b' }}
                  axisLine={{ stroke: '#d4d4d8' }}
                  domain={['auto', 'auto']}
                  tickFormatter={(val) => val.toFixed(2)}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  height={32}
                  wrapperStyle={{ fontSize: '11px', paddingBottom: '8px' }}
                  formatter={(value) => (
                    <span className="text-zinc-700 font-medium">{value}</span>
                  )}
                />
                <Line
                  name="Train Loss"
                  type="monotone"
                  dataKey="train_loss"
                  stroke="#18181b"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#18181b', strokeWidth: 0 }}
                  activeDot={{ r: 4, stroke: '#18181b', strokeWidth: 2 }}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={300}
                  animationEasing="ease-out"
                />
                <Line
                  name="Validation Loss"
                  type="monotone"
                  dataKey="val_loss"
                  stroke="#71717a"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 2.5, fill: '#71717a', strokeWidth: 0 }}
                  activeDot={{ r: 4, stroke: '#71717a', strokeWidth: 2 }}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={300}
                  animationEasing="ease-out"
                />
                {bestPoint && bestPoint.val_loss && (
                  <ReferenceDot
                    x={bestPoint.step}
                    y={bestPoint.val_loss}
                    r={5}
                    fill="#18181b"
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          /* Accessible Text / Table Alternative */
          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
            <table className="w-full text-left text-xs text-zinc-700">
              <thead className="bg-zinc-50 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-200 font-semibold">
                <tr>
                  <th scope="col" className="py-2.5 px-3">Step</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Train Loss</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Val Loss</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Gen Gap</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Learning Rate</th>
                  <th scope="col" className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 font-mono">
                {currentPoints.map((row) => {
                  const train = row.train_loss ?? 0;
                  const val = row.val_loss ?? 0;
                  const diff = Number((val - train).toFixed(4));
                  const isBest = bestPoint && bestPoint.step === row.step;

                  return (
                    <tr
                      key={row.step}
                      className={`hover:bg-zinc-50 transition-colors ${
                        isBest ? 'bg-zinc-100/70 font-semibold' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 font-medium text-zinc-950 flex items-center gap-1.5">
                        <span>{row.step}</span>
                        {isBest && (
                          <Badge variant="outline" className="text-[10px] bg-zinc-900 text-white border-zinc-900">
                            Best
                          </Badge>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right text-zinc-900 font-medium">
                        {train.toFixed(4)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-zinc-950 font-bold">
                        {val.toFixed(4)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-zinc-700">
                        +{diff.toFixed(4)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-zinc-500">
                        {row.learning_rate ? String(row.learning_rate) : '2e-5'}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-sans font-semibold border ${
                            diff <= 0.05
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-zinc-100 text-zinc-800 border-zinc-200'
                          }`}
                        >
                          {diff <= 0.05 ? 'Optimal' : 'Nominal'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800/60">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block" />
              <span>Train Loss (Cross-Entropy)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-800 dark:bg-zinc-200 inline-block" />
              <span>Validation Loss</span>
            </span>
          </div>
        </div>
        </>
        )}
      </CardContent>
    </Card>
  );
};

export const LossCurvesChart = React.memo(LossCurvesChartComponent);
export default LossCurvesChart;
