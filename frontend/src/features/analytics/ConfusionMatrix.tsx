import React, { useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent, Badge } from '../../components/ui';
import { Grid } from 'lucide-react';

export interface SamplePrediction {
  essay_id?: number | string;
  true_score: number;
  rounded_score: number;
  raw_pred?: number;
}

export interface ConfusionMatrixProps {
  promptId: number;
  genre: string;
  rubricMin: number;
  rubricMax: number;
  qwk: number;
  samplePredictions?: SamplePrediction[];
}

export const ConfusionMatrix: React.FC<ConfusionMatrixProps> = ({
  promptId,
  qwk,
  samplePredictions = [],
}) => {
  // Extract all unique integer scores present in ground truth and predictions
  const { scoreLevels, matrix, exactCount, adjacentCount, totalCount } = useMemo(() => {
    if (!samplePredictions || samplePredictions.length === 0) {
      return {
        scoreLevels: [] as number[],
        matrix: {} as Record<number, Record<number, number>>,
        exactCount: 0,
        adjacentCount: 0,
        totalCount: 0,
      };
    }

    const setScores = new Set<number>();
    samplePredictions.forEach((p) => {
      setScores.add(Math.round(p.true_score));
      setScores.add(Math.round(p.rounded_score));
    });

    // Sort score levels in ascending order
    const levels = Array.from(setScores).sort((a, b) => a - b);

    // Build 2D frequency matrix [actual][predicted]
    const grid: Record<number, Record<number, number>> = {};
    levels.forEach((r) => {
      grid[r] = {};
      levels.forEach((c) => {
        grid[r][c] = 0;
      });
    });

    let maxC = 0;
    let exact = 0;
    let adjacent = 0;

    samplePredictions.forEach((p) => {
      const act = Math.round(p.true_score);
      const pred = Math.round(p.rounded_score);
      if (grid[act] && grid[act][pred] !== undefined) {
        grid[act][pred] += 1;
        if (grid[act][pred] > maxC) {
          maxC = grid[act][pred];
        }
      }
      if (act === pred) {
        exact += 1;
      }
      if (Math.abs(act - pred) <= 1) {
        adjacent += 1;
      }
    });

    return {
      scoreLevels: levels,
      matrix: grid,
      maxCount: maxC,
      exactCount: exact,
      adjacentCount: adjacent,
      totalCount: samplePredictions.length,
    };
  }, [samplePredictions]);

  if (scoreLevels.length === 0) {
    return (
      <Card className="bg-white border border-zinc-200">
        <CardHeader className="pb-3 border-b border-zinc-200">
          <CardTitle className="text-sm flex items-center gap-2">
            <Grid className="w-4 h-4 text-zinc-700" />
            <span className="text-zinc-950">Confusion Matrix Heatmap - Prompt {promptId}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 text-center text-xs text-zinc-500">
          No test sample predictions available for Prompt {promptId}.
        </CardContent>
      </Card>
    );
  }

  const exactRate = totalCount > 0 ? ((exactCount / totalCount) * 100).toFixed(1) : '0.0';
  const adjacentRate = totalCount > 0 ? ((adjacentCount / totalCount) * 100).toFixed(1) : '0.0';

  return (
    <Card className="overflow-hidden bg-white border border-zinc-200 shadow-sm">
      <CardHeader className="pb-3 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Grid className="w-4 h-4 text-zinc-900" />
            <CardTitle className="text-sm font-semibold text-zinc-950">
              Confusion Matrix: Ground Truth vs Model Prediction (Prompt {promptId})
            </CardTitle>
          </div>
          <p className="text-xs text-zinc-500">
            Diagonal cells represent exact agreement. Shading indicates prediction density across test essays.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <Badge variant="primary" size="sm">
            QWK: {qwk.toFixed(4)}
          </Badge>
          <Badge variant="default" size="sm">
            Exact: {exactRate}%
          </Badge>
          <Badge variant="success" size="sm">
            Adjacent (&plusmn;1): {adjacentRate}%
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-5 space-y-4">
        {/* Matrix Container */}
        <div className="overflow-x-auto">
          <div className="inline-block min-w-full align-middle">
            <div className="relative text-xs">
              {/* Header Label: Predicted */}
              <div className="text-center font-semibold text-[11px] text-zinc-500 uppercase tracking-wider mb-2">
                Predicted Score &rarr;
              </div>

              <div className="flex items-start">
                {/* Vertical Label: Ground Truth */}
                <div className="flex items-center justify-center -rotate-90 origin-center text-[11px] font-semibold text-zinc-500 uppercase tracking-wider w-8 self-center select-none whitespace-nowrap">
                  Actual Human &rarr;
                </div>

                {/* Table */}
                <table className="border-collapse text-center">
                  <thead>
                    <tr>
                      <th className="p-2 text-[10px] text-zinc-400 font-mono border border-transparent">
                        Y \ Ŷ
                      </th>
                      {scoreLevels.map((lvl) => (
                        <th
                          key={lvl}
                          className="w-12 h-9 p-1 font-mono text-xs font-bold text-zinc-950 bg-zinc-50 border border-zinc-200"
                        >
                          {lvl}
                        </th>
                      ))}
                      <th className="w-14 p-1 font-mono text-[10px] text-zinc-500 bg-zinc-50 border border-zinc-200">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {scoreLevels.map((act) => {
                      const rowTotal = scoreLevels.reduce(
                        (sum, p) => sum + (matrix[act]?.[p] || 0),
                        0
                      );
                      return (
                        <tr key={act}>
                          <th className="w-10 h-10 p-1 font-mono text-xs font-bold text-zinc-950 bg-zinc-50 border border-zinc-200">
                            {act}
                          </th>
                          {scoreLevels.map((pred) => {
                            const count = matrix[act]?.[pred] || 0;
                            const isDiagonal = act === pred;
                            const isAdjacent = Math.abs(act - pred) === 1;

                            // Monochrome shade based on count
                            let cellBg = 'bg-white';
                            if (count > 0) {
                              if (isDiagonal) {
                                cellBg = 'bg-zinc-900 text-white font-bold';
                              } else if (isAdjacent) {
                                cellBg = 'bg-zinc-200 text-zinc-950 font-medium';
                              } else {
                                cellBg = 'bg-rose-100 text-rose-950 font-medium';
                              }
                            }

                            return (
                              <td
                                key={pred}
                                className={`w-12 h-10 p-1 font-mono text-xs border border-zinc-200 transition-colors ${cellBg}`}
                                title={`Actual: ${act}, Predicted: ${pred} (${count} essays)`}
                              >
                                {count > 0 ? count : ''}
                              </td>
                            );
                          })}
                          <td className="w-14 p-1 font-mono text-xs text-zinc-500 bg-zinc-50/50 border border-zinc-200">
                            {rowTotal}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th className="w-10 h-9 p-1 font-mono text-[10px] text-zinc-500 bg-zinc-50 border border-zinc-200">
                        Total
                      </th>
                      {scoreLevels.map((pred) => {
                        const colTotal = scoreLevels.reduce(
                          (sum, act) => sum + (matrix[act]?.[pred] || 0),
                          0
                        );
                        return (
                          <td
                            key={pred}
                            className="w-12 h-9 p-1 font-mono text-xs text-zinc-600 bg-zinc-50/50 border border-zinc-200"
                          >
                            {colTotal}
                          </td>
                        );
                      })}
                      <td className="w-14 h-9 p-1 font-mono text-xs font-bold text-zinc-950 bg-zinc-100 border border-zinc-200">
                        {totalCount}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-zinc-200 text-xs text-zinc-500">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-zinc-900 border border-zinc-900 shrink-0" />
              <span>Exact Agreement</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-zinc-200 border border-zinc-300 shrink-0" />
              <span>Adjacent Agreement (&plusmn;1 point)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-white border border-zinc-200 shrink-0" />
              <span>Zero count</span>
            </span>
          </div>

          <div className="font-mono text-[11px]">
            Total Test Essays: <span className="font-bold text-zinc-950">{totalCount}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ConfusionMatrix;
