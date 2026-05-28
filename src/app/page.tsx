"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Clock,
  Play,
  Loader2,
  RefreshCw,
  AlertCircle,
  Pencil,
  Trash2,
  FileText,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { NewJobDialog } from "@/components/NewJobDialog";
import { JobFormDialog } from "@/components/JobFormDialog";
import { JobLogsDialog } from "@/components/JobLogsDialog";

export default function Dashboard() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [editingJob, setEditingJob] = useState<any | null>(null);
  const [logsJob, setLogsJob] = useState<any | null>(null);
  const [deletingJobId, setDeletingJobId] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch("/api/jobs");
      if (!res.ok) throw new Error(`API returned ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setJobs(data);
      }
    } catch (err: any) {
      console.error("Failed to fetch jobs:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleProcessJobs = async () => {
    setProcessing(true);
    try {
      const res = await fetch("/api/cron/process");
      if (!res.ok) throw new Error(`Process failed with ${res.status}`);
      const data = await res.json();
      alert(data.message || "Jobs processed");
      fetchJobs();
    } catch (e: any) {
      console.error(e);
      alert("Failed to process jobs: " + e.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteJob = async (job: any) => {
    const confirmed = window.confirm(
      `Delete job "${job.name}"? This cannot be undone.`,
    );
    if (!confirmed) {
      return;
    }

    setDeletingJobId(job.id);
    try {
      const res = await fetch(`/api/jobs/${job.id}`, { method: "DELETE" });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to delete job");
      }

      fetchJobs();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setDeletingJobId(null);
    }
  };

  return (
    <main className="container mx-auto p-6 max-w-6xl">
      <div className="flex items-center justify-between mb-10 pt-10">
        <div>
          <h1 className="text-5xl font-black tracking-tighter bg-linear-to-r from-primary to-accent bg-clip-text text-transparent pb-2">
            NeonCron
          </h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium">
            Advanced Background Job Manager
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/logs"
            className="inline-flex items-center justify-center rounded-md border border-white/10 px-4 py-2 text-sm font-medium hover:bg-white/5 transition-colors"
          >
            <FileText className="w-4 h-4 mr-2" /> Logs
          </Link>
          <Button
            variant="outline"
            className="border-accent text-accent hover:bg-accent/10"
            onClick={handleProcessJobs}
            disabled={processing}
          >
            {processing ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Play className="w-4 h-4 mr-2" />
            )}
            Force Process
          </Button>
          <NewJobDialog onJobCreated={fetchJobs} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="glass rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-primary">{jobs.length}</p>
          <p className="text-xs text-muted-foreground uppercase tracking-wider">
            Total Jobs
          </p>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-green-400">
            {jobs.filter((j) => j.isActive).length}
          </p>
          <p className="text-xs text-muted-foreground uppercase tracking-wider">
            Active
          </p>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-yellow-400">
            {jobs.filter((j) => !j.isActive).length}
          </p>
          <p className="text-xs text-muted-foreground uppercase tracking-wider">
            Paused
          </p>
        </div>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex items-center gap-3 p-4 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive"
        >
          <AlertCircle className="w-5 h-5 shrink-0" />
          <div className="flex-1">
            <p className="font-medium text-sm">Failed to connect to database</p>
            <p className="text-xs opacity-80">{error}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchJobs}
            className="border-destructive/30 text-destructive hover:bg-destructive/10"
          >
            <RefreshCw className="w-3 h-3 mr-1" /> Retry
          </Button>
        </motion.div>
      )}

      {loading ? (
        <div className="flex flex-col justify-center items-center h-64 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading jobs...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {jobs.map((job, idx) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="glass border-border/50 hover:border-primary/50 transition-all duration-300 group overflow-hidden relative">
                  <div className="absolute top-0 left-0 w-1 h-full bg-primary/0 group-hover:bg-primary transition-all duration-300" />
                  <CardHeader className="pb-2 flex flex-row items-center justify-between">
                    <CardTitle className="text-lg font-bold truncate pr-4 group-hover:text-primary transition-colors">
                      {job.name}
                    </CardTitle>
                    <Badge
                      variant={job.isActive ? "default" : "secondary"}
                      className={
                        job.isActive
                          ? "bg-primary/20 text-primary hover:bg-primary/30"
                          : ""
                      }
                    >
                      {job.isActive ? "Active" : "Paused"}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Schedule</span>
                        <code className="px-2 py-1 bg-black/40 rounded text-accent font-mono border border-accent/20 text-xs">
                          {job.schedule}
                        </code>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Target</span>
                        <span
                          className="truncate max-w-37.5 flex items-center gap-2"
                          title={job.url}
                        >
                          <span className="font-semibold text-[10px] uppercase tracking-wider text-primary bg-primary/10 px-1 rounded">
                            {job.method}
                          </span>
                          <span className="truncate">{job.url}</span>
                        </span>
                      </div>
                      {job.lastRun && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">
                            Last Run
                          </span>
                          <span className="text-xs">
                            {new Date(job.lastRun).toLocaleString()}
                          </span>
                        </div>
                      )}
                      {job.logs?.length > 0 && (
                        <div className="space-y-2 rounded-lg border border-white/5 bg-black/20 p-3">
                          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted-foreground">
                            <span>Recent Logs</span>
                            <span>{job.logs.length}</span>
                          </div>
                          <div className="space-y-2 max-h-28 overflow-auto pr-1">
                            {job.logs.map((log: any) => (
                              <div
                                key={log.id}
                                className="rounded-md border border-white/5 bg-black/30 px-2 py-1.5 text-xs"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <Badge
                                    variant={
                                      log.status === "SUCCESS"
                                        ? "default"
                                        : "destructive"
                                    }
                                    className={
                                      log.status === "SUCCESS"
                                        ? "bg-green-500/15 text-green-400 hover:bg-green-500/20"
                                        : ""
                                    }
                                  >
                                    {log.status}
                                  </Badge>
                                  <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                                    {new Date(log.createdAt).toLocaleString()}
                                  </span>
                                </div>
                                {log.response && (
                                  <p className="mt-1 wrap-break-word text-[11px] text-muted-foreground">
                                    {log.response}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="pt-4 border-t border-white/5 flex items-center justify-between text-xs text-muted-foreground gap-2">
                        <div className="flex items-center">
                          <Clock className="w-3 h-3 mr-1" />
                          Next:{" "}
                          {job.nextRun
                            ? new Date(job.nextRun).toLocaleString()
                            : "N/A"}
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-primary"
                            onClick={() => setLogsJob(job)}
                            title="View all logs"
                          >
                            <FileText className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-primary"
                            onClick={() => setEditingJob(job)}
                            title="Edit job"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive"
                            onClick={() => handleDeleteJob(job)}
                            disabled={deletingJobId === job.id}
                            title="Delete job"
                          >
                            {deletingJobId === job.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
          {jobs.length === 0 && !error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="col-span-full text-center py-20 text-muted-foreground border border-dashed border-white/10 rounded-xl glass"
            >
              <p className="text-lg mb-2">No jobs found</p>
              <p className="text-sm">
                Click <strong className="text-primary">"New Job"</strong> to
                create your first cron job.
              </p>
            </motion.div>
          )}
        </div>
      )}

      <JobFormDialog
        open={!!editingJob}
        onOpenChange={(open) => {
          if (!open) {
            setEditingJob(null);
          }
        }}
        onSaved={fetchJobs}
        mode="edit"
        job={editingJob}
      />

      <JobLogsDialog
        open={!!logsJob}
        onOpenChange={(open) => {
          if (!open) {
            setLogsJob(null);
          }
        }}
        jobId={logsJob?.id ?? null}
        jobName={logsJob?.name}
      />
    </main>
  );
}
