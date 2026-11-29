import React, { useState, useMemo } from 'react';
import { DimensionScoreDetail } from '../../api';
import { DimensionKey } from '../scoring/ControlRail';
import { DimensionRadarChart } from './DimensionRadarChart';
import { DimensionCard } from './DimensionCard';
import { X, MessageSquareText, ChevronsUpDown } from 'lucide-react';

export interface InspectionDrawerProps {
  dimensions: DimensionScoreDetail[];
  activeDimensions: Record<DimensionKey, boolean>;
  isOpen: boolean;
  onClose: () => void;
  onSelectDimension?: (dim: DimensionKey) => void;
  rubricMin?: number;
  rubricMax?: number;
  isDesktop?: boolean;
}

const CORE_DIMENSIONS: { key: DimensionKey; label: string }[] = [
  { key: 'grammar', label: 'Grammar' },
  { key: 'coherence', label: 'Coherence' },
  { key: 'argumentation', label: 'Argumentation' },
];

export const InspectionDrawer: React.FC<InspectionDrawerProps> = ({
  dimensions,
  activeDimensions,
  isOpen,
  onClose,
  onSelectDimension,
  rubricMin = 2.0,
  rubricMax = 12.0,
}) => {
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

    dimensions.forEach((d) => {
      const key = d.dimension.toLowerCase().trim() as DimensionKey;
      if (key in map) {
        map[key] = d;
      }
    });

    return map;
  }, [dimensions, rubricMin, rubricMax]);

  const lowestScoreDimKey = useMemo<DimensionKey>(() => {
    let minKey: DimensionKey = 'grammar';
    let minVal = Infinity;

    CORE_DIMENSIONS.forEach(({ key }) => {
      const item = dimensionMap[key];
      const val = item.score ?? item.subScore ?? 0;
      if (val < minVal) {
        minVal = val;
        minKey = key;
      }
    });

    return minKey;
  }, [dimensionMap]);

  const [expandedCards, setExpandedCards] = useState<Record<DimensionKey, boolean>>(() => ({
    grammar: lowestScoreDimKey === 'grammar',
    coherence: lowestScoreDimKey === 'coherence',
    argumentation: lowestScoreDimKey === 'argumentation',
  }));

  const toggleCard = (key: DimensionKey) => {
    setExpandedCards((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const toggleAll = () => {
    const allExpanded = Object.values(expandedCards).every(Boolean);
    setExpandedCards({
      grammar: !allExpanded,
      coherence: !allExpanded,
      argumentation: !allExpanded,
    });
  };

  const activeCount = useMemo(() => {
    return Object.values(activeDimensions).filter(Boolean).length;
  }, [activeDimensions]);

  if (!isOpen) return null;

  return (
    <div
      id="inspection-drawer-panel"
      className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm space-y-4 h-full flex flex-col"
    >
      {/* DRAWER HEADER */}
      <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wider whitespace-nowrap">
              Dimension Inspector
            </h2>
            <span className="text-[10px] font-mono font-medium px-2 py-0.5 bg-zinc-100 border border-zinc-200 rounded-md text-zinc-800 whitespace-nowrap">
              {activeCount} of 3 Active
            </span>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            Pedagogical diagnostics across Grammar, Coherence, and Argumentation.
          </p>
        </div>

        <button
          type="button"
          id="btn-close-inspection-drawer"
          onClick={onClose}
          className="text-zinc-500 hover:text-zinc-900 p-1.5 rounded-lg hover:bg-zinc-100 text-xs transition flex items-center gap-1 focus:outline-none"
          aria-label="Close drawer"
        >
          <X className="w-4 h-4" />
          <span className="hidden sm:inline">Close</span>
        </button>
      </div>

      {/* 1. Radar Chart */}
      <div className="shrink-0">
        <DimensionRadarChart
          dimensions={dimensions}
          activeDimensions={activeDimensions}
          rubricMin={rubricMin}
          rubricMax={rubricMax}
        />
      </div>

      {/* 2. Controls & List Header */}
      <div className="flex items-center justify-between text-xs text-zinc-500 pt-1">
        <div className="flex items-center gap-1.5">
          <MessageSquareText className="w-3.5 h-3.5 text-zinc-700" />
          <span className="font-bold uppercase tracking-wider text-[11px] text-zinc-700">
            Dimensional Feedback Panels
          </span>
        </div>

        <button
          type="button"
          onClick={toggleAll}
          className="text-[11px] text-zinc-900 hover:text-black transition flex items-center gap-1 font-semibold"
        >
          <ChevronsUpDown className="w-3 h-3" />
          <span>
            {Object.values(expandedCards).every(Boolean) ? 'Collapse All' : 'Expand All'}
          </span>
        </button>
      </div>

      {/* 3. Cards List */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        {activeCount === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-600 bg-zinc-50 rounded-xl border border-zinc-200 space-y-2">
            <p className="font-semibold text-zinc-800">All Dimensions Filtered Out</p>
            <p className="text-zinc-500">
              Enable Grammar, Coherence, or Argumentation in the Control Rail to inspect detailed diagnostic feedback.
            </p>
          </div>
        ) : (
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
                  onSelectDimension={onSelectDimension}
                  rubricMin={rubricMin}
                  rubricMax={rubricMax}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default InspectionDrawer;
