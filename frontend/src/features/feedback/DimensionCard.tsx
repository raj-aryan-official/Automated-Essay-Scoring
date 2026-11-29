import React, { useMemo } from 'react';
import { DimensionScoreDetail } from '../../api';
import { DimensionKey } from '../scoring/ControlRail';
import { ContextHelp } from '../../components/ui';
import {
  PenTool,
  Layers,
  Scale,
  ChevronDown,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

export interface DimensionCardProps {
  dimension: DimensionScoreDetail;
  dimKey: DimensionKey;
  isVisible: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSelectDimension?: (dimKey: DimensionKey) => void;
  rubricMin?: number;
  rubricMax?: number;
}

export interface FeedbackItem {
  id: string;
  severity: 'high' | 'moderate' | 'proficient';
  chipLabel: string;
  chipClass: string;
  category: string;
  text: string;
}

const DimensionCardComponent: React.FC<DimensionCardProps> = ({
  dimension,
  dimKey,
  isVisible,
  isExpanded,
  onToggleExpand,
  onSelectDimension,
  rubricMin = 2.0,
  rubricMax = 12.0,
}) => {
  const currentScore = dimension.score ?? dimension.subScore ?? rubricMin;
  const rawFeedback = dimension.feedback || dimension.feedbackText || 'Pedagogical feedback pending.';

  const span = Math.max(1, rubricMax - rubricMin);
  const normalized = Math.max(0, Math.min(1, (currentScore - rubricMin) / span));
  const percent = Math.round(normalized * 100);

  const meta = useMemo(() => {
    switch (dimKey) {
      case 'grammar':
        return {
          title: 'Grammar & Mechanics',
          icon: PenTool,
          iconColor: 'text-zinc-800',
          iconBg: 'bg-zinc-100 border-zinc-200',
          borderActive: 'border-l-4 border-l-zinc-900',
        };
      case 'coherence':
        return {
          title: 'Coherence & Organization',
          icon: Layers,
          iconColor: 'text-zinc-800',
          iconBg: 'bg-zinc-100 border-zinc-200',
          borderActive: 'border-l-4 border-l-zinc-700',
        };
      case 'argumentation':
      default:
        return {
          title: 'Argumentation & Evidence',
          icon: Scale,
          iconColor: 'text-zinc-800',
          iconBg: 'bg-zinc-100 border-zinc-200',
          borderActive: 'border-l-4 border-l-zinc-900',
        };
    }
  }, [dimKey]);

  const severityBadge = useMemo(() => {
    if (normalized < 0.35) {
      return {
        label: 'High Priority',
        badgeClass: 'bg-rose-50 text-rose-900 border-rose-200',
        strokeColor: '#e11d48',
      };
    } else if (normalized < 0.70) {
      return {
        label: 'Moderate',
        badgeClass: 'bg-amber-50 text-amber-900 border-amber-200',
        strokeColor: '#d97706',
      };
    } else {
      return {
        label: 'Proficient',
        badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-200',
        strokeColor: '#059669',
      };
    }
  }, [normalized]);

  const oneLineSummary = useMemo(() => {
    const sentences = rawFeedback.split(/(?<=[.!?])\s+/).filter(Boolean);
    if (sentences.length > 0 && sentences[0].length < 120) {
      return sentences[0];
    }
    if (normalized >= 0.70) {
      return `Exemplary command of ${dimKey} conventions with mature stylistic execution.`;
    } else if (normalized >= 0.35) {
      return `Competent foundation in ${dimKey} with actionable opportunities for refinement.`;
    } else {
      return `Priority growth area: structural deficiencies in ${dimKey} warrant focused revision.`;
    }
  }, [rawFeedback, normalized, dimKey]);

  const feedbackItems = useMemo<FeedbackItem[]>(() => {
    const sentences = rawFeedback.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 10);
    const items: FeedbackItem[] = [];

    const rankSentence = (sentence: string, idx: number): FeedbackItem => {
      const lower = sentence.toLowerCase();
      let severity: 'high' | 'moderate' | 'proficient' = 'moderate';
      let chipLabel = 'Moderate';
      let chipClass = 'bg-amber-50 text-amber-900 border-amber-200';
      let category = 'Growth Area';

      if (
        lower.includes('review') ||
        lower.includes('exceeding') ||
        lower.includes('run-on') ||
        lower.includes('lacks') ||
        lower.includes('comma splice') ||
        lower.includes('fragment') ||
        lower.includes('missing') ||
        lower.includes('delineate') ||
        normalized < 0.35
      ) {
        severity = 'high';
        chipLabel = 'High Priority';
        chipClass = 'bg-rose-50 text-rose-900 border-rose-200';
        category = 'Priority Fix';
      } else if (
        lower.includes('exemplary') ||
        lower.includes('good') ||
        lower.includes('effective') ||
        lower.includes('solid') ||
        lower.includes('maintain') ||
        normalized >= 0.70
      ) {
        severity = 'proficient';
        chipLabel = 'Proficient';
        chipClass = 'bg-emerald-50 text-emerald-900 border-emerald-200';
        category = 'Strength';
      }

      return {
        id: `${dimKey}-item-${idx}`,
        severity,
        chipLabel,
        chipClass,
        category,
        text: sentence.trim(),
      };
    };

    if (sentences.length > 0) {
      sentences.forEach((s, idx) => items.push(rankSentence(s, idx)));
    } else {
      items.push({
        id: `${dimKey}-item-0`,
        severity: normalized < 0.35 ? 'high' : normalized < 0.70 ? 'moderate' : 'proficient',
        chipLabel: severityBadge.label,
        chipClass: severityBadge.badgeClass,
        category: 'Diagnostic Observation',
        text: rawFeedback,
      });
    }

    const severityOrder = { high: 0, moderate: 1, proficient: 2 };
    return items.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  }, [rawFeedback, normalized, dimKey, severityBadge]);

  const circleR = 13;
  const circumference = 2 * Math.PI * circleR;
  const strokeDashoffset = circumference - normalized * circumference;

  const IconComponent = meta.icon;

  return (
    <div
      id={`drawer-item-${dimKey}`}
      className={`transition-all duration-300 ease-in-out ${
        isVisible
          ? 'opacity-100 max-h-[800px] mb-3 transform translate-y-0'
          : 'opacity-0 max-h-0 mb-0 overflow-hidden transform -translate-y-2 pointer-events-none'
      }`}
    >
      <div
        className={`bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-sm transition-all hover:border-zinc-300 ${
          meta.borderActive
        }`}
      >
        {/* CARD HEADER */}
        <div
          role="button"
          tabIndex={0}
          aria-expanded={isExpanded}
          onClick={() => {
            onToggleExpand();
            if (onSelectDimension) onSelectDimension(dimKey);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onToggleExpand();
              if (onSelectDimension) onSelectDimension(dimKey);
            }
          }}
          className="p-4 cursor-pointer select-none flex items-start justify-between gap-3 bg-zinc-50 hover:bg-zinc-100/80 transition-colors"
        >
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div
              className={`p-2 rounded-lg border shrink-0 mt-0.5 ${meta.iconBg} ${meta.iconColor}`}
            >
              <IconComponent className="w-4 h-4" />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900">
                  {meta.title}
                </h4>
                <ContextHelp topic={dimKey} position="bottom" />
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${severityBadge.badgeClass}`}
                >
                  {severityBadge.label}
                </span>
              </div>

              <p className="text-xs text-zinc-600 leading-snug line-clamp-2 font-sans pr-2">
                {oneLineSummary}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-center">
            <div className="flex items-center gap-2">
              <div className="relative w-9 h-9 flex items-center justify-center">
                <svg className="w-9 h-9 -rotate-90 transform" viewBox="0 0 36 36">
                  <circle
                    cx="18"
                    cy="18"
                    r={circleR}
                    stroke="#e4e4e7"
                    strokeWidth="3"
                    fill="none"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r={circleR}
                    stroke={severityBadge.strokeColor}
                    strokeWidth="3.2"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    className="transition-all duration-700 ease-out"
                    fill="none"
                  />
                </svg>
                <span className="absolute font-mono text-[9px] font-bold text-zinc-900">
                  {percent}%
                </span>
              </div>

              <div className="text-right">
                <div className="font-mono text-xs font-black text-zinc-900">
                  {currentScore.toFixed(1)}
                </div>
                <div className="text-[10px] font-mono text-zinc-500">
                  / {rubricMax.toFixed(0)} pts
                </div>
              </div>
            </div>

            <div
              className={`p-1 text-zinc-400 hover:text-zinc-800 rounded transition-transform duration-200 ${
                isExpanded ? 'rotate-180' : 'rotate-0'
              }`}
            >
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Small Horizontal Gauge Bar */}
        <div className="h-0.5 w-full bg-zinc-100 overflow-hidden">
          <div
            className="h-full transition-all duration-500 ease-out"
            style={{
              width: `${percent}%`,
              backgroundColor: severityBadge.strokeColor,
            }}
          />
        </div>

        {/* EXPANDED CONTENT */}
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
            isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div className="p-4 pt-3 border-t border-zinc-200 bg-white space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-zinc-500 pb-1 border-b border-zinc-200">
                <span className="font-semibold uppercase tracking-wider text-[10px]">
                  Diagnostic Observations ({feedbackItems.length})
                </span>
                <span className="text-[10px] font-mono text-zinc-400">Sorted by Severity</span>
              </div>

              <div className="space-y-2.5">
                {feedbackItems.map((item) => {
                  let SeverityIcon = AlertTriangle;
                  if (item.severity === 'high') SeverityIcon = AlertCircle;
                  else if (item.severity === 'proficient') SeverityIcon = CheckCircle2;

                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs space-y-1.5 transition-colors hover:border-zinc-300 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <SeverityIcon className="w-3.5 h-3.5 text-zinc-700" />
                          <span className="font-semibold text-zinc-900">{item.category}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${item.chipClass}`}>
                          {item.chipLabel}
                        </span>
                      </div>
                      <p className="text-zinc-700 text-xs leading-relaxed font-sans">{item.text}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const DimensionCard = React.memo(DimensionCardComponent);
export default DimensionCard;
