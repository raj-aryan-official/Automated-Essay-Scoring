import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  DashboardSummary,
  EssayListItem,
  JobStatusCounts,
  getDashboardSummary,
  getEssays,
} from '../api';
import { useAuth } from '../context/AuthContext';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  useToast,
} from '../components/ui';
import { JobStatusDonutChart, KpiCard } from '../features/analytics';
import {
  ArrowRight,
  BarChart3,
  FileText,
  PenTool,
} from 'lucide-react';

const SCORED_STATUSES = ['SCORED', 'FEEDBACK_READY', 'UNDER_REVIEW', 'FINALIZED'];

const statusVariant = (status: string): 'success' | 'primary' | 'danger' | 'default' => {
  if (SCORED_STATUSES.includes(status)) return 'success';
  if (status === 'QUEUED' || status === 'PROCESSING' || status === 'SUBMITTED') return 'primary';
  if (status === 'PROCESSING_FAILED') return 'danger';
  return 'default';
};

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentEssays, setRecentEssays] = useState<EssayListItem[]>([]);
  const [jobCounts, setJobCounts] = useState<JobStatusCounts | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshingJobs, setIsRefreshingJobs] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const [summaryRes, essaysRes] = await Promise.allSettled([
      getDashboardSummary(),
      getEssays({ page: 1, page_size: 5 }),
    ]);

    if (summaryRes.status === 'fulfilled') {
      setSummary(summaryRes.value);
      setJobCounts(summaryRes.value.queue);
    }
    if (essaysRes.status === 'fulfilled') {
      setRecentEssays(essaysRes.value.items);
    }
    if (summaryRes.status === 'rejected' && essaysRes.status === 'rejected') {
      setError(summaryRes.reason);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const refreshJobCounts = async () => {
    setIsRefreshingJobs(true);
    try {
      const fresh = await getDashboardSummary();
      setSummary(fresh);
      setJobCounts(fresh.queue);
      toast.success('Queue status updated');
    } catch {
      toast.error('Could not refresh queue status');
    } finally {
      setIsRefreshingJobs(false);
    }
  };

  const canSubmit = user?.role === 'TEACHER' || user?.role === 'ADMIN';
  const canViewEvaluation = user?.role === 'ML_ENGINEER' || user?.role === 'ADMIN';
  const canViewJobs = user?.role === 'ML_ENGINEER' || user?.role === 'ADMIN';
  const roleLabel = user?.role ? user.role.replace('_', ' ') : 'VIEWER';
  const displayName = user?.email ? user.email.split('@')[0] : 'there';

  if (isLoading && !summary && recentEssays.length === 0) {
    return <DashboardSkeleton />;
  }

  if (error && !summary && recentEssays.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 md:px-6 py-12">
        <ErrorState error={error} onRetry={fetchDashboardData} onHome={() => navigate('/dashboard')} />
      </div>
    );
  }

  const activeQueue = (jobCounts?.queued ?? 0) + (jobCounts?.processing ?? 0);
  const averageScore =
    summary?.average_score !== null && summary?.average_score !== undefined
      ? summary.average_score.toFixed(2)
      : 'N/A';
  const averageConfidence =
    summary?.average_confidence !== null && summary?.average_confidence !== undefined
      ? `${(summary.average_confidence * 100).toFixed(1)}%`
      : 'N/A';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-page-enter">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 rounded-md border border-base px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
            {roleLabel}
          </div>
          <h1 className="font-serif text-2xl md:text-3xl font-semibold text-heading tracking-tight">
            Welcome back, {displayName}
          </h1>
          <p className="text-sm text-muted max-w-2xl">
            Essay submissions, automated scores and scoring-queue status for the current workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canSubmit && (
            <Button variant="primary" leftIcon={<PenTool className="w-4 h-4" />} onClick={() => navigate('/submit')}>
              Submit Essay
            </Button>
          )}
          {canViewEvaluation && (
            <Button
              variant="secondary"
              leftIcon={<BarChart3 className="w-4 h-4" />}
              onClick={() => navigate('/evaluation')}
            >
              Model Evaluation
            </Button>
          )}
        </div>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Essays Scored"
          value={(summary?.scored_essays ?? 0).toLocaleString()}
          subtitle={`of ${(summary?.total_essays ?? 0).toLocaleString()} total submissions`}
        />
        <KpiCard
          title="Average Score"
          value={averageScore}
          subtitle="holistic score across scored essays"
        />
        <KpiCard
          title="Average Confidence"
          value={averageConfidence}
          subtitle="model self-reported confidence"
        />
        {canViewJobs && (
          <KpiCard
            title="Active Queue"
            value={activeQueue.toLocaleString()}
            subtitle={`${summary?.pending_essays ?? 0} essays awaiting a score`}
          />
        )}
      </section>

      {canViewJobs && (
        <section className="grid grid-cols-1 lg:grid-cols-2 items-start gap-6">
          <JobStatusDonutChart
            counts={jobCounts ?? undefined}
            onRefresh={refreshJobCounts}
            isRefreshing={isRefreshingJobs}
          />

          <Card className="bg-white border border-zinc-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-zinc-200">
              <CardTitle className="text-base font-bold text-zinc-950">Scoring Pipeline</CardTitle>
              <p className="text-xs text-zinc-600">Live state of the job queue and the active scoring model.</p>
            </CardHeader>
            <CardContent className="pt-4 space-y-3.5 text-sm">
              <PipelineRow label="Active model" value={summary?.active_model ?? 'BERT (v1.0.0)'} />
              <PipelineRow label="Completed jobs" value={(jobCounts?.completed ?? 0).toLocaleString()} />
              <PipelineRow label="Pending essays" value={(summary?.pending_essays ?? 0).toLocaleString()} />
              <PipelineRow
                label="Failed essays"
                value={(summary?.failed_essays ?? 0).toLocaleString()}
                tone={summary?.failed_essays ? 'danger' : 'default'}
              />
            </CardContent>
          </Card>
        </section>
      )}

      <section className={`grid grid-cols-1 ${canViewJobs ? 'lg:grid-cols-3' : 'lg:grid-cols-1'} gap-6`}>
        <div className={canViewJobs ? 'lg:col-span-2 space-y-3' : 'space-y-3'}>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-zinc-950">Recent Submissions</h2>
              <p className="text-xs text-zinc-600">The five most recent essays in this workspace.</p>
            </div>
            <Link to="/essays" className="text-xs font-bold text-zinc-950 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0">
              View all essays
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <Card className="bg-white border border-zinc-200 shadow-sm">
            <CardContent className="p-0">
              {recentEssays.length === 0 ? (
                <div className="p-8">
                  <EmptyState
                    icon={<FileText className="w-8 h-8 text-zinc-400" />}
                    title="No essays submitted yet"
                    description={
                      canSubmit
                        ? 'Submit your first essay to see automated scores and feedback.'
                        : 'Essays will appear here once a teacher submits them.'
                    }
                    action={
                      canSubmit
                        ? { label: 'Submit an essay', onClick: () => navigate('/submit') }
                        : undefined
                    }
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-600 uppercase text-[10px] tracking-wider font-bold">
                        <th className="py-3 px-3 sm:px-4">Essay ID</th>
                        <th className="py-3 px-3 sm:px-4 hidden sm:table-cell">Prompt Topic</th>
                        <th className="py-3 px-3 sm:px-4">Status</th>
                        <th className="py-3 px-3 sm:px-4">Rubric Score</th>
                        <th className="py-3 px-3 sm:px-4 text-right hidden md:table-cell">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {recentEssays.map((essay) => {
                        const score = essay.reviewer_override_score ?? essay.holistic_score;
                        return (
                          <tr
                            key={essay.id}
                            className="hover:bg-zinc-50 transition-colors cursor-pointer"
                            onClick={() => navigate(`/essays/${essay.id}`)}
                          >
                            <td className="py-3 px-3 sm:px-4 font-mono font-bold text-zinc-950 hover:underline">
                              #{essay.id.slice(0, 8)}
                            </td>
                            <td className="py-3 px-3 sm:px-4 text-zinc-700 font-medium hidden sm:table-cell">
                              {essay.prompt_title ?? `Prompt ${essay.asap_set_id ?? essay.prompt_id}`}
                            </td>
                            <td className="py-3 px-3 sm:px-4">
                              <Badge variant={statusVariant(essay.status)} size="sm" withDot>
                                {essay.status.replace(/_/g, ' ')}
                              </Badge>
                            </td>
                            <td className="py-3 px-3 sm:px-4 font-mono font-bold text-zinc-950 whitespace-nowrap">
                              {score !== null && score !== undefined
                                ? `${score.toFixed(1)}${essay.rubric_max ? ` / ${essay.rubric_max}` : ''}`
                                : '—'}
                            </td>
                            <td className="py-3 px-3 sm:px-4 text-right text-zinc-500 font-mono text-[11px] hidden md:table-cell whitespace-nowrap">
                              {new Date(essay.created_at).toLocaleDateString()}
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
        </div>

        {canViewJobs && (
          <div className="space-y-3">
            <div>
              <h2 className="text-base font-bold text-zinc-950">System Specifications</h2>
              <p className="text-xs text-zinc-600">Active model and runtime architecture.</p>
            </div>

            <Card className="bg-white border border-zinc-200 shadow-sm">
              <CardContent className="space-y-3.5 p-5 text-xs">
                <div className="flex items-center justify-between pb-2.5 border-b border-zinc-100">
                  <span className="text-zinc-600 font-medium">Model Architecture</span>
                  <span className="font-mono font-bold text-zinc-950">BERT-base (LoRA + Regression)</span>
                </div>
                <div className="flex items-center justify-between pb-2.5 border-b border-zinc-100">
                  <span className="text-zinc-600 font-medium">ASAP Benchmark</span>
                  <span className="font-mono font-bold text-zinc-950">Prompts 1 – 8 (Avg QWK 0.9171)</span>
                </div>
                <div className="flex items-center justify-between pb-2.5 border-b border-zinc-100">
                  <span className="text-zinc-600 font-medium">Target QWK Gate</span>
                  <span className="font-mono font-bold text-zinc-950">&ge; 0.70 (8 / 8 Passed)</span>
                </div>
                <div className="flex items-center justify-between pb-2.5 border-b border-zinc-100">
                  <span className="text-zinc-600 font-medium">Rubric Scale Range</span>
                  <span className="font-mono font-bold text-zinc-950">0–3 to 0–60 pts</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-600 font-medium">Audit Compliance</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-100 text-zinc-800 border border-zinc-200">
                    Strict Logging Active
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </section>
    </div>
  );
};

const PipelineRow: React.FC<{ label: string; value: string; tone?: 'default' | 'danger' }> = ({
  label,
  value,
  tone = 'default',
}) => (
  <div className="flex items-center justify-between gap-4 border-b border-zinc-200 pb-2 last:border-0 last:pb-0">
    <span className="text-zinc-600 font-medium">{label}</span>
    <span className={`font-mono font-bold ${tone === 'danger' ? 'text-rose-700' : 'text-zinc-950'}`}>
      {value}
    </span>
  </div>
);
