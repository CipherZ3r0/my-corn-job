"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type JobLog = {
  id: string;
  status: string;
  httpStatus?: number | null;
  response?: string | null;
  error?: string | null;
  durationMs?: number | null;
  createdAt: string;
};

interface JobLogsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobId: string | null;
  jobName?: string;
}

export function JobLogsDialog({
  open,
  onOpenChange,
  jobId,
  jobName,
}: JobLogsDialogProps) {
  const [logs, setLogs] = useState<JobLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = async () => {
    if (!jobId) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/logs?jobId=${jobId}&limit=25`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch logs");
      }

      setLogs(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      void fetchLogs();
    }
  }, [open, jobId]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const interval = window.setInterval(() => {
      void fetchLogs();
    }, 5000);

    return () => window.clearInterval(interval);
  }, [open, jobId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-245 glass max-h-[85vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">
            Execution Logs
          </DialogTitle>
          <DialogDescription>
            {jobName
              ? `Execution history for ${jobName}.`
              : "Execution history for the selected job."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-3">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {logs.length} log{logs.length === 1 ? "" : "s"}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchLogs}
            disabled={loading || !jobId}
          >
            {loading ? (
              <Loader2 className="w-3 h-3 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-3 h-3 mr-2" />
            )}
            Refresh
          </Button>
        </div>

        {error && (
          <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <div className="space-y-3 overflow-y-auto pr-1 max-h-[52vh]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm">Loading logs...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 bg-black/20 px-4 py-10 text-center text-muted-foreground">
              No logs yet for this job.
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-black/25 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Status</TableHead>
                    <TableHead>HTTP</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>Response Preview</TableHead>
                    <TableHead>Error Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell>
                        <Badge
                          variant={
                            log.status === "SUCCESS" ? "default" : "destructive"
                          }
                          className={
                            log.status === "SUCCESS"
                              ? "bg-green-500/15 text-green-400 hover:bg-green-500/20"
                              : ""
                          }
                        >
                          {log.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{log.httpStatus ?? "N/A"}</TableCell>
                      <TableCell>{log.durationMs ?? "N/A"}ms</TableCell>
                      <TableCell>
                        {new Date(log.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell className="max-w-70 whitespace-normal">
                        <p className="wrap-break-word text-muted-foreground">
                          {log.response || "No response body captured."}
                        </p>
                      </TableCell>
                      <TableCell className="max-w-60 whitespace-normal">
                        <p className="wrap-break-word text-red-300">
                          {log.error || "-"}
                        </p>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
