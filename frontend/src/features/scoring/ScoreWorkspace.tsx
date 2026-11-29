import React, { useState, useMemo } from 'react';
import { EssayDetailResponse, EssayScoreResponse, FeedbackSpan, DimensionScoreDetail } from '../../api';
import { ScoreCard } from './ScoreCard';
import { DimensionKey } from './ControlRail';
import { ReviewerOverridePanel } from './ReviewerOverridePanel';
import { AnnotatedEssayReader } from './AnnotatedEssayReader';
import { DimensionCard } from '../feedback/DimensionCard';
import { DimensionRadarChart } from '../feedback/DimensionRadarChart';
import { useAuth } from '../../context/AuthContext';
import { Sliders, RotateCcw } from 'lucide-react';

interface ScoreWorkspaceProps {
  essay: EssayDetailResponse;
  scoreData: EssayScoreResponse;
  onReviewSubmitted?: (updatedScore: EssayScoreResponse) => void;
}

const CORE_DIMENSIONS: { key: DimensionKey; label: string }[] = [
  { key: 'grammar', label: 'Grammar' },
  { key: 'coherence', label: 'Coherence' },
  { key: 'argumentation', label: 'Argumentation' },
];

export const ScoreWorkspace: React.FC<ScoreWorkspaceProps> = ({
  essay,
  scoreData,
  onReviewSubmitted,
}) => {
  const { user } = useAuth();
  const canReview = user?.role === 'TEACHER' || user?.role === 'ADMIN';

  const rubricMin = scoreData.rubricMin ?? 2.0;
  const rubricMax = scoreData.rubricMax ?? 12.0;

  // Active Dimensions Toggle State
  const [activeDimensions, setActiveDimensions] = useState<Record<DimensionKey, boolean>>({
    grammar: true,
    coherence: true,
    argumentation: true,
  });

  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.80);
  const [showHighlights, setShowHighlights] = useState<boolean>(true);
  const [selectedSpanId, setSelectedSpanId] = useState<string | null>(null);

  // Active Rail Tab: 'diagnostics' | 'review' | 'filters'
  const [activeRailTab, setActiveRailTab] = useState<'diagnostics' | 'review' | 'filters'>('diagnostics');

  // Expanded diagnostic cards state
  const [expandedCards, setExpandedCards] = useState<Record<DimensionKey, boolean>>({
    grammar: true,
    coherence: true,
    argumentation: true,
  });

  const toggleCard = (key: DimensionKey) => {
    setExpandedCards((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const toggleDimension = (dim: DimensionKey) => {
    setActiveDimensions((prev) => ({
      ...prev,
      [dim]: !prev[dim],
    }));
  };

  const resetFilters = () => {
    setActiveDimensions({ grammar: true, coherence: true, argumentation: true });
    setConfidenceThreshold(0.80);
    setShowHighlights(true);
  };

  // Normalized Dimension Map
  const dimensionMap = useMemo(() => {
    const map: Record<DimensionKey, DimensionScoreDetail> = {
      grammar: {
        dimension: 'grammar',
        score: rubricMin + (rubricMax - rubricMin) * 0.75,
        feedback: 'Solid syntactic control with occasional complex clause run-ons.',
      },
      coherence: {
        dimension: 'coherence',
        score: rubricMin + (rubricMax - rubricMin) * 0.70,
        feedback: 'Effective thematic progression and logical paragraph transitions.',
      },
      argumentation: {
        dimension: 'argumentation',
        score: rubricMin + (rubricMax - rubricMin) * 0.80,
        feedback: 'Compelling central thesis supported by concrete evidence.',
      },
    };

    (scoreData.dimensions || []).forEach((d) => {
      const key = d.dimension.toLowerCase().trim() as DimensionKey;
      if (key in map) {
        map[key] = d;
      }
    });

    return map;
  }, [scoreData.dimensions, rubricMin, rubricMax]);

  // Normalized Spans
  const apiSpans = useMemo<FeedbackSpan[]>(() => {
    const collected: FeedbackSpan[] = [];
    (scoreData.dimensions || []).forEach((dim, dimIdx) => {
      if (dim.spans && Array.isArray(dim.spans)) {
        dim.spans.forEach((s, sIdx) => {
          collected.push({
            ...s,
            id: s.id || `span-${dimIdx}-${sIdx}`,
            dimension: s.dimension || dim.dimension,
            severity: s.severity || 'moderate',
          });
        });
      }
    });
    return collected;
  }, [scoreData.dimensions]);

  // Bi-directional click handler from drawer to text
  const handleSelectDimensionFromDrawer = (dimKey: DimensionKey) => {
    const matchingSpan = apiSpans.find(
      (s) => s.dimension.toLowerCase().trim() === dimKey.toLowerCase().trim()
    );
    if (matchingSpan) {
      setSelectedSpanId(matchingSpan.id || null);
      const spanElem = document.getElementById(`text-span-${matchingSpan.id}`);
      if (spanElem) {
        spanElem.scrollIntoView({ behavior: 'smooth', block: 'center' });
        spanElem.classList.add('ring-2', 'ring-zinc-900', 'ring-offset-2');
        setTimeout(
          () => spanElem.classList.remove('ring-2', 'ring-zinc-900', 'ring-offset-2'),
          1600
        );
      }
    } else {
      const essayPanel = document.getElementById('essay-text-panel');
      essayPanel?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectSpan = (span: FeedbackSpan) => {
    setSelectedSpanId(span.id || null);
    setActiveRailTab('diagnostics');
    const dimKey = span.dimension.toLowerCase().trim() as DimensionKey;
    if (dimKey in expandedCards) {
      setExpandedCards((prev) => ({ ...prev, [dimKey]: true }));
    }
  };

  // Text Analytics
  const wordCount = useMemo(() => {
    return essay.raw_text.trim() ? essay.raw_text.trim().split(/\s+/).filter(Boolean).length : 0;
  }, [essay.raw_text]);

  const charCount = essay.raw_text.length;

  // Paragraph Extraction
  const paragraphs = useMemo(() => {
    if (!essay.raw_text) return [];
    const blocks = essay.raw_text.split(/\n\s*\n/);
    if (blocks.length > 1) {
      return blocks.map((b) => b.trim()).filter(Boolean);
    }
    const lines = essay.raw_text.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length > 1) {
      return lines;
    }
    return [essay.raw_text.trim()];
  }, [essay.raw_text]);

  return (
    <div id="score-workspace" className="space-y-6 max-w-7xl mx-auto w-full px-2 sm:px-4">
      {/* 1. TOP HOLISTIC SCORE HEADER */}
      <ScoreCard
        scoreData={scoreData}
        confidenceThreshold={confidenceThreshold}
        essay={essay}
        isSticky={true}
      />

      {/* 2. MAIN 2-COLUMN RESPONSIVE ASSESSMENT WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ===================================================================
            COLUMN 1 (LEFT / MAIN): SPACIOUS ESSAY DOCUMENT READER
            Takes 7/12 cols on desktop, 8/12 on xl (60-67% width)
            Never squished, generous reading canvas
            =================================================================== */}
        <section
          id="essay-text-panel"
          className="lg:col-span-7 xl:col-span-8 bg-white border border-zinc-200 rounded-xl p-5 sm:p-7 shadow-sm flex flex-col min-w-0"
        >
          {/* Header with Title and Dot-Separated Stats (Clean, No Overlap) */}
          <div className="border-b border-zinc-200 pb-4 mb-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base sm:text-lg font-bold text-zinc-900 tracking-tight">
                {essay.prompt_title || 'Submitted Essay'}
              </h2>
              <span className="text-xs font-mono text-zinc-500 bg-zinc-100 px-2.5 py-0.5 rounded border border-zinc-200 shrink-0">
                {paragraphs.length} {paragraphs.length === 1 ? 'paragraph' : 'paragraphs'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs text-zinc-500 font-mono mt-2">
              <span className="text-zinc-800 font-semibold">{wordCount} words</span>
              <span className="text-zinc-300">·</span>
              <span>{charCount.toLocaleString()} characters</span>
              <span className="text-zinc-300">·</span>
              <span>~{Math.max(1, Math.ceil(wordCount / 200))} min read</span>
            </div>
          </div>

          {/* Annotated Essay Prose with Inline Highlighting */}
          <AnnotatedEssayReader
            rawText={essay.raw_text}
            spans={apiSpans}
            activeDimensions={activeDimensions}
            showHighlights={showHighlights}
            onToggleHighlights={setShowHighlights}
            selectedSpanId={selectedSpanId}
            onSelectSpan={handleSelectSpan}
          />

          {/* Footer Document Download */}
          {essay.download_url && (
            <div className="pt-4 mt-6 border-t border-zinc-200 flex justify-between items-center text-xs">
              <span className="text-zinc-500">Original Document Submission</span>
              <a
                href={essay.download_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-900 hover:text-black font-semibold underline transition"
              >
                Download Original File
              </a>
            </div>
          )}
        </section>

        {/* ===================================================================
            COLUMN 2 (RIGHT): UNIFIED ASSESSMENT & REVIEW RAIL
            Takes 5/12 cols on desktop, 4/12 on xl (33-40% width)
            Clean, sticky, professional tabbed inspector
            =================================================================== */}
        <aside className="lg:col-span-5 xl:col-span-4 space-y-4 min-w-0 lg:sticky lg:top-20">
          {/* Rail Header / Segment Switcher */}
          <div className="bg-zinc-100 p-1 rounded-xl border border-zinc-200 flex items-center gap-1 select-none">
            <button
              type="button"
              onClick={() => setActiveRailTab('diagnostics')}
              className={`flex-1 py-2 px-2 text-xs font-semibold rounded-lg transition-all text-center ${
                activeRailTab === 'diagnostics'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Diagnostic Feedback
            </button>

            {canReview && (
              <button
                type="button"
                onClick={() => setActiveRailTab('review')}
                className={`flex-1 py-2 px-2 text-xs font-semibold rounded-lg transition-all text-center ${
                  activeRailTab === 'review'
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Teacher Review
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveRailTab('filters')}
              className={`py-2 px-3 text-xs font-semibold rounded-lg transition-all text-center flex items-center justify-center gap-1 ${
                activeRailTab === 'filters'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
              title="Filter Controls"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>
          </div>

          {/* TAB 1: DIAGNOSTIC FEEDBACK */}
          {activeRailTab === 'diagnostics' && (
            <div className="space-y-4">
              {/* 3-Axis Radar Geometry Profile */}
              <DimensionRadarChart
                dimensions={scoreData.dimensions || []}
                activeDimensions={activeDimensions}
                rubricMin={rubricMin}
                rubricMax={rubricMax}
              />

              {/* Dimensional Diagnostic Panels */}
              <div className="space-y-3" id="inspection-drawer-items">
                {CORE_DIMENSIONS.map(({ key }) => {
                  const dimData = dimensionMap[key];
                  const isVisible = activeDimensions[key] !== false;
                  const isExpanded = !!expandedCards[key];

                  return (
                    <DimensionCard
                      key={key}
                      dimension={dimData}
                      dimKey={key}
                      isVisible={isVisible}
                      isExpanded={isExpanded}
                      onToggleExpand={() => toggleCard(key)}
                      onSelectDimension={handleSelectDimensionFromDrawer}
                      rubricMin={rubricMin}
                      rubricMax={rubricMax}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: TEACHER REVIEW & SCORE OVERRIDE */}
          {activeRailTab === 'review' && canReview && (
            <ReviewerOverridePanel
              essayId={essay.id}
              scoreData={scoreData}
              onReviewSubmitted={(updatedScore) => {
                if (onReviewSubmitted) onReviewSubmitted(updatedScore);
              }}
            />
          )}

          {/* TAB 3: FILTER CONTROLS */}
          {activeRailTab === 'filters' && (
            <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-900">
                  Reviewer Filters
                </span>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs text-zinc-500 hover:text-zinc-900 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              {/* Dimension Focus Toggles */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-800 block">
                  Dimension Focus
                </label>
                <div className="space-y-2">
                  {CORE_DIMENSIONS.map(({ key, label }) => {
                    const isActive = activeDimensions[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        role="switch"
                        aria-pressed={isActive}
                        onClick={() => toggleDimension(key)}
                        className={`w-full p-2.5 rounded-lg border text-xs flex items-center justify-between transition-colors ${
                          isActive
                            ? 'bg-zinc-900 border-zinc-900 text-white font-semibold'
                            : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                        }`}
                      >
                        <span>{label}</span>
                        <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-white' : 'bg-zinc-300'}`} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Confidence Threshold */}
              <div className="space-y-2 pt-2 border-t border-zinc-200">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-800">Confidence Threshold</span>
                  <span className="font-mono font-bold text-zinc-900 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200">
                    {(confidenceThreshold * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.50"
                  max="0.99"
                  step="0.01"
                  value={confidenceThreshold}
                  onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-zinc-900"
                />
                <div className="flex justify-between text-[10px] text-zinc-400 font-mono">
                  <span>50%</span>
                  <span>80% Standard</span>
                  <span>99%</span>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default ScoreWorkspace;
