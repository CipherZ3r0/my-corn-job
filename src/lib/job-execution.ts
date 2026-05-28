import { CronExpressionParser } from "cron-parser";

export type JobExecutionInput = {
  name: string;
  url: string;
  method: string;
  payload?: string | null;
  schedule: string;
};

export type JobExecutionResult = {
  status: string;
  httpStatus: number | null;
  response: string | null;
  error: string | null;
  durationMs: number;
  startedAt: Date;
  finishedAt: Date;
};

export function calculateNextRun(
  schedule: string,
  currentDate = new Date(),
  tz = "Asia/Kolkata",
) {
  const parsedSchedule = CronExpressionParser.parse(schedule, {
    currentDate,
    tz,
  });
  const nextRun = parsedSchedule.next().toDate();

  console.info("[cron] parsed schedule", {
    schedule,
    currentDate: currentDate.toISOString(),
    tz,
    nextRun: nextRun.toISOString(),
  });

  return { parsedSchedule, nextRun };
}

export async function executeJobRequest(
  job: JobExecutionInput,
): Promise<JobExecutionResult> {
  const startedAt = new Date();
  const started = Date.now();

  try {
    const fetchOptions: RequestInit = {
      method: job.method,
      headers: { "Content-Type": "application/json" },
    };

    if (job.payload && (job.method === "POST" || job.method === "PUT")) {
      fetchOptions.body = job.payload;
    }

    const response = await fetch(job.url, fetchOptions);
    const body = await response.text();
    const durationMs = Date.now() - started;

    return {
      status: response.ok ? "SUCCESS" : "FAILED",
      httpStatus: response.status,
      response: body.substring(0, 2000),
      error: response.ok ? null : `${response.status} ${response.statusText}`,
      durationMs,
      startedAt,
      finishedAt: new Date(),
    };
  } catch (error: any) {
    const durationMs = Date.now() - started;
    return {
      status: "FAILED",
      httpStatus: null,
      response: null,
      error: error?.message || "Unknown error",
      durationMs,
      startedAt,
      finishedAt: new Date(),
    };
  }
}
