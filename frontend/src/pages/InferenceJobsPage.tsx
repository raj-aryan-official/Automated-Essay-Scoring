import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getJobStatusCounts, JobStatusCounts } from '../api';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Badge,
  Skeleton,
  EmptyState,
  ErrorState,
  useToast,
  formatApiError,
} from '../components/ui';
import { Cpu, RefreshCw, Clock, CheckCircle2, XCircle, Activity } from 'lucide-react';

export const InferenceJobsPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [counts, setCounts] = useState<JobStatusCounts | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<unknown | null>(null);

  const fetchJobCounts = useCallback(async (isManual = false) => {
    if (isManual) setIsLoading(true);
    try {
      const data = await getJobStatusCounts();
      setCounts(data);
      setError(null);
      if (isManual) {
        toast.success('Job queue refreshed');
      }
    } catch (err) {
      console.warn('Failed to fetch job status counts:', err);
      setError(err);
      if (isManual) {
        const parsed = formatApiError(err);
        toast.error(`${parsed.title}: ${parsed.message}`);
      }
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchJobCounts();
    const interval = setInterval(() => {
      // Stop polling if we're in an error state to avoid wasted requests
      if (!error) fetchJobCounts(false);
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchJobCounts, error]);

  if (error && !counts) {
    return (
      <div className="max-w-4xl mx-auto px-4 md:px-6 py-12">
        <ErrorState
          error={error}
          onRetry={() => fetchJobCounts(true)}
          onHome={() => navigate('/dashboard')}
        />
      </div>
    );
  }

  const totalJobs = counts ? counts.queued + counts.processing + counts.completed + counts.failed : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-black text-zinc-950 tracking-tight">
              Inference Jobs
            </h1>
            <Badge variant="default" size="sm" withDot>
              Live
            </Badge>
          </div>
          <p className="text-xs text-zinc-500 mt-1">
            Scoring workers claim jobs from the database queue and apply the active rubric model.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          onClick={() => fetchJobCounts(true)}
        >
          Refresh Queue
        </Button>
      </div>

      {/* Queue Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Queued */}
        <Card className="bg-white border border-zinc-200 shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                Queued
              </span>
              <div className="text-2xl font-black text-zinc-950 font-mono">
                {isLoading ? <Skeleton width={50} height={28} /> : counts?.queued ?? 0}
              </div>
              <span className="text-[11px] text-zinc-500">
                Waiting for a worker
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* Processing */}
        <Card className="bg-white border border-zinc-200 shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                Active Processing
              </span>
              <div className="text-2xl font-black text-zinc-950 font-mono">
                {isLoading ? <Skeleton width={50} height={28} /> : counts?.processing ?? 0}
              </div>
              <span className="text-[11px] text-zinc-600 flex items-center gap-1">
                <Activity className="w-3 h-3 animate-pulse" />
                <span>Running forward pass</span>
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700">
              <Cpu className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* Completed */}
        <Card className="bg-white border border-zinc-200 shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                Completed
              </span>
              <div className="text-2xl font-black text-zinc-950 font-mono">
                {isLoading ? <Skeleton width={50} height={28} /> : counts?.completed ?? 0}
              </div>
              <span className="text-[11px] text-zinc-600">
                Feedback ready &amp; cached
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* Failed */}
        <Card className="bg-white border border-zinc-200 shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                Failed Jobs
              </span>
              <div className="text-2xl font-black text-zinc-950 font-mono">
                {isLoading ? <Skeleton width={50} height={28} /> : counts?.failed ?? 0}
              </div>
              <span className="text-[11px] text-zinc-500">
                Validation / timeout errors
              </span>
            </div>
            <div className="w-10 h-10 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700">
              <XCircle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Empty queue callout if 0 total jobs */}
      {!isLoading && totalJobs === 0 && (
        <Card>
          <CardContent className="p-8">
            <EmptyState
              icon={<Cpu className="w-8 h-8 text-primary-400" />}
              title="No inference jobs yet"
              description="The scoring queue is idle. Submit an essay to start automated scoring."
              action={{
                label: "Submit essay for inference",
                onClick: () => navigate('/submit'),
              }}
            />
          </CardContent>
        </Card>
      )}

      {/* Architecture & Pipeline Notes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary-500 dark:text-primary-400" />
            <span>Job Queue Lifecycle</span>
          </CardTitle>
          <CardDescription>
            Each dispatch creates a job row that a worker claims with a row-level lock, so jobs are never processed twice.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs text-zinc-700">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-zinc-50 border border-zinc-200 space-y-1.5">
              <span className="font-bold text-zinc-950 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-zinc-400"></span>
                1. Stage: Queued
              </span>
              <p className="text-zinc-500 text-[11px]">
                The validated essay and a queued job record are stored in the database.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-zinc-50 border border-zinc-200 space-y-1.5">
              <span className="font-bold text-zinc-950 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-zinc-600"></span>
                2. Stage: Processing
              </span>
              <p className="text-zinc-500 text-[11px]">
                PyTorch BERT model computes sequence embeddings, regression head predicts [0, 1] normalized score, and rescales to rubric range.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-zinc-50 border border-zinc-200 space-y-1.5">
              <span className="font-bold text-zinc-950 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-zinc-900"></span>
                3. Stage: Completed
              </span>
              <p className="text-zinc-500 text-[11px]">
                Holistic score, confidence interval, and 3-axis dimensional feedback (Grammar, Coherence, Argumentation) are committed.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
