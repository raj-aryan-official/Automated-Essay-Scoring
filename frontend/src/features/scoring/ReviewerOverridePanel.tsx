import React, { useState, useMemo } from 'react';
import { EssayScoreResponse, submitReview } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Modal, Slider } from '../../components/ui';
import {
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Minus,
  Plus,
  FileText,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  ClipboardCheck,
  Edit3,
} from 'lucide-react';

export interface AuditTrailItem {
  id: string;
  type: 'AI_INFERENCE' | 'TEACHER_OVERRIDE';
  who: string;
  role?: string;
  when: string;
  score: number;
  oldScore?: number;
  rubricBand?: string;
  reason?: string;
  delta?: number;
}

export interface ReviewerOverridePanelProps {
  essayId: string;
  scoreData: EssayScoreResponse;
  onReviewSubmitted: (updatedScore: EssayScoreResponse) => void;
  className?: string;
}

const QUICK_REASONS = [
  'Argument stronger than detected',
  'Grammar over-penalized',
  'Nuanced thesis unrecognized',
  'Coherence flow under-scored',
  'Contextual evidence exemplary',
  'Prompt constraints misunderstood',
];

const MIN_REASON_CHARS = 15;

export const ReviewerOverridePanel: React.FC<ReviewerOverridePanelProps> = ({
  essayId,
  scoreData,
  onReviewSubmitted,
  className = '',
}) => {
  const { user } = useAuth();

  const rubricMin = scoreData.rubricMin ?? 2.0;
  const rubricMax = scoreData.rubricMax ?? 12.0;

  // Initial override score
  const initialOverrideVal = useMemo<number>(() => {
    if (scoreData.reviewerOverrideScore !== null && scoreData.reviewerOverrideScore !== undefined) {
      return Number(scoreData.reviewerOverrideScore);
    }
    return Number(scoreData.holisticScore.toFixed(1));
  }, [scoreData.reviewerOverrideScore, scoreData.holisticScore]);

  const [overrideScoreNum, setOverrideScoreNum] = useState<number>(initialOverrideVal);
  const [overrideReason, setOverrideReason] = useState<string>(
    scoreData.reviewerOverrideReason || ''
  );

  const [isConfirmOpen, setIsConfirmOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState<boolean>(
    !scoreData.reviewerOverrideScore && !scoreData.reviewerOverrideReason
  );

  // Score difference delta
  const delta = useMemo(() => {
    return +(overrideScoreNum - scoreData.holisticScore).toFixed(2);
  }, [overrideScoreNum, scoreData.holisticScore]);

  const deltaFormatted = useMemo(() => {
    if (delta > 0) return `+${delta.toFixed(2)}`;
    if (delta < 0) return `${delta.toFixed(2)}`;
    return '±0.00';
  }, [delta]);

  const hasExistingOverride =
    scoreData.reviewerOverrideScore !== null &&
    scoreData.reviewerOverrideScore !== undefined;

  // Character minimum validation
  const reasonCharCount = overrideReason.trim().length;
  const isReasonValid = reasonCharCount >= MIN_REASON_CHARS;

  // Stepper handlers
  const handleDecrement = () => {
    setOverrideScoreNum((prev) => Math.max(rubricMin, +(prev - 0.5).toFixed(1)));
  };

  const handleIncrement = () => {
    setOverrideScoreNum((prev) => Math.min(rubricMax, +(prev + 0.5).toFixed(1)));
  };

  // Quick-select chip handler
  const handleSelectChip = (chip: string) => {
    setOverrideReason((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chip;
      if (trimmed.includes(chip)) return trimmed;
      return `${trimmed}; ${chip}`;
    });
    setError(null);
  };

  // Validation before opening modal
  const handleOpenConfirmModal = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isNaN(overrideScoreNum) || overrideScoreNum < rubricMin || overrideScoreNum > rubricMax) {
      setError(`Override score must be between ${rubricMin} and ${rubricMax} (rubric range).`);
      return;
    }

    if (!isReasonValid) {
      setError(`A minimum of ${MIN_REASON_CHARS} characters is required for pedagogical auditing.`);
      return;
    }

    setIsConfirmOpen(true);
  };

  // Final submit execution
  const executeSubmit = async () => {
    setError(null);
    setSuccessMessage(null);

    try {
      setIsSubmitting(true);
      const updatedScore = await submitReview(essayId, {
        reviewer_override_score: overrideScoreNum,
        reviewer_override_reason: overrideReason.trim(),
      });

      setSuccessMessage('Reviewer override applied and essay finalized successfully.');
      setIsConfirmOpen(false);
      setIsEditing(false);
      onReviewSubmitted(updatedScore);
    } catch (err: any) {
      console.error('[ReviewerOverridePanel] Failed to submit review:', err);
      setError(
        err.response?.data?.detail ||
          err.message ||
          'Failed to submit reviewer override.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      id="reviewer-override-panel"
      className={`bg-white border border-zinc-200 rounded-xl p-5 shadow-sm space-y-4 ${className}`}
    >
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-900">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-800">
              Reviewer Override Panel
            </h3>
            <p className="text-[10px] text-zinc-500 font-mono">
              Rubric Range: {rubricMin.toFixed(1)} - {rubricMax.toFixed(1)}
            </p>
          </div>
        </div>
      </div>

      {/* OVERRIDE FORM */}
      <div className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-900 rounded-lg text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div
            id="override-success-banner"
            className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg text-xs flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* AUDIT TRAIL TIMELINE */}
        {hasExistingOverride && !isEditing ? (
          <div id="override-finalized-card" className="space-y-4">
            <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-xl space-y-3.5">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-zinc-900" />
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-900">
                    Audit Trail Timeline
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-zinc-200 border border-zinc-300 text-zinc-900 font-bold">
                  FINALIZED
                </span>
              </div>

              <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-300">
                {/* Event 1: Automated Model Inference */}
                <div className="relative text-xs space-y-1">
                  <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-white border-2 border-zinc-700 flex items-center justify-center">
                    <FileText className="w-2.5 h-2.5 text-zinc-700" />
                  </div>
                  <div className="flex items-center justify-between text-zinc-600">
                    <span className="font-semibold text-zinc-800">Automated Model Assessment</span>
                    <span className="text-[10px] font-mono">
                      {scoreData.modelVersion || 'unregistered'}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-600 font-mono">
                    Initial Holistic Score:{' '}
                    <span className="text-zinc-900 font-bold">
                      {scoreData.holisticScore.toFixed(2)}
                    </span>{' '}
                    / {rubricMax.toFixed(1)} ({scoreData.rubricBand})
                  </div>
                </div>

                {/* Event 2: Human Educator Override */}
                <div className="relative text-xs space-y-1.5">
                  <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-zinc-900 border-2 border-white flex items-center justify-center">
                    <UserCheck className="w-2.5 h-2.5 text-white" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-zinc-900">
                      {user?.email || 'Teacher (Reviewer)'}
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono flex items-center gap-1">
                      <Clock className="w-3 h-3 text-zinc-400" />
                      {scoreData.reviewerOverrideAt
                        ? new Date(scoreData.reviewerOverrideAt).toLocaleString()
                        : 'Recorded'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white border border-zinc-200 text-[11px] shadow-sm">
                    <span className="text-zinc-500">Transition:</span>
                    <span className="line-through text-zinc-400 font-mono">
                      {scoreData.holisticScore.toFixed(2)}
                    </span>
                    <span className="text-zinc-400">&rarr;</span>
                    <span className="text-zinc-900 font-mono font-bold text-sm">
                      {scoreData.reviewerOverrideScore?.toFixed(2)}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-900 font-semibold border border-zinc-300">
                      {deltaFormatted}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-700 italic bg-white p-2.5 rounded-lg border border-zinc-200">
                    &ldquo;{scoreData.reviewerOverrideReason}&rdquo;
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                id="btn-edit-override"
                onClick={() => setIsEditing(true)}
                className="px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-semibold border border-zinc-300 transition flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Modify Override</span>
              </button>
            </div>
          </div>
        ) : (
          /* TEACHER OVERRIDE FORM */
          <form onSubmit={handleOpenConfirmModal} className="space-y-4">
            {/* 1. Comparison */}
            <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl space-y-2">
              <div className="grid grid-cols-2 gap-2.5">
                {/* Model Score */}
                <div className="text-center p-2.5 rounded-lg bg-white border border-zinc-200 shadow-xs flex flex-col justify-between min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-0.5 truncate">
                    Model Score
                  </div>
                  <div className="text-lg sm:text-xl font-black font-mono text-zinc-900 truncate">
                    {scoreData.holisticScore.toFixed(2)}
                    <span className="text-xs font-normal text-zinc-400 ml-1">
                      / {rubricMax.toFixed(0)}
                    </span>
                  </div>
                  <div className="mt-1">
                    <span className="inline-block text-[9px] px-1.5 py-0.5 rounded-md bg-zinc-100 text-zinc-700 border border-zinc-200 font-medium truncate max-w-full">
                      {scoreData.rubricBand}
                    </span>
                  </div>
                </div>

                {/* Override Score */}
                <div className="text-center p-2.5 rounded-lg bg-zinc-900 text-white border border-zinc-900 shadow-xs flex flex-col justify-between min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-300 mb-0.5 truncate">
                    Adjusted Override
                  </div>
                  <div className="text-lg sm:text-xl font-black font-mono text-white truncate">
                    {overrideScoreNum.toFixed(2)}
                    <span className="text-xs font-normal text-zinc-400 ml-1">
                      / {rubricMax.toFixed(0)}
                    </span>
                  </div>
                  <div className="mt-1">
                    <span className="inline-block text-[9px] px-1.5 py-0.5 rounded-md bg-zinc-800 text-zinc-200 border border-zinc-700 font-medium truncate max-w-full">
                      Human Calibrated
                    </span>
                  </div>
                </div>
              </div>

              {/* Delta Comparison Bar */}
              <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs">
                <span className="text-zinc-500 font-medium text-[11px]">Adjustment Delta:</span>
                <span className="inline-flex items-center gap-1 font-mono font-bold text-xs text-zinc-900">
                  {delta > 0 ? (
                    <TrendingUp className="w-3.5 h-3.5 text-zinc-900" />
                  ) : delta < 0 ? (
                    <TrendingDown className="w-3.5 h-3.5 text-zinc-900" />
                  ) : (
                    <span className="text-[11px] leading-none text-zinc-500">±</span>
                  )}
                  <span>{deltaFormatted} pts</span>
                </span>
              </div>
            </div>

            {/* 2. Stepper & Slider */}
            <div className="space-y-2 p-3 bg-zinc-50 border border-zinc-200 rounded-xl">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="reviewer-override-score-input"
                  className="font-bold text-zinc-700 flex items-center gap-1.5"
                >
                  <span>Override Score</span>
                  <span className="text-[10px] font-normal text-zinc-500">
                    ({rubricMin} - {rubricMax})
                  </span>
                </label>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDecrement}
                    disabled={isSubmitting || overrideScoreNum <= rubricMin}
                    className="p-1 rounded bg-white hover:bg-zinc-100 disabled:opacity-40 text-zinc-700 border border-zinc-300 transition"
                    title="Decrease by 0.5"
                    aria-label="Decrease score"
                  >
                    <Minus className="w-3 h-3" />
                  </button>

                  <input
                    id="reviewer-override-score-input"
                    type="number"
                    step="0.1"
                    min={rubricMin}
                    max={rubricMax}
                    value={overrideScoreNum}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!isNaN(val)) {
                        setOverrideScoreNum(
                          Math.max(rubricMin, Math.min(rubricMax, +(val).toFixed(2)))
                        );
                      }
                    }}
                    disabled={isSubmitting}
                    className="w-16 bg-white border border-zinc-300 rounded px-2 py-1 text-center font-mono text-xs font-bold text-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
                  />

                  <button
                    type="button"
                    onClick={handleIncrement}
                    disabled={isSubmitting || overrideScoreNum >= rubricMax}
                    className="p-1 rounded bg-white hover:bg-zinc-100 disabled:opacity-40 text-zinc-700 border border-zinc-300 transition"
                    title="Increase by 0.5"
                    aria-label="Increase score"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Slider */}
              <Slider
                min={rubricMin}
                max={rubricMax}
                step={0.1}
                value={overrideScoreNum}
                onChange={(val) => setOverrideScoreNum(+val.toFixed(2))}
                formatValue={(v) => `${v.toFixed(1)} / ${rubricMax}`}
                disabled={isSubmitting}
              />
            </div>

            {/* 3. Reason Field */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="reviewer-override-reason-input"
                  className="font-bold text-zinc-700 flex items-center gap-1"
                >
                  <span>Pedagogical Reason</span>
                  <span className="text-zinc-500">*</span>
                </label>

                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-md border transition-colors ${
                    isReasonValid
                      ? 'bg-zinc-100 border-zinc-300 text-zinc-900 font-semibold'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-500'
                  }`}
                >
                  {reasonCharCount} / {MIN_REASON_CHARS} chars min
                </span>
              </div>

              <textarea
                id="reviewer-override-reason-input"
                rows={3}
                value={overrideReason}
                onChange={(e) => {
                  setOverrideReason(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Explain why the automated score was adjusted (required for pedagogical auditing)..."
                disabled={isSubmitting}
                className="w-full bg-white border border-zinc-300 rounded-lg p-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 transition leading-relaxed"
              />

              <div className="space-y-1">
                <span className="text-[10px] text-zinc-500 font-medium">
                  Quick-select rationale:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_REASONS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleSelectChip(chip)}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-zinc-100 hover:bg-zinc-200 text-zinc-700 hover:text-zinc-900 border border-zinc-300 transition-colors"
                    >
                      + {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4. Actions */}
            <div className="flex items-center justify-between pt-1">
              {hasExistingOverride && (
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="text-xs text-zinc-500 hover:text-zinc-800 transition"
                >
                  Cancel
                </button>
              )}

              <button
                id="btn-submit-override"
                type="submit"
                disabled={isSubmitting || !isReasonValid}
                className="ml-auto px-4 py-2 bg-zinc-900 text-white hover:bg-black disabled:opacity-40 text-xs font-semibold rounded-md shadow-sm transition flex items-center gap-1.5"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Review &amp; Submit Override</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 5. CONFIRMATION MODAL */}
      <Modal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        title="Confirm Score Override & Finalization"
        description="Verify pedagogical score adjustments before committing to the institutional audit trail."
        size="md"
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <button
              type="button"
              onClick={() => setIsConfirmOpen(false)}
              disabled={isSubmitting}
              className="px-3.5 py-1.5 rounded-lg border border-zinc-300 text-xs text-zinc-700 hover:bg-zinc-100 transition"
            >
              Back to Edit
            </button>
            <button
              id="btn-confirm-override"
              type="button"
              onClick={executeSubmit}
              disabled={isSubmitting}
              className="px-4 py-1.5 rounded-lg bg-zinc-900 text-white hover:bg-black disabled:opacity-40 text-xs font-bold transition flex items-center gap-2 shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Finalizing...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Confirm &amp; Finalize Override</span>
                </>
              )}
            </button>
          </div>
        }
      >
        <div id="confirm-override-modal" className="space-y-4 text-xs">
          <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-lg space-y-2.5">
            <div className="flex items-center justify-between text-zinc-600 border-b border-zinc-200 pb-2">
              <span className="font-semibold">Target Essay:</span>
              <span className="font-mono text-zinc-900 font-bold">
                #essay-{essayId.slice(0, 8)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded bg-white border border-zinc-200 shadow-sm">
                <span className="text-[10px] text-zinc-500 block mb-0.5">Original Model</span>
                <span className="font-mono text-sm font-bold text-zinc-900">
                  {scoreData.holisticScore.toFixed(2)}
                </span>
              </div>

              <div className="p-2 rounded bg-white border border-zinc-200 shadow-sm">
                <span className="text-[10px] text-zinc-500 block mb-0.5">Adjustment</span>
                <span className="font-mono text-sm font-bold text-zinc-900">
                  {deltaFormatted}
                </span>
              </div>

              <div className="p-2 rounded bg-zinc-900 text-white border border-zinc-900 shadow-sm">
                <span className="text-[10px] text-zinc-300 block mb-0.5">New Score</span>
                <span className="font-mono text-sm font-bold text-white">
                  {overrideScoreNum.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-600">
              Audit Rationale:
            </span>
            <p className="p-3 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-900 italic leading-relaxed">
              &ldquo;{overrideReason}&rdquo;
            </p>
          </div>

          <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200 text-zinc-800 flex items-start gap-2 text-[11px] leading-relaxed">
            <Clock className="w-4 h-4 shrink-0 mt-0.5 text-zinc-700" />
            <span>
              Submitting this override transitions the essay status to{' '}
              <strong className="text-zinc-950">FINALIZED</strong> and creates an immutable audit trail entry logged with your reviewer account.
            </span>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ReviewerOverridePanel;
