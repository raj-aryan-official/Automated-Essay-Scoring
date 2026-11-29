import React, { useMemo } from 'react';
import { FeedbackSpan } from '../../api';
import { DimensionKey } from './ControlRail';
import { Tooltip, Toggle } from '../../components/ui';
import {
  PenTool,
  Layers,
  Scale,
  Eye,
  EyeOff,
  Info,
} from 'lucide-react';

export interface AnnotatedEssayReaderProps {
  rawText: string;
  spans?: FeedbackSpan[];
  activeDimensions: Record<DimensionKey, boolean>;
  showHighlights: boolean;
  onToggleHighlights: (val: boolean) => void;
  selectedSpanId?: string | null;
  onSelectSpan?: (span: FeedbackSpan) => void;
  className?: string;
}

interface ParagraphBlock {
  index: number;
  text: string;
  start: number;
  end: number;
}

const AnnotatedEssayReaderComponent: React.FC<AnnotatedEssayReaderProps> = ({
  rawText,
  spans = [],
  activeDimensions,
  showHighlights,
  onToggleHighlights,
  selectedSpanId,
  onSelectSpan,
  className = '',
}) => {
  // 1. Parse paragraphs while computing exact character offsets relative to rawText
  const paragraphs = useMemo<ParagraphBlock[]>(() => {
    if (!rawText) return [];

    const blocks = rawText.split(/\n\s*\n/);
    if (blocks.length > 1) {
      let cursor = 0;
      return blocks.map((b, idx) => {
        const trimmed = b.trim();
        const start = rawText.indexOf(trimmed, cursor);
        const end = start !== -1 ? start + trimmed.length : cursor + trimmed.length;
        cursor = end;
        return { index: idx + 1, text: trimmed, start, end };
      });
    }

    const lines = rawText.split('\n').filter((l) => l.trim().length > 0);
    if (lines.length > 1) {
      let cursor = 0;
      return lines.map((l, idx) => {
        const trimmed = l.trim();
        const start = rawText.indexOf(trimmed, cursor);
        const end = start !== -1 ? start + trimmed.length : cursor + trimmed.length;
        cursor = end;
        return { index: idx + 1, text: trimmed, start, end };
      });
    }

    return [{ index: 1, text: rawText.trim(), start: 0, end: rawText.trim().length }];
  }, [rawText]);

  // 2. Filter active spans by dimension toggles and validity
  const validSpans = useMemo(() => {
    if (!spans || spans.length === 0 || !showHighlights) return [];

    return spans
      .map((s, idx) => ({
        ...s,
        id: s.id || `span-${idx}`,
        start: Math.max(0, s.start),
        end: Math.min(rawText.length, s.end),
      }))
      .filter((s) => {
        const dimKey = s.dimension.toLowerCase().trim() as DimensionKey;
        const isActive = activeDimensions[dimKey] !== false;
        return isActive && s.start < s.end && s.start >= 0 && s.end <= rawText.length;
      })
      .sort((a, b) => a.start - b.start);
  }, [spans, showHighlights, activeDimensions, rawText.length]);

  // Render individual highlighted paragraph text
  const renderParagraphContent = (para: ParagraphBlock) => {
    if (!showHighlights || validSpans.length === 0) {
      return <span>{para.text}</span>;
    }

    const paraSpans = validSpans.filter(
      (s) => s.start < para.end && s.end > para.start
    );

    if (paraSpans.length === 0) {
      return <span>{para.text}</span>;
    }

    const segments: React.ReactNode[] = [];
    let localCursor = 0;

    paraSpans.forEach((span) => {
      const spanLocalStart = Math.max(0, span.start - para.start);
      const spanLocalEnd = Math.min(para.text.length, span.end - para.start);

      if (spanLocalStart > localCursor) {
        segments.push(
          <span key={`text-${para.index}-${localCursor}`}>
            {para.text.slice(localCursor, spanLocalStart)}
          </span>
        );
      }

      const spanText = para.text.slice(spanLocalStart, spanLocalEnd);
      if (spanText.length > 0) {
        const dimKey = span.dimension.toLowerCase().trim() as DimensionKey;
        const isSelected = selectedSpanId === span.id;

        let styleClasses = '';
        let IconComp = Info;
        let dimTitle = 'Dimension Feedback';
        let chipBg = 'bg-zinc-100 text-zinc-800 border-zinc-200';

        if (dimKey === 'grammar') {
          IconComp = PenTool;
          dimTitle = 'Grammar & Mechanics';
          chipBg = 'bg-rose-50 text-rose-900 border-rose-200';
          styleClasses =
            'underline decoration-wavy decoration-rose-500 decoration-[1.5px] underline-offset-4 text-zinc-950 bg-rose-50/70 hover:bg-rose-100/80';
        } else if (dimKey === 'coherence') {
          IconComp = Layers;
          dimTitle = 'Coherence & Organization';
          chipBg = 'bg-amber-50 text-amber-900 border-amber-200';
          styleClasses =
            'bg-amber-100/70 text-zinc-950 border-b-2 border-amber-500 rounded-sm px-0.5 hover:bg-amber-200/80';
        } else if (dimKey === 'argumentation') {
          IconComp = Scale;
          dimTitle = 'Argumentation & Evidence';
          chipBg = 'bg-emerald-50 text-emerald-900 border-emerald-200';
          styleClasses =
            'border-l-2 border-l-emerald-600 bg-emerald-50/80 text-zinc-950 pl-1 pr-0.5 rounded-r inline-block hover:bg-emerald-100/80';
        }

        const tooltipContent = (
          <div className="max-w-xs p-1 space-y-1.5 text-left">
            <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-1">
              <div className="flex items-center gap-1.5 font-bold text-xs text-zinc-900">
                <IconComp className="w-3.5 h-3.5 text-zinc-700" />
                <span>{dimTitle}</span>
              </div>
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border ${chipBg}`}>
                {span.severity || 'Observation'}
              </span>
            </div>

            <p className="text-[11px] text-zinc-700 leading-relaxed font-sans">
              {span.feedback || span.label || `Targeted feedback for ${dimTitle}.`}
            </p>

            <div className="text-[10px] text-zinc-900 font-semibold pt-0.5 flex items-center justify-end">
              Click to inspect in drawer &rarr;
            </div>
          </div>
        );

        segments.push(
          <Tooltip
            key={`span-${span.id}-${para.index}`}
            content={tooltipContent}
            position="top"
            className="z-50 p-2.5 bg-white border border-zinc-200 shadow-xl rounded-xl text-zinc-900"
          >
            <span
              id={`text-span-${span.id}`}
              data-dimension={dimKey}
              onClick={(e) => {
                e.stopPropagation();
                if (onSelectSpan) onSelectSpan(span);
              }}
              className={`cursor-pointer transition-all duration-150 ${styleClasses} ${
                isSelected
                  ? 'ring-2 ring-zinc-900 ring-offset-2 ring-offset-white shadow-sm font-medium'
                  : ''
              }`}
            >
              {spanText}
            </span>
          </Tooltip>
        );
      }

      localCursor = spanLocalEnd;
    });

    if (localCursor < para.text.length) {
      segments.push(
        <span key={`text-${para.index}-end`}>{para.text.slice(localCursor)}</span>
      );
    }

    return <>{segments}</>;
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* ===================================================================
          TOOLBAR: Master Toggle + Visual Highlighting Legend
          =================================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-zinc-50 border border-zinc-200 rounded-xl text-xs">
        {/* Left: Master Highlights Toggle */}
        <div className="flex items-center gap-3">
          <Toggle
            checked={showHighlights}
            onChange={onToggleHighlights}
            label={
              <span className="flex items-center gap-1.5 font-bold text-xs text-zinc-800">
                {showHighlights ? (
                  <Eye className="w-3.5 h-3.5 text-zinc-700" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-zinc-400" />
                )}
                <span>Show Highlights</span>
              </span>
            }
            size="sm"
          />

          <span className="text-zinc-300 hidden sm:inline">|</span>

          {/* Highlights count */}
          <span className="text-[11px] font-mono text-zinc-600">
            {validSpans.length > 0 ? (
              <span className="text-zinc-900 font-semibold">
                {validSpans.length} {validSpans.length === 1 ? 'annotation' : 'annotations'}
              </span>
            ) : (
              <span className="text-zinc-500">
                {spans.length === 0 ? 'No API annotations' : 'Highlights disabled'}
              </span>
            )}
          </span>
        </div>

        {/* Right: Legend Pills */}
        <div className="flex items-center gap-2 flex-wrap text-[11px]">
          <span
            className="flex items-center gap-1 px-2 py-0.5 rounded border border-rose-200 bg-rose-50 text-rose-900"
            title="Grammar: wavy underline"
          >
            <span className="font-serif font-bold text-rose-600 text-xs leading-none">~</span>
            <span>Grammar (Wavy)</span>
          </span>

          <span
            className="flex items-center gap-1 px-2 py-0.5 rounded border border-amber-200 bg-amber-50 text-amber-900"
            title="Coherence: soft background highlight"
          >
            <span className="w-2 h-2 rounded-sm bg-amber-400" />
            <span>Coherence (Soft BG)</span>
          </span>

          <span
            className="flex items-center gap-1 px-2 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-900"
            title="Argumentation: colored side marker"
          >
            <span className="w-1 h-2.5 bg-emerald-600 rounded-sm" />
            <span>Argumentation (Marker)</span>
          </span>
        </div>
      </div>

      {/* ===================================================================
          ESSAY PROSE DISPLAY: Crisp dark text on clean white surface
          =================================================================== */}
      <div className="flex justify-center overflow-y-auto max-h-[700px] px-1 sm:px-2">
        <div id="essay-content-display" className="w-full max-w-[75ch] py-2 space-y-4">
          {paragraphs.map((para) => (
            <div
              key={para.index}
              className="flex items-start group relative transition-colors rounded-lg hover:bg-zinc-50 p-2 -mx-2"
            >
              {/* Paragraph number in margin */}
              <span
                className="w-10 pr-4 pt-0.5 text-right font-mono text-xs text-zinc-400 select-none shrink-0 group-hover:text-zinc-700 transition-colors"
                title={`Paragraph ${para.index}`}
                aria-label={`Paragraph ${para.index}`}
              >
                ¶ {para.index}
              </span>

              {/* Paragraph body with crisp black readable text */}
              <p className="flex-1 text-[15px] leading-relaxed text-zinc-900 font-normal whitespace-pre-wrap font-sans selection:bg-zinc-900 selection:text-white">
                {renderParagraphContent(para)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AnnotatedEssayReader = React.memo(AnnotatedEssayReaderComponent);
export default AnnotatedEssayReader;
