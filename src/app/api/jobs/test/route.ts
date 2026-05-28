import { NextResponse } from "next/server";
import { calculateNextRun, executeJobRequest } from "@/lib/job-execution";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, schedule, url, method, payload } = body;

    if (!url || !method) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    console.info("[jobs/test] test run started", {
      name,
      schedule,
      url,
      method,
      currentDate: new Date().toISOString(),
    });

    const execution = await executeJobRequest({
      name: name || "Test Run",
      schedule: schedule || "* * * * *",
      url,
      method,
      payload,
    });

    let nextRunPreview: string | null = null;
    try {
      const nextRunResult = calculateNextRun(
        schedule || "* * * * *",
        new Date(),
        "Asia/Kolkata",
      );
      nextRunPreview = nextRunResult.nextRun.toISOString();
    } catch (error) {
      console.error("[jobs/test] failed to calculate schedule preview", {
        schedule,
        error,
      });
    }

    console.info("[jobs/test] test run completed", {
      status: execution.status,
      httpStatus: execution.httpStatus,
      durationMs: execution.durationMs,
      nextRunPreview,
    });

    return NextResponse.json({
      ...execution,
      nextRunPreview,
    });
  } catch (error: any) {
    console.error("Error in POST /api/jobs/test:", error);
    return NextResponse.json(
      { error: "Failed to run test job" },
      { status: 500 },
    );
  }
}
