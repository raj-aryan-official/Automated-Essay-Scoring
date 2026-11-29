import React, { useState } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { JobStatusCounts } from '../../api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge } from '../../components/ui';
import { PieChart as PieChartIcon, Table as TableIcon, Layers, RefreshCw, Cpu } from 'lucide-react';
import { useReducedMotion } from '../../hooks';

export interface JobStatusDonutChartProps {
  counts?: JobStatusCounts;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  className?: string;
}

const EMPTY_JOB_COUNTS: JobStatusCounts = {
  queued: 0,
  processing: 0,
  completed: 0,
  failed: 0,
  total: 0,
};

interface SliceData {
  name: string;
  statusKey: keyof Omit<JobStatusCounts, 'total'>;
  value: number;
  color: string;
  badgeBg: string;
  badgeText: string;
  description: string;
}

const JobStatusDonutChartComponent: React.FC<JobStatusDonutChartProps> = ({
  counts,
  onRefresh,
  isRefreshing = false,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);

  const dataCounts = counts || EMPTY_JOB_COUNTS;
  const total = dataCounts.total || dataCounts.queued + dataCounts.processing + dataCounts.completed + dataCounts.failed;
  const denominator = total || 1;

  const slices: SliceData[] = [
    {
      name: 'Completed',
      statusKey: 'completed',
      value: dataCounts.completed,
      color: '#10B981', // emerald
      badgeBg: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/30',
      badgeText: 'text-emerald-700 dark:text-emerald-400',
      description: 'Successfully scored & feedback generated',
    },
    {
      name: 'Processing',
      statusKey: 'processing',
      value: dataCounts.processing,
      color: '#0EA5E9', // sky
      badgeBg: 'bg-sky-50 dark:bg-sky-500/10 border-sky-300 dark:border-sky-500/30',
      badgeText: 'text-sky-700 dark:text-sky-400',
      description: 'Active model inference & token analysis',
    },
    {
      name: 'Queued',
      statusKey: 'queued',
      value: dataCounts.queued,
      color: '#F59E0B', // amber
      badgeBg: 'bg-amber-50 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/30',
      badgeText: 'text-amber-700 dark:text-amber-400',
      description: 'Waiting for a worker to claim the job',
    },
    {
      name: 'Failed',
      statusKey: 'failed',
      value: dataCounts.failed,
      color: '#F43F5E', // rose
      badgeBg: 'bg-rose-50 dark:bg-rose-500/10 border-rose-300 dark:border-rose-500/30',
      badgeText: 'text-rose-700 dark:text-rose-400',
      description: 'Errored out or timed out (can retry)',
    },
  ];

  const settled = dataCounts.completed + dataCounts.failed;
  const successRate = settled > 0 ? ((dataCounts.completed / settled) * 100).toFixed(1) : null;

  // Custom Glassmorphism Tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item: SliceData = payload[0].payload;
      const pct = ((item.value / denominator) * 100).toFixed(1);

      return (
        <div className="bg-white border border-zinc-200 p-3.5 rounded-xl shadow-lg text-xs space-y-1.5 min-w-[190px]">
          <div className="font-bold text-zinc-950 flex items-center justify-between border-b border-zinc-200 pb-1.5">
            <span className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.name}</span>
            </span>
            <span className="font-mono text-zinc-950 font-bold">{item.value.toLocaleString()}</span>
          </div>

          <div className="text-zinc-600 flex justify-between">
            <span className="text-zinc-500">Proportion:</span>
            <span className="font-mono font-semibold" style={{ color: item.color }}>
              {pct}%
            </span>
          </div>

          <p className="text-[11px] text-zinc-500 pt-1 border-t border-zinc-200">
            {item.description}
          </p>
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
            <Layers className="w-4 h-4 text-zinc-700" />
            <span className="text-zinc-950">Job Distribution</span>
          </CardTitle>
          <CardDescription className="text-zinc-500">
            Scoring jobs grouped by their current queue status.
          </CardDescription>
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-600 hover:text-zinc-950 rounded-lg hover:bg-zinc-100 border border-zinc-200 transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
              title="Refresh Queue Metrics"
              aria-label="Refresh Queue Metrics"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-zinc-900' : ''}`} />
            </button>
          )}

          {/* View Toggle */}
          <div className="flex items-center bg-zinc-100 p-0.5 rounded-lg border border-zinc-200 text-xs">
            <button
              onClick={() => setViewMode('chart')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
                viewMode === 'chart'
                  ? 'bg-zinc-900 text-white shadow-sm font-semibold'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
              title="Switch to Donut Chart"
              aria-label="Switch to Donut Chart"
            >
              <PieChartIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Donut</span>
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
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* Worker Pool Status Header */}
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-50 border border-zinc-200 text-xs">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-zinc-700 shrink-0" />
            <span className="text-zinc-700">
              Jobs settled: <strong className="text-zinc-950 font-bold">{settled}</strong> of{' '}
              <strong className="text-zinc-950 font-bold">{total}</strong> &bull; Success Rate:{' '}
              <strong className="text-emerald-700 font-mono font-bold">
                {successRate !== null ? `${successRate}%` : 'N/A'}
              </strong>
            </span>
          </div>
          <Badge
            variant={dataCounts.failed > 0 ? 'danger' : 'default'}
            className={dataCounts.failed > 0
              ? 'bg-rose-50 text-rose-700 border border-rose-200 font-medium'
              : 'bg-zinc-100 text-zinc-800 border border-zinc-300 font-medium'}
          >
            {dataCounts.failed > 0 ? `${dataCounts.failed} failed` : 'No failures'}
          </Badge>
        </div>

        {viewMode === 'chart' ? (
          <div className="relative h-64 sm:h-72 w-full flex items-center justify-center">
            {/* Center total count label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-4">
              <span className="text-3xl font-black text-zinc-950 font-mono tracking-tight">
                {total.toLocaleString()}
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">
                Total Jobs
              </span>
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  align="center"
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                  formatter={(value) => {
                    const slice = slices.find((s) => s.name === value);
                    return (
                      <span className="text-zinc-700 font-medium mr-2">
                        {value}: <strong className="text-zinc-950 font-mono font-bold">{slice?.value.toLocaleString()}</strong>
                      </span>
                    );
                  }}
                />
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  innerRadius={62}
                  outerRadius={88}
                  paddingAngle={3}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={300}
                  animationEasing="ease-out"
                  onMouseEnter={(_, index) => setHoveredSlice(slices[index]?.name || null)}
                  onMouseLeave={() => setHoveredSlice(null)}
                >
                  {slices.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      className="cursor-pointer transition-opacity duration-200"
                      opacity={hoveredSlice === null || hoveredSlice === entry.name ? 1 : 0.6}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          /* Accessible Text / Table Alternative */
          <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
            <table className="w-full text-left text-xs text-zinc-700">
              <thead className="bg-zinc-50 text-[11px] uppercase tracking-wider text-zinc-500 border-b border-zinc-200 font-semibold">
                <tr>
                  <th scope="col" className="py-2.5 px-3">Status</th>
                  <th scope="col" className="py-2.5 px-3">Description</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Job Count</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Share (%)</th>
                  <th scope="col" className="py-2.5 px-3 text-center">Health Indicator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 font-mono">
                {slices.map((slice) => {
                  const pct = ((slice.value / denominator) * 100).toFixed(1);

                  return (
                    <tr key={slice.name} className="hover:bg-zinc-50 transition-colors">
                      <td className="py-2.5 px-3 font-sans font-medium text-zinc-950 flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                          style={{ backgroundColor: slice.color }}
                        />
                        <span>{slice.name}</span>
                      </td>
                      <td className="py-2.5 px-3 font-sans text-zinc-500">
                        {slice.description}
                      </td>
                      <td className="py-2.5 px-3 text-right text-zinc-950 font-bold">
                        {slice.value.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold" style={{ color: slice.color }}>
                        {pct}%
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-sans font-semibold border ${slice.badgeBg} ${slice.badgeText}`}
                        >
                          {slice.name === 'Failed' && slice.value > 10 ? 'Degraded' : 'Nominal'}
                        </span>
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

export const JobStatusDonutChart = React.memo(JobStatusDonutChartComponent);
export default JobStatusDonutChart;
