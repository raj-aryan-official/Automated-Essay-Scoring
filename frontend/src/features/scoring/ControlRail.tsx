import React from 'react';
import { Sliders, RotateCcw, Eye, EyeOff } from 'lucide-react';
import { ContextHelp } from '../../components/ui';

export type DimensionKey = 'grammar' | 'coherence' | 'argumentation';

export interface ControlRailProps {
  activeDimensions: Record<DimensionKey, boolean>;
  onToggleDimension: (dim: DimensionKey) => void;
  confidenceThreshold: number;
  onChangeThreshold: (val: number) => void;
  isDrawerOpen: boolean;
  onToggleDrawer: () => void;
  onResetFilters: () => void;
  variant?: 'vertical' | 'toolbar' | 'bottomSheet';
  children?: React.ReactNode;
}

const DIMENSIONS: { key: DimensionKey; label: string; description: string }[] = [
  { key: 'grammar', label: 'Grammar', description: 'Syntax & Mechanics' },
  { key: 'coherence', label: 'Coherence', description: 'Flow & Transitions' },
  { key: 'argumentation', label: 'Argumentation', description: 'Claims & Evidence' },
];

export const ControlRail: React.FC<ControlRailProps> = ({
  activeDimensions,
  onToggleDimension,
  confidenceThreshold,
  onChangeThreshold,
  isDrawerOpen,
  onToggleDrawer,
  onResetFilters,
  variant = 'vertical',
  children,
}) => {
  // 1. TABLET TOOLBAR VARIANT: Horizontal toolbar collapsed across the top
  if (variant === 'toolbar') {
    return (
      <div
        id="control-rail"
        className="bg-white border border-zinc-200 rounded-xl p-3.5 shadow-sm mb-6 flex flex-wrap items-center justify-between gap-4"
      >
        {/* Left: Focus Dimension Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-600 mr-1 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-zinc-700" />
            Focus:
          </span>
          {DIMENSIONS.map(({ key, label }) => {
            const isActive = activeDimensions[key];
            return (
              <button
                key={key}
                id={`toggle-dimension-${key}`}
                type="button"
                role="switch"
                aria-pressed={isActive}
                onClick={() => onToggleDimension(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-zinc-900 border-zinc-900 text-white shadow-sm'
                    : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-white' : 'bg-zinc-400'}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Center: Inline Confidence Slider */}
        <div className="flex items-center gap-3 min-h-[44px]">
          <label
            htmlFor="confidence-threshold-slider"
            className="text-xs font-semibold text-zinc-700 whitespace-nowrap"
          >
            Min Conf:
          </label>
          <input
            id="confidence-threshold-slider"
            type="range"
            min="0.50"
            max="0.99"
            step="0.01"
            value={confidenceThreshold}
            aria-valuenow={Math.round(confidenceThreshold * 100)}
            aria-valuemin={50}
            aria-valuemax={99}
            aria-valuetext={`${Math.round(confidenceThreshold * 100)} percent threshold`}
            onChange={(e) => onChangeThreshold(parseFloat(e.target.value))}
            className="w-28 h-2 py-2 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-zinc-900"
          />
          <span
            id="confidence-threshold-display"
            className="font-mono text-xs px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-zinc-900 font-semibold"
          >
            {(confidenceThreshold * 100).toFixed(0)}%
          </span>
        </div>

        {/* Right: Drawer Toggle & Reset */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            id="btn-toggle-inspection-drawer"
            onClick={onToggleDrawer}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium border transition flex items-center gap-1.5 ${
              isDrawerOpen
                ? 'bg-zinc-100 border-zinc-300 text-zinc-800'
                : 'bg-zinc-900 border-zinc-900 text-white hover:bg-black'
            }`}
          >
            {isDrawerOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{isDrawerOpen ? 'Close Drawer' : 'View Drawer'}</span>
          </button>

          <button
            type="button"
            id="btn-reset-filters"
            onClick={onResetFilters}
            title="Reset Filters to Default"
            aria-label="Reset filters to default"
            className="w-10 h-10 flex items-center justify-center text-zinc-400 hover:text-zinc-800 rounded-lg hover:bg-zinc-100 transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // 2. MOBILE BOTTOM SHEET VARIANT
  if (variant === 'bottomSheet') {
    return (
      <div id="control-rail" className="space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-zinc-700" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900">
              Reviewer Controls
            </h2>
          </div>
          <button
            type="button"
            id="btn-reset-filters"
            onClick={onResetFilters}
            className="text-xs text-zinc-500 hover:text-zinc-900 transition flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>

        {/* Dimension Toggles */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-zinc-700">
            Dimension Focus
          </label>
          <div className="grid grid-cols-1 gap-2">
            {DIMENSIONS.map(({ key, label, description }) => {
              const isActive = activeDimensions[key];
              return (
                <button
                  key={key}
                  id={`toggle-dimension-${key}`}
                  type="button"
                  role="switch"
                  aria-pressed={isActive}
                  onClick={() => onToggleDimension(key)}
                  className={`p-3 rounded-xl text-left border text-xs transition flex items-center justify-between ${
                    isActive
                      ? 'bg-zinc-900 border-zinc-900 text-white shadow-sm'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  <div className="flex flex-col">
                    <span className={`font-bold text-sm ${isActive ? 'text-white' : 'text-zinc-900'}`}>{label}</span>
                    <span className={`text-xs ${isActive ? 'text-zinc-300' : 'text-zinc-500'}`}>{description}</span>
                  </div>
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-white' : 'bg-zinc-300'}`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Confidence Threshold */}
        <div className="space-y-2 pt-2 border-t border-zinc-200">
          <div className="flex justify-between items-center text-xs">
            <label htmlFor="confidence-threshold-slider" className="font-semibold text-zinc-700">
              Confidence Threshold
            </label>
            <span
              id="confidence-threshold-display"
              className="font-mono px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-zinc-900 font-bold"
            >
              {(confidenceThreshold * 100).toFixed(0)}%
            </span>
          </div>
          <input
            id="confidence-threshold-slider"
            type="range"
            min="0.50"
            max="0.99"
            step="0.01"
            value={confidenceThreshold}
            aria-valuenow={Math.round(confidenceThreshold * 100)}
            aria-valuemin={50}
            aria-valuemax={99}
            aria-valuetext={`${Math.round(confidenceThreshold * 100)} percent standard threshold`}
            onChange={(e) => onChangeThreshold(parseFloat(e.target.value))}
            className="w-full h-2 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-zinc-900"
          />
        </div>

        {/* Drawer Toggle */}
        <div className="pt-2 border-t border-zinc-200">
          <button
            type="button"
            id="btn-toggle-inspection-drawer"
            onClick={onToggleDrawer}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold border transition flex items-center justify-between ${
              isDrawerOpen
                ? 'bg-zinc-100 border-zinc-300 text-zinc-800'
                : 'bg-zinc-900 border-zinc-900 text-white'
            }`}
          >
            <span>{isDrawerOpen ? 'Close Inspection Drawer' : 'Open Inspection Drawer'}</span>
            <span className="font-mono text-xs">{isDrawerOpen ? '▲ Hide' : '▼ View Details'}</span>
          </button>
        </div>

        {children && <div className="pt-2">{children}</div>}
      </div>
    );
  }

  // 3. VERTICAL DESKTOP VARIANT: Persistent left control rail
  return (
    <div
      id="control-rail"
      className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm space-y-5"
    >
      <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-zinc-700" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-700">
            Control Rail
          </h2>
        </div>
        <button
          type="button"
          id="btn-reset-filters"
          onClick={onResetFilters}
          className="text-[11px] text-zinc-400 hover:text-zinc-800 transition flex items-center gap-1"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Defaults</span>
        </button>
      </div>

      {/* 1. Dimension Toggles */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-semibold text-zinc-700">
            Dimension Focus Toggles
          </label>
          <ContextHelp topic="rubricBand" position="left" />
        </div>
        <div className="grid grid-cols-1 gap-2">
          {DIMENSIONS.map(({ key, label, description }) => {
            const isActive = activeDimensions[key];
            return (
              <button
                key={key}
                id={`toggle-dimension-${key}`}
                type="button"
                role="switch"
                aria-pressed={isActive}
                onClick={() => onToggleDimension(key)}
                className={`py-2 px-3 rounded-lg text-left border text-xs transition flex flex-col justify-between ${
                  isActive
                    ? 'bg-zinc-900 border-zinc-900 text-white shadow-sm'
                    : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:text-zinc-950 hover:border-zinc-300'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className={`font-semibold text-xs ${isActive ? 'text-white' : 'text-zinc-900'}`}>{label}</span>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isActive ? 'bg-white' : 'bg-zinc-300'
                    }`}
                  />
                </div>
                <span className={`text-[10px] mt-0.5 truncate ${isActive ? 'text-zinc-300' : 'text-zinc-500'}`}>
                  {description}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Confidence Threshold Slider */}
      <div className="space-y-2 pt-1 border-t border-zinc-200">
        <div className="flex justify-between items-center text-xs">
          <div className="flex items-center gap-1.5">
            <label htmlFor="confidence-threshold-slider" className="font-semibold text-zinc-700">
              Confidence Threshold
            </label>
            <ContextHelp topic="confidence" position="right" />
          </div>
          <span
            id="confidence-threshold-display"
            className="font-mono px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-zinc-900 font-semibold"
          >
            {(confidenceThreshold * 100).toFixed(0)}%
          </span>
        </div>
        <input
          id="confidence-threshold-slider"
          type="range"
          min="0.50"
          max="0.99"
          step="0.01"
          value={confidenceThreshold}
          aria-valuenow={Math.round(confidenceThreshold * 100)}
          aria-valuemin={50}
          aria-valuemax={99}
          aria-valuetext={`${Math.round(confidenceThreshold * 100)} percent standard threshold`}
          onChange={(e) => onChangeThreshold(parseFloat(e.target.value))}
          className="w-full h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-zinc-900"
        />
        <div className="flex justify-between text-[10px] text-zinc-500 font-mono">
          <span>50% (Permissive)</span>
          <span>80% (Standard)</span>
          <span>99% (Strict)</span>
        </div>
      </div>

      {/* 3. Inspection Drawer Toggle Button */}
      <div className="pt-2 border-t border-zinc-200">
        <button
          type="button"
          id="btn-toggle-inspection-drawer"
          onClick={onToggleDrawer}
          className={`w-full py-2 px-3 rounded-lg text-xs font-medium border transition flex items-center justify-between ${
            isDrawerOpen
              ? 'bg-zinc-100 border-zinc-300 text-zinc-900'
              : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100'
          }`}
        >
          <span>{isDrawerOpen ? 'Close Inspection Drawer' : 'Open Inspection Drawer'}</span>
          <span className="text-[11px] font-mono text-zinc-500">
            {isDrawerOpen ? '▲ Hide' : '▼ View Details'}
          </span>
        </button>
      </div>
    </div>
  );
};

export default ControlRail;
