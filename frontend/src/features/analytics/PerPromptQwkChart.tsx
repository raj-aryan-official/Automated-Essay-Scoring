import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from 'recharts';
import { PromptQwkResult } from '../../api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge } from '../../components/ui';
import { BarChart3, Table as TableIcon } from 'lucide-react';
import { useReducedMotion } from '../../hooks';

export interface PerPromptQwkChartProps {
  prompts: PromptQwkResult[];
  targetQwk?: number;
  selectedPrompt?: number;
  onSelectPrompt?: (promptId: number) => void;
  className?: string;
}

const PerPromptQwkChartComponent: React.FC<PerPromptQwkChartProps> = ({
  prompts,
  targetQwk = 0.70,
  selectedPrompt,
  onSelectPrompt,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');

  // Chart data formatting
  const chartData = prompts.map((p) => ({
    name: `P${p.prompt_id}`,
    prompt_id: p.prompt_id,
    qwk: Number(p.qwk.toFixed(4)),
    target: p.target_qwk || targetQwk,
    genre: p.genre,
    rubric: `[${p.rubric_min}, ${p.rubric_max}]`,
    passed: p.passed,
    samples: p.n_test_samples,
  }));

  // Custom Tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const p = payload[0].payload;
      return (
        <div className="bg-white border border-zinc-200 p-3.5 rounded-xl shadow-lg text-xs space-y-1.5 min-w-[180px]">
          <div className="font-bold text-zinc-950 flex items-center justify-between border-b border-zinc-200 pb-1">
            <span>Prompt {p.prompt_id}</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                p.passed
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {p.passed ? 'GATE PASS' : 'GATE FAIL'}
            </span>
          </div>

          <div className="text-zinc-600 flex justify-between">
            <span className="text-zinc-500">Genre:</span>
            <span className="text-zinc-900 capitalize font-medium">{p.genre}</span>
          </div>

          <div className="text-zinc-600 flex justify-between">
            <span className="text-zinc-500">Rubric Range:</span>
            <span className="font-mono text-zinc-900">{p.rubric}</span>
          </div>

          <div className="text-zinc-600 flex justify-between pt-0.5 border-t border-zinc-200">
            <span className="text-zinc-500">Achieved QWK:</span>
            <span className="font-mono font-bold text-emerald-700">{p.qwk.toFixed(4)}</span>
          </div>

          <div className="text-zinc-600 flex justify-between">
            <span className="text-zinc-500">Target Gate:</span>
            <span className="font-mono text-zinc-900 font-semibold">&ge; {p.target.toFixed(2)}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <Card className={`bg-white border border-zinc-200 shadow-sm ${className}`}>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-zinc-700" />
            <span className="text-zinc-950">Per-Prompt Quadratic Weighted Kappa (QWK)</span>
          </CardTitle>
          <CardDescription className="text-zinc-500">
            Held-out test evaluations against ASAP rubric sets. Acceptance threshold is 0.70.
          </CardDescription>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 bg-zinc-100 border border-zinc-200 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
                viewMode === 'chart'
                  ? 'bg-zinc-900 text-white shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Chart</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
                viewMode === 'table'
                  ? 'bg-zinc-900 text-white shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <TableIcon className="w-4 h-4" />
              <span>Table</span>
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {viewMode === 'chart' ? (
          <div className="space-y-4">
            {/* Chart Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 px-1">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-zinc-900 inline-block" />
                  <span className="text-zinc-700 font-medium">Achieved QWK (&ge; 0.70)</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-0.5 bg-zinc-400 inline-block" />
                  <span className="text-zinc-700 font-medium">Gate Target (0.70)</span>
                </span>
              </div>
              <span className="text-[11px] text-zinc-500">
                Click any bar to inspect prompt loss curve
              </span>
            </div>

            {/* Recharts Bar Chart */}
            <div id="qwk-chart-container" className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 20, left: -10, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                  <XAxis
                    dataKey="name"
                    stroke="#a1a1aa"
                    tick={{ fill: '#52525b', fontSize: 12 }}
                  />
                  <YAxis
                    stroke="#a1a1aa"
                    tick={{ fill: '#52525b', fontSize: 11 }}
                    domain={[0, 1.05]}
                    ticks={[0, 0.2, 0.4, 0.6, 0.7, 0.8, 1.0]}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <ReferenceLine
                    y={targetQwk}
                    stroke="#71717a"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    label={{
                      value: `Target: ${targetQwk.toFixed(2)}`,
                      fill: '#52525b',
                      fontSize: 11,
                      position: 'insideTopRight',
                    }}
                  />
                  <Bar
                    dataKey="qwk"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={300}
                    animationEasing="ease-out"
                    onClick={(entry: any) => onSelectPrompt && onSelectPrompt(entry.prompt_id)}
                    className="cursor-pointer"
                  >
                    {chartData.map((entry) => (
                      <Cell
                        key={`cell-${entry.prompt_id}`}
                        fill={
                          selectedPrompt === entry.prompt_id
                            ? '#18181b'
                            : entry.qwk >= targetQwk
                            ? '#27272a'
                            : '#dc2626'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          /* Accessible Table Alternative */
          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
            <table id="per-prompt-inline-table" className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase text-[10px] tracking-wider font-semibold">
                  <th className="py-2.5 px-3">Prompt</th>
                  <th className="py-2.5 px-3">Genre</th>
                  <th className="py-2.5 px-3">Rubric Range</th>
                  <th className="py-2.5 px-3">Samples</th>
                  <th className="py-2.5 px-3">Target</th>
                  <th className="py-2.5 px-3">Achieved QWK</th>
                  <th className="py-2.5 px-3">Delta vs Gate</th>
                  <th className="py-2.5 px-3 text-right">Gate Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 font-mono">
                {prompts.map((p) => {
                  const delta = p.qwk - (p.target_qwk || targetQwk);
                  const isSelected = selectedPrompt === p.prompt_id;

                  return (
                    <tr
                      key={p.prompt_id}
                      onClick={() => onSelectPrompt && onSelectPrompt(p.prompt_id)}
                      className={`hover:bg-zinc-50 transition cursor-pointer ${
                        isSelected ? 'bg-zinc-100 border-l-2 border-zinc-900' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 font-bold text-zinc-950">Prompt {p.prompt_id}</td>
                      <td className="py-2.5 px-3 font-sans capitalize text-zinc-700">{p.genre}</td>
                      <td className="py-2.5 px-3 text-zinc-700">
                        [{p.rubric_min}, {p.rubric_max}]
                      </td>
                      <td className="py-2.5 px-3 text-zinc-500">{p.n_test_samples}</td>
                      <td className="py-2.5 px-3 text-zinc-600 font-medium">&ge; {p.target_qwk.toFixed(2)}</td>
                      <td className="py-2.5 px-3 font-bold text-zinc-950">{p.qwk.toFixed(4)}</td>
                      <td className="py-2.5 px-3 font-bold text-emerald-700">
                        +{delta.toFixed(4)}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <Badge variant={p.passed ? 'success' : 'danger'} size="sm" withDot>
                          {p.passed ? 'PASS' : 'FAIL'}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export const PerPromptQwkChart = React.memo(PerPromptQwkChartComponent);
export default PerPromptQwkChart;
