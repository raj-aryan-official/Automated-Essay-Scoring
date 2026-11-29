import React from 'react';
import { DimensionScoreDetail } from '../../api';
import { DimensionKey } from '../scoring/ControlRail';

export interface DimensionRadarChartProps {
  dimensions: DimensionScoreDetail[];
  activeDimensions: Record<DimensionKey, boolean>;
  rubricMin?: number;
  rubricMax?: number;
  className?: string;
}

const DimensionRadarChartComponent: React.FC<DimensionRadarChartProps> = ({
  dimensions,
  activeDimensions: _activeDimensions,
  rubricMin = 2.0,
  rubricMax = 12.0,
  className = '',
}) => {
  const getSubScore = (key: DimensionKey): number => {
    const found = dimensions.find((d) => d.dimension.toLowerCase().trim() === key);
    return found?.score ?? found?.subScore ?? (rubricMin + (rubricMax - rubricMin) * 0.7);
  };

  const grammarScore = getSubScore('grammar');
  const coherenceScore = getSubScore('coherence');
  const argumentScore = getSubScore('argumentation');

  const span = Math.max(1, rubricMax - rubricMin);
  const normalize = (score: number): number => {
    const raw = (score - rubricMin) / span;
    return Math.max(0.18, Math.min(1.0, raw));
  };

  const gNorm = normalize(grammarScore);
  const cNorm = normalize(coherenceScore);
  const aNorm = normalize(argumentScore);

  const cx = 150;
  const cy = 95;
  const maxR = 60;
  const cos30 = 0.866025;
  const sin30 = 0.5;

  const levels = [0.33, 0.66, 1.0];

  const pGrammar = {
    x: cx,
    y: cy - maxR * gNorm,
  };
  const pCoherence = {
    x: cx + maxR * cNorm * cos30,
    y: cy + maxR * cNorm * sin30,
  };
  const pArgument = {
    x: cx - maxR * aNorm * cos30,
    y: cy + maxR * aNorm * sin30,
  };

  const dataPolygon = `${pGrammar.x},${pGrammar.y} ${pCoherence.x},${pCoherence.y} ${pArgument.x},${pArgument.y}`;
  const avgSubScore = (grammarScore + coherenceScore + argumentScore) / 3;

  return (
    <div
      className={`bg-white border border-zinc-200 rounded-xl p-4 shadow-sm space-y-2 ${className}`}
    >
      <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-zinc-900" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900">
            Dimensional Profile
          </h3>
        </div>
        <span className="font-mono text-[11px] text-zinc-600">
          Avg: <strong className="text-zinc-900">{avgSubScore.toFixed(1)}</strong> / {rubricMax.toFixed(1)}
        </span>
      </div>

      <div className="relative flex justify-center py-1">
        <svg
          viewBox="0 0 300 190"
          className="w-full max-w-[280px] h-auto overflow-visible select-none"
          role="img"
          aria-label="3-axis radar chart summarizing Grammar, Coherence, and Argumentation scores"
        >
          {levels.map((lvl) => {
            const p0 = `${cx},${cy - maxR * lvl}`;
            const p1 = `${cx + maxR * lvl * cos30},${cy + maxR * lvl * sin30}`;
            const p2 = `${cx - maxR * lvl * cos30},${cy + maxR * lvl * sin30}`;
            return (
              <polygon
                key={lvl}
                points={`${p0} ${p1} ${p2}`}
                fill="none"
                stroke="#e4e4e7"
                strokeWidth="1"
                strokeDasharray={lvl === 1.0 ? 'none' : '3,3'}
              />
            );
          })}

          <line
            x1={cx}
            y1={cy}
            x2={cx}
            y2={cy - maxR}
            stroke="#e4e4e7"
            strokeWidth="1"
          />
          <line
            x1={cx}
            y1={cy}
            x2={cx + maxR * cos30}
            y2={cy + maxR * sin30}
            stroke="#e4e4e7"
            strokeWidth="1"
          />
          <line
            x1={cx}
            y1={cy}
            x2={cx - maxR * cos30}
            y2={cy + maxR * sin30}
            stroke="#e4e4e7"
            strokeWidth="1"
          />

          <polygon
            points={dataPolygon}
            fill="rgba(24, 24, 27, 0.06)"
            stroke="#18181b"
            strokeWidth="1.5"
            strokeLinejoin="round"
            className="transition-all duration-500 ease-out"
          />

          <circle
            cx={pGrammar.x}
            cy={pGrammar.y}
            r="3.5"
            className="transition-all duration-500 fill-zinc-900 stroke-white stroke-2"
          />
          <circle
            cx={pCoherence.x}
            cy={pCoherence.y}
            r="3.5"
            className="transition-all duration-500 fill-zinc-900 stroke-white stroke-2"
          />
          <circle
            cx={pArgument.x}
            cy={pArgument.y}
            r="3.5"
            className="transition-all duration-500 fill-zinc-900 stroke-white stroke-2"
          />

          <text
            x={cx}
            y={cy - maxR - 10}
            textAnchor="middle"
            className="text-[11px] font-bold fill-zinc-900"
          >
            Grammar
          </text>
          <text
            x={cx}
            y={cy - maxR - 1}
            textAnchor="middle"
            className="text-[10px] font-mono fill-zinc-600 font-semibold"
          >
            {grammarScore.toFixed(1)}
          </text>

          <text
            x={cx + maxR * cos30 + 10}
            y={cy + maxR * sin30 + 12}
            textAnchor="start"
            className="text-[11px] font-bold fill-zinc-900"
          >
            Coherence
          </text>
          <text
            x={cx + maxR * cos30 + 10}
            y={cy + maxR * sin30 + 23}
            textAnchor="start"
            className="text-[10px] font-mono fill-zinc-600 font-semibold"
          >
            {coherenceScore.toFixed(1)}
          </text>

          <text
            x={cx - maxR * cos30 - 10}
            y={cy + maxR * sin30 + 12}
            textAnchor="end"
            className="text-[11px] font-bold fill-zinc-900"
          >
            Argumentation
          </text>
          <text
            x={cx - maxR * cos30 - 10}
            y={cy + maxR * sin30 + 23}
            textAnchor="end"
            className="text-[10px] font-mono fill-zinc-600 font-semibold"
          >
            {argumentScore.toFixed(1)}
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-zinc-200 text-[10px] font-mono">
        <div className="flex items-center justify-center gap-1.5 py-1 px-2 rounded bg-zinc-50 border border-zinc-200">
          <span className="w-1.5 h-1.5 rounded-full bg-zinc-900" />
          <span className="text-zinc-600">Grammar:</span>
          <span className="font-bold text-zinc-900">{grammarScore.toFixed(1)}</span>
        </div>
        <div className="flex items-center justify-center gap-1.5 py-1 px-2 rounded bg-zinc-50 border border-zinc-200">
          <span className="w-1.5 h-1.5 rounded-full bg-zinc-900" />
          <span className="text-zinc-600">Coherence:</span>
          <span className="font-bold text-zinc-900">{coherenceScore.toFixed(1)}</span>
        </div>
        <div className="flex items-center justify-center gap-1.5 py-1 px-2 rounded bg-zinc-50 border border-zinc-200">
          <span className="w-1.5 h-1.5 rounded-full bg-zinc-900" />
          <span className="text-zinc-600">Arg:</span>
          <span className="font-bold text-zinc-900">{argumentScore.toFixed(1)}</span>
        </div>
      </div>
    </div>
  );
};

export const DimensionRadarChart = React.memo(DimensionRadarChartComponent);
export default DimensionRadarChart;
