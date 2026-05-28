"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Clock,
  Globe,
  Loader2,
  Plus,
  Save,
  Play,
  Zap,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

type JobFormState = {
  name: string;
  schedule: string;
  url: string;
  method: string;
  payload: string;
  isActive: boolean;
  startAfterMinutes: number;
};

export type JobFormJob = Partial<JobFormState> & { id?: string };

interface JobFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
  mode: "create" | "edit";
  job?: JobFormJob | null;
}

type TestRunResult = {
  status: string;
  httpStatus: number | null;
  response: string | null;
  error: string | null;
  durationMs: number;
  startedAt: string;
  finishedAt: string;
  nextRunPreview?: string | null;
};

const SCHEDULE_PRESETS = [
  { label: "Every minute", value: "* * * * *" },
  { label: "Every 5 minutes", value: "*/5 * * * *" },
  { label: "Every 15 minutes", value: "*/15 * * * *" },
  { label: "Every 30 minutes", value: "*/30 * * * *" },
  { label: "Every hour", value: "0 * * * *" },
  { label: "Every 6 hours", value: "0 */6 * * *" },
  { label: "Every 12 hours", value: "0 */12 * * *" },
  { label: "Daily at midnight", value: "0 0 * * *" },
  { label: "Daily at 9 AM", value: "0 9 * * *" },
  { label: "Weekly (Monday)", value: "0 0 * * 1" },
  { label: "Monthly (1st)", value: "0 0 1 * *" },
];

const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"];

const INITIAL_FORM: JobFormState = {
  name: "",
  schedule: "",
  url: "",
  method: "GET",
  payload: "",
  isActive: true,
  startAfterMinutes: 0,
};

const START_TIMING_OPTIONS = [
  { label: "Instantly", value: 0 },
  { label: "After 1 minute", value: 1 },
  { label: "After 1 hour", value: 60 },
  { label: "After 1 day", value: 1440 },
  { label: "After 1 week", value: 10080 },
];

