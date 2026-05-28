"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loader2, RefreshCw, ArrowLeft } from "lucide-react";

type LogRow = {
  id: string;
  status: string;
  httpStatus?: number | null;
  response?: string | null;
  error?: string | null;
  durationMs?: number | null;
  createdAt: string;
  job: {
    id: string;
    name: string;
    schedule: string;
    url: string;
    method: string;
  };
};

export default function LogsPage() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    setRefreshing(true);
    try {
      setError(null);
      const res = await fetch("/api/logs?limit=100");
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch logs");
      }
      setLogs(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void fetchLogs();
    }, 5000);

    return () => window.clearInterval(interval);
  }, [fetchLogs]);

  const summary = useMemo(() => {
    return {
      total: logs.length,
      success: logs.filter((log) => log.status === "SUCCESS").length,
      failed: logs.filter((log) => log.status !== "SUCCESS").length,
    };
  }, [logs]);

  return (
    <main className="container mx-auto max-w-7xl p-6">
      <div className="flex items-center justify-between gap-4 mb-8 pt-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Link>
            </Button>
            <span className="text-xs uppercase tracking-wider text-muted-foreground">
              Live Debug
            </span>
          </div>
          <h1 className="text-4xl font-black tracking-tighter bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">
            Execution Logs
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Real-time history of every cron execution.
          </p>
        </div>
        <Button onClick={fetchLogs} disabled={refreshing} className="shrink-0">
          {refreshing ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4 mr-2" />
          )}
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="glass">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Total Logs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-primary">
              {summary.total}
            </div>
          </CardContent>
        </Card>
        <Card className="glass">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Success
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-green-400">
              {summary.success}
            </div>
          </CardContent>
        </Card>
        <Card className="glass">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Failed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-destructive">
              {summary.failed}
            </div>
          </CardContent>
        </Card>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-black/25 overflow-hidden glass">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Job</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>HTTP</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Timestamp</TableHead>
              <TableHead>Response Preview</TableHead>
              <TableHead>Error Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-16 text-center text-muted-foreground"
                >
                  <div className="flex items-center justify-center gap-3">
                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    Loading logs...
                  </div>
                </TableCell>
              </TableRow>
            ) : logs.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-16 text-center text-muted-foreground"
                >
                  No logs yet.
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <div className="min-w-55">
                      <div className="font-semibold text-foreground">
                        {log.job.name}
                      </div>
                      <div
                        className="text-[11px] text-muted-foreground truncate max-w-[320px]"
                        title={log.job.url}
                      >
                        {log.job.method} {log.job.url}
                      </div>
                    </div>
                  </TableCell>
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
                  <TableCell className="max-w-70 whitespace-normal text-muted-foreground">
                    <p className="wrap-break-word">
                      {log.response || "No response body captured."}
                    </p>
                  </TableCell>
                  <TableCell className="max-w-60 whitespace-normal text-red-300">
                    <p className="wrap-break-word">{log.error || "-"}</p>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </main>
  );
}
