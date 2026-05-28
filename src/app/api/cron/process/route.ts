import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import {
  calculateNextRun,
  executeJobRequest,
} from "../../../../lib/job-execution";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  try {
    const now = new Date();
    console.info("[cron/process] starting run at", now.toISOString());

    const dueJobs = await prisma.cronJob.findMany({
      where: {
        isActive: true,
        OR: [{ nextRun: { lte: now } }, { nextRun: null }],
      },
    });

    if (dueJobs.length === 0) {
      console.info("[cron/process] skipped run - no due jobs found", {
        currentDate: now.toISOString(),
      });
      return NextResponse.json({ message: "No jobs to process at this time" });
    }

    const results = await Promise.allSettled(
      dueJobs.map(async (job: any) => {
        const startedAt = Date.now();

        console.info("[cron/process] running job", {
          jobId: job.id,
          name: job.name,
          schedule: job.schedule,
          currentDate: new Date().toISOString(),
        });

        const execution = await executeJobRequest({
          name: job.name,
          url: job.url,
          method: job.method,
          payload: job.payload,
          schedule: job.schedule,
        });

        if (execution.status === "FAILED") {
          console.error("[cron/process] job execution failed", {
            jobId: job.id,
            name: job.name,
            httpStatus: execution.httpStatus,
            error: execution.error,
          });
        }

        let nextRun = null;
        try {
          const nextRunResult = calculateNextRun(
            job.schedule,
            new Date(),
            "Asia/Kolkata",
          );
          nextRun = nextRunResult.nextRun;
          console.info("[cron/process] next run recalculated", {
            jobId: job.id,
            schedule: job.schedule,
            currentDate: new Date().toISOString(),
            nextRun: nextRun.toISOString(),
          });
        } catch (error) {
          console.error("[cron/process] failed to recalculate next run", {
            jobId: job.id,
            schedule: job.schedule,
            error,
          });
        }

        await prisma.$transaction([
          prisma.cronJob.update({
            where: { id: job.id },
            data: {
              lastRun: new Date(),
              nextRun,
            },
          }),
          prisma.jobLog.create({
            data: {
              jobId: job.id,
              status: execution.status,
              httpStatus: execution.httpStatus,
              response: execution.response,
              error: execution.error,
              durationMs: execution.durationMs,
            },
          }),
        ]);

        console.info("[cron/process] completed job", {
          jobId: job.id,
          name: job.name,
          status: execution.status,
          durationMs: execution.durationMs,
          elapsedMs: Date.now() - startedAt,
        });

        return {
          jobId: job.id,
          status: execution.status,
          httpStatus: execution.httpStatus,
          durationMs: execution.durationMs,
        };
      }),
    );

    console.info("[cron/process] finished run", {
      processedJobs: dueJobs.length,
      currentDate: now.toISOString(),
    });

    return NextResponse.json({
      message: `Processed ${dueJobs.length} jobs`,
      results,
    });
  } catch (error: any) {
    console.error("Error processing cron jobs:", error);
    return NextResponse.json(
      { error: "Failed to process jobs" },
      { status: 500 },
    );
  }
}
