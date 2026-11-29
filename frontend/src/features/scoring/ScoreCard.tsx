import React, { useMemo, useState } from 'react';
import { EssayScoreResponse, EssayDetailResponse } from '../../api';
import { ContextHelp } from '../../components/ui';
import { useCountUp } from '../../hooks';
import {
  AlertTriangle,
  AlertCircle,
  Award,
  Clock,
  CheckCircle2,
  Gauge,
  ArrowRight,
} from 'lucide-react';

export interface ScoreCardProps {
  scoreData: EssayScoreResponse;
  confidenceThreshold: number;
  essay?: EssayDetailResponse;
  isSticky?: boolean;
  isDrawerOpen?: boolean;
  onToggleDrawer?: () => void;
  className?: string;
}

const ScoreCardComponent: React.FC<ScoreCardProps> = ({
  scoreData,
  confidenceThreshold,
  essay,
  isSticky = true,
  isDrawerOpen = true,
  onToggleDrawer,
  className = '',
}) => {
  const {
    holisticScore,
    rubricBand,
    confidence,
    modelVersion,
    reviewerOverrideScore,
    reviewerOverrideReason,
  } = scoreData;

  const rubricMin = scoreData.rubricMin ?? 2.0;
  const rubricMax = scoreData.rubricMax ?? 12.0;
  const rubricSpan = Math.max(1, rubricMax - rubricMin);

  // Animate the holistic score counting up (300ms cubic ease-out, zero delay)
  const animatedScore = useCountUp(holisticScore, rubricMin, 300);

  // Normalized score between 0% and 100% of the rubric range
  const normalizedPercent = Math.round(
    Math.max(0, Math.min(1, (holisticScore - rubricMin) / rubricSpan)) * 100
  );

  // Segmented Rubric Bands definition (4 standard academic tiers)
  const bands = useMemo(() => {
    return [
      {
        key: 'below_basic',
        label: 'Below Basic',
        descriptor: 'Needs Revision',
        icon: <AlertCircle className="w-3.5 h-3.5 text-zinc-500 shrink-0" aria-hidden="true" />,
        min: rubricMin,
        max: rubricMin + 0.25 * rubricSpan,
      },
      {
        key: 'basic',
        label: 'Basic',
        descriptor: 'Developing',
        icon: <Clock className="w-3.5 h-3.5 text-zinc-500 shrink-0" aria-hidden="true" />,
        min: rubricMin + 0.25 * rubricSpan,
        max: rubricMin + 0.50 * rubricSpan,
      },
      {
        key: 'proficient',
        label: 'Proficient',
        descriptor: 'Meets Standard',
        icon: <CheckCircle2 className="w-3.5 h-3.5 text-zinc-600 shrink-0" aria-hidden="true" />,
        min: rubricMin + 0.50 * rubricSpan,
        max: rubricMin + 0.75 * rubricSpan,
      },
      {
        key: 'advanced',
        label: 'Advanced',
        descriptor: 'Exceeds Standard',
        icon: <Award className="w-3.5 h-3.5 text-zinc-800 shrink-0" aria-hidden="true" />,
        min: rubricMin + 0.75 * rubricSpan,
        max: rubricMax,
      },
    ];
  }, [rubricMin, rubricMax, rubricSpan]);

  // Determine which band is active
  const activeBandIndex = useMemo(() => {
    const bandLower = (rubricBand || '').toLowerCase().replace(/\s+/g, '_');
    const indexByLabel = bands.findIndex(
      (b) => bandLower.includes(b.key) || b.label.toLowerCase() === (rubricBand || '').toLowerCase()
    );
    if (indexByLabel !== -1) return indexByLabel;

    // Fallback: match by score range
    return bands.findIndex((b, idx) => {
      if (idx === bands.length - 1) return holisticScore >= b.min;
      return holisticScore >= b.min && holisticScore < b.max;
    });
  }, [rubricBand, holisticScore, bands]);

  const activeBand = bands[activeBandIndex >= 0 ? activeBandIndex : 2];

  // Model Confidence Categorization
  let confidenceLabel = 'High Confidence';
  if (confidence < 0.70) {
    confidenceLabel = 'Low Confidence';
  } else if (confidence < 0.85) {
    confidenceLabel = 'Moderate Confidence';
  }

  const [isScaleOpenMobile, setIsScaleOpenMobile] = useState<boolean>(true);

  // Warning check: confidence drops below reviewer's slider threshold
  const isBelowThreshold = confidence < confidenceThreshold;

  return (
    <div
      id="holistic-score-card"
      className={`${
        isSticky
          ? 'sticky top-16 z-20 backdrop-blur-md bg-white/95 shadow-sm'
          : 'bg-white'
      } border border-zinc-200 rounded-xl p-4 sm:p-5 transition-all mb-6 space-y-4 ${className}`}
    >
      {/* ===================================================================
          ROW 1: Dedicated 2-Section Layout: Score Group (Left) & Context/Confidence (Right)
          Prevents any text collision across all screen sizes
          =================================================================== */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        {/* Score & Rubric Band Group */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-6 min-w-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Holistic Score
              </span>
              <span className="text-[10px] font-mono text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200">
                Scale {rubricMin.toFixed(0)} - {rubricMax.toFixed(0)} pts
              </span>
            </div>

            <div className="flex items-baseline gap-2.5">
              <span
                id="holistic-score-value"
                className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-zinc-900"
              >
                {animatedScore.toFixed(2)}
              </span>
              <div className="flex flex-col">
                <span className="text-sm sm:text-base font-bold text-zinc-600 font-sans whitespace-nowrap">
                  out of {rubricMax.toFixed(1)}
                </span>
                <span className="text-[10px] text-zinc-500 font-medium">
                  Automated BERT rubric calibration
                </span>
              </div>
            </div>
          </div>

          <div className="h-10 w-px bg-zinc-200 hidden sm:block" />

          {/* Assigned Band Pill */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-600">
                Assigned Band
              </span>
              <ContextHelp topic="rubricBand" position="bottom" />
            </div>
            <div className="flex items-center">
              <span
                id="rubric-band-badge"
                className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-zinc-100 text-zinc-900 border border-zinc-300"
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-zinc-700" />
                {rubricBand || activeBand.label}
              </span>
            </div>
          </div>
        </div>

        {/* Right Section: Essay Details & Confidence Meter */}
        <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-start sm:items-center md:items-end lg:items-center gap-4">
          {essay && (
            <div className="flex flex-col text-xs text-zinc-600 space-y-1 max-w-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-zinc-900 truncate" title={essay.prompt_title || `Essay ${essay.id.slice(0, 8)}`}>
                  {essay.prompt_title || `Essay ${essay.id.slice(0, 8)}`}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-zinc-100 text-zinc-700 uppercase border border-zinc-200 shrink-0">
                  {essay.status}
                </span>
              </div>
              <div className="text-[11px] text-zinc-500 font-mono">
                <span>{essay.raw_text.trim().split(/\s+/).filter(Boolean).length} words</span>
                <span className="mx-1.5 text-zinc-300">|</span>
                <span>{essay.raw_text.length.toLocaleString()} chars</span>
              </div>
            </div>
          )}

          {/* Model Confidence Meter */}
          <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Model confidence
              </span>
              <ContextHelp topic="confidence" position="bottom" />
            </div>

            <div className="flex items-center gap-2.5">
              <div className="w-28 sm:w-32 h-2.5 bg-zinc-100 rounded-full overflow-hidden border border-zinc-200 p-0.5 flex items-center">
                <div
                  className="h-full rounded-full transition-all duration-700 bg-zinc-900"
                  style={{ width: `${Math.round(confidence * 100)}%` }}
                />
              </div>

              <div
                id="confidence-badge"
                className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border border-zinc-300 bg-zinc-100 text-zinc-900 whitespace-nowrap"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-900" />
                <span className="font-mono font-bold">{(confidence * 100).toFixed(1)}%</span>
                <span className="text-[10px] text-zinc-500 hidden sm:inline">({confidenceLabel})</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================
          ROW 2: Segmented Rubric-Band Bar
          =================================================================== */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-zinc-800">
            <Gauge className="w-3.5 h-3.5 text-zinc-700" />
            <span>Rubric Band Scale</span>
            <ContextHelp topic="rubricBand" position="bottom" />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsScaleOpenMobile((prev: boolean) => !prev)}
              aria-expanded={isScaleOpenMobile}
              className="sm:hidden text-[11px] font-semibold text-zinc-800 py-1 px-2.5 rounded bg-zinc-100 border border-zinc-200 min-h-[32px] flex items-center"
            >
              {isScaleOpenMobile ? 'Compact' : 'Expand Scale'}
            </button>
            <span className="hidden sm:inline text-[11px] text-zinc-500 font-mono">
              Score: <strong className="text-zinc-900 font-mono">{holisticScore.toFixed(2)}</strong> / {rubricMax.toFixed(1)} ({activeBand.label} · {normalizedPercent}%)
            </span>
          </div>
        </div>

        {/* 4-Segment Grid */}
        {isScaleOpenMobile && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
            {bands.map((band, idx) => {
              const isCurrent = idx === activeBandIndex;
              return (
                <div
                  key={band.key}
                  className={`relative rounded-xl border p-3 transition-all duration-150 flex flex-col justify-between ${
                    isCurrent
                      ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-zinc-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1 gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={isCurrent ? 'text-white' : 'text-zinc-500'}>
                        {band.icon}
                      </span>
                      <span
                        className={`text-xs font-bold tracking-tight truncate ${
                          isCurrent ? 'text-white font-black' : 'text-zinc-800'
                        }`}
                      >
                        {band.label}
                      </span>
                    </div>
                    {isCurrent && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white text-zinc-950 uppercase tracking-wider shrink-0">
                        Current
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] pt-1">
                    <span className={`font-mono whitespace-nowrap ${isCurrent ? 'text-zinc-300' : 'text-zinc-500'}`}>
                      {band.min.toFixed(1)} - {band.max.toFixed(1)} pts
                    </span>
                    <span className={`text-[10px] font-semibold whitespace-nowrap ${isCurrent ? 'text-zinc-200' : 'text-zinc-500'}`}>
                      {band.descriptor}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ===================================================================
          ROW 3: Human Reviewer Override Chip (if applied)
          =================================================================== */}
      {reviewerOverrideScore !== null && reviewerOverrideScore !== undefined && (
        <div
          id="reviewer-override-box"
          className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl text-xs text-zinc-900 flex flex-wrap items-center justify-between gap-3 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-zinc-900" />
            <div>
              <span className="font-bold text-zinc-900 uppercase tracking-wider text-[11px]">
                Teacher Reviewer Override:
              </span>{' '}
              <span className="font-mono font-bold text-sm text-zinc-900 ml-1">
                {reviewerOverrideScore.toFixed(2)}
              </span>
              <span className="text-zinc-500 font-mono ml-1">/ {rubricMax.toFixed(1)}</span>
            </div>
          </div>
          {reviewerOverrideReason && (
            <p className="text-xs text-zinc-700 italic font-sans max-w-xl truncate">
              &ldquo;{reviewerOverrideReason}&rdquo;
            </p>
          )}
        </div>
      )}

      {/* ===================================================================
          ROW 4: "Low confidence - recommend human review" Warning Banner
          =================================================================== */}
      {isBelowThreshold && (
        <div
          id="confidence-threshold-warning"
          role="alert"
          className="p-4 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-950 flex items-start gap-3 shadow-sm animate-fade-in"
        >
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-1">
            <div className="font-bold text-amber-900 text-sm flex items-center gap-2">
              <span>Low confidence - recommend human review</span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-950 border border-amber-300">
                {(confidence * 100).toFixed(1)}% &lt; {(confidenceThreshold * 100).toFixed(0)}%
              </span>
            </div>
            <p className="text-xs text-amber-900 leading-relaxed font-sans">
              The model certainty of{' '}
              <strong className="font-mono text-zinc-900">{(confidence * 100).toFixed(1)}%</strong> is below
              your active confidence threshold (
              <strong className="font-mono text-zinc-900">{(confidenceThreshold * 100).toFixed(0)}%</strong>
              ). This essay presents non-standard syntactical structures or borderline rubric traits.
              Manual inspection in the Reviewer Override Panel is recommended before finalization.
            </p>
          </div>
        </div>
      )}

      {/* Footer Model Telemetry & Feedback Drawer Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 pt-2 border-t border-zinc-200">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] min-w-0">
          <span>Model:</span>
          <span className="text-zinc-800 font-semibold">BERT + regression head</span>
          <span className="text-zinc-300">|</span>
          <span>Checkpoint {modelVersion ?? 'unregistered'}</span>
        </div>

        {onToggleDrawer && (
          <button
            type="button"
            onClick={onToggleDrawer}
            className="text-xs text-zinc-900 hover:text-black font-semibold transition flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>{isDrawerOpen ? 'Hide feedback' : 'Show feedback'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

export const ScoreCard = React.memo(ScoreCardComponent);
export default ScoreCard;