export function JobFormDialog({
  open,
  onOpenChange,
  onSaved,
  mode,
  job,
}: JobFormDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestRunResult | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [form, setForm] = useState<JobFormState>(INITIAL_FORM);

  useEffect(() => {
    if (!open) {
      return;
    }

    setError(null);
    setTesting(false);
    setTestResult(null);
    setShowAdvanced(false);
    setShowPresets(false);

    if (job) {
      setForm({
        name: job.name ?? "",
        schedule: job.schedule ?? "",
        url: job.url ?? "",
        method: job.method ?? "GET",
        payload: job.payload ?? "",
        isActive: job.isActive ?? true,
        startAfterMinutes: 0,
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [job, open]);

  const updateField = (
    field: keyof JobFormState,
    value: string | boolean | number,
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError(null);
  };

  const resetAndClose = () => {
    setForm(INITIAL_FORM);
    setError(null);
    setTesting(false);
    setTestResult(null);
    setShowAdvanced(false);
    setShowPresets(false);
    onOpenChange(false);
  };

  const handleTestRun = async () => {
    if (!form.url) {
      setError("Enter a target endpoint first.");
      return;
    }

    setTesting(true);
    setError(null);
    setTestResult(null);

    try {
      const response = await fetch("/api/jobs/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          schedule: form.schedule,
          url: form.url,
          method: form.method,
          payload: form.payload,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Test run failed");
      }

      setTestResult(data);
    } catch (err: any) {
      setTestResult({
        status: "FAILED",
        httpStatus: null,
        response: null,
        error: err.message,
        durationMs: 0,
        startedAt: new Date().toISOString(),
        finishedAt: new Date().toISOString(),
        nextRunPreview: null,
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const endpoint =
        mode === "edit" && job?.id ? `/api/jobs/${job.id}` : "/api/jobs";
      const res = await fetch(endpoint, {
        method: mode === "edit" ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error ||
            `Failed to ${mode === "edit" ? "update" : "create"} job`,
        );
      }

      onSaved();
      resetAndClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => (value ? onOpenChange(true) : resetAndClose())}
    >
      <DialogContent className="sm:max-w-130 glass">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">
            {mode === "edit" ? "Edit Cron Job" : "Create New Cron Job"}
          </DialogTitle>
          <DialogDescription>
            {mode === "edit"
              ? "Update the schedule, endpoint, or active state for this job."
              : "Configure a recurring task with a cron schedule, then choose when the first run starts."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 mt-2">
          <div className="space-y-2">
            <Label
              htmlFor="job-name"
              className="text-xs uppercase tracking-wider text-muted-foreground"
            >
              <Zap className="w-3 h-3" /> Job Name
            </Label>
            <Input
              id="job-name"
              placeholder="e.g. Health Check, Daily Report"
              value={form.name}
              onChange={(e) => updateField("name", e.currentTarget.value)}
              required
              className="h-10"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="job-schedule"
                className="text-xs uppercase tracking-wider text-muted-foreground"
              >
                <Clock className="w-3 h-3" /> Cron Schedule
              </Label>
              <button
                type="button"
                className="text-xs text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
                onClick={() => setShowPresets(!showPresets)}
              >
                {showPresets ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
                Quick Presets
              </button>
            </div>

            {showPresets && (
              <div className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-black/20 border border-white/5">
                {SCHEDULE_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => {
                      updateField("schedule", preset.value);
                      setShowPresets(false);
                    }}
                    className={`text-left text-xs px-2.5 py-1.5 rounded-md transition-all ${
                      form.schedule === preset.value
                        ? "bg-primary/20 text-primary border border-primary/30"
                        : "hover:bg-white/5 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span className="block font-medium">{preset.label}</span>
                    <code className="text-[10px] opacity-60">
                      {preset.value}
                    </code>
                  </button>
                ))}
              </div>
            )}

            <Input
              id="job-schedule"
              placeholder="* * * * * (min hour day month weekday)"
              value={form.schedule}
              onChange={(e) => updateField("schedule", e.currentTarget.value)}
              required
              className="h-10 font-mono"
            />
            <p className="text-[10px] text-muted-foreground">
              Format: minute(0-59) hour(0-23) day(1-31) month(1-12) weekday(0-7)
            </p>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="job-url"
              className="text-xs uppercase tracking-wider text-muted-foreground"
            >
              <Globe className="w-3 h-3" /> Target Endpoint
            </Label>
            <div className="flex gap-2">
              <select
                value={form.method}
                onChange={(e) => updateField("method", e.target.value)}
                className="h-10 px-2 rounded-lg border border-input bg-input/30 text-sm font-semibold text-primary focus:border-ring focus:ring-2 focus:ring-ring/50 outline-none"
              >
                {HTTP_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
              <Input
                id="job-url"
                type="url"
                placeholder="https://api.example.com/webhook"
                value={form.url}
                onChange={(e) => updateField("url", e.currentTarget.value)}
                required
                className="h-10 flex-1"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] text-muted-foreground">
                Test the endpoint now without saving the job.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleTestRun}
                disabled={testing || !form.url}
              >
                {testing ? (
                  <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                ) : (
                  <Play className="w-3 h-3 mr-2" />
                )}
                Test Run
              </Button>
            </div>
            {testResult && (
              <div className="rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={
                      testResult.status === "SUCCESS"
                        ? "default"
                        : "destructive"
                    }
                    className={
                      testResult.status === "SUCCESS"
                        ? "bg-green-500/15 text-green-400 hover:bg-green-500/20"
                        : ""
                    }
                  >
                    {testResult.status}
                  </Badge>
                  <span className="text-[10px] text-muted-foreground">
                    {testResult.durationMs}ms
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] text-muted-foreground">
                  <div>
                    <span className="uppercase tracking-wider">HTTP</span>
                    <p className="text-foreground">
                      {testResult.httpStatus ?? "N/A"}
                    </p>
                  </div>
                  <div>
                    <span className="uppercase tracking-wider">
                      Next Run Preview
                    </span>
                    <p className="text-foreground">
                      {testResult.nextRunPreview ?? "N/A"}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Response
                  </p>
                  <p className="whitespace-pre-wrap wrap-break-word text-muted-foreground">
                    {testResult.response || "No response body captured."}
                  </p>
                </div>
                {testResult.error && testResult.status !== "SUCCESS" && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Error
                    </p>
                    <p className="whitespace-pre-wrap wrap-break-word text-red-300">
                      {testResult.error}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {mode === "create" && (
            <div className="space-y-2">
              <Label
                htmlFor="job-start-timing"
                className="text-xs uppercase tracking-wider text-muted-foreground"
              >
                First Run
              </Label>
              <select
                id="job-start-timing"
                value={form.startAfterMinutes}
                onChange={(e) =>
                  updateField("startAfterMinutes", Number(e.target.value))
                }
                className="h-10 w-full rounded-lg border border-input bg-input/30 px-3 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/50"
              >
                {START_TIMING_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-muted-foreground">
                This only changes the first execution. The cron schedule
                controls every run after that.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full flex items-center justify-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors py-2 border border-dashed border-white/10 rounded-lg hover:border-white/20"
          >
            {showAdvanced ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
            {showAdvanced ? "Hide" : "Show"} Advanced Options
          </button>

          {showAdvanced && (
            <div className="space-y-4 p-3 rounded-lg bg-black/20 border border-white/5">
              <div className="space-y-2">
                <Label
                  htmlFor="job-payload"
                  className="text-xs uppercase tracking-wider text-muted-foreground"
                >
                  Request Body (JSON)
                </Label>
                <textarea
                  id="job-payload"
                  placeholder='{"key": "value"}'
                  value={form.payload}
                  onChange={(e) => updateField("payload", e.target.value)}
                  className="w-full h-24 px-2.5 py-2 rounded-lg border border-input bg-input/30 text-sm font-mono resize-none outline-none focus:border-ring focus:ring-2 focus:ring-ring/50 placeholder:text-muted-foreground"
                />
              </div>

              <div className="flex items-center justify-between">
                <Label
                  htmlFor="job-active"
                  className="text-xs uppercase tracking-wider text-muted-foreground"
                >
                  Start Active
                </Label>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.isActive}
                  onClick={() => updateField("isActive", !form.isActive)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    form.isActive ? "bg-primary" : "bg-muted"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      form.isActive ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={resetAndClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-primary hover:bg-primary/80 text-white neon-glow"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />{" "}
                  {mode === "edit" ? "Saving..." : "Creating..."}
                </>
              ) : (
                <>
                  {mode === "edit" ? (
                    <Save className="w-4 h-4 mr-2" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  {mode === "edit" ? "Save Changes" : "Create Job"}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
