import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { calculateNextRun } from "@/lib/job-execution";

export async function GET() {
  try {
    // console.log("DATABASE_URL:", process.env.DATABASE_URL)
    const jobs = await prisma.cronJob.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        logs: {
          orderBy: { createdAt: "desc" },
          take: 3,
        },
      },
    });
    return NextResponse.json(jobs);
  } catch (error: any) {
    console.error("Error in GET /api/jobs:", error);
    return NextResponse.json(
      { error: "Failed to fetch jobs" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, schedule, url, method, payload, startAfterMinutes } = body;

    if (!name || !schedule || !url) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const delayMinutes = Number(startAfterMinutes ?? 0);
    const firstRunAt = new Date(Date.now() + delayMinutes * 60 * 1000);

    console.info("[jobs/create] creating job", {
      name,
      schedule,
      currentDate: new Date().toISOString(),
      startAfterMinutes: delayMinutes,
      firstRunAt: firstRunAt.toISOString(),
    });

    // Validate cron expression and calculate next run preview
    let nextRun = null;
    try {
      const cronPreview = calculateNextRun(
        schedule,
        new Date(),
        "Asia/Kolkata",
      );
      console.info("[jobs/create] cron preview calculated", {
        schedule,
        currentDate: new Date().toISOString(),
        nextRunPreview: cronPreview.nextRun.toISOString(),
      });
      nextRun = firstRunAt;
    } catch (err: any) {
      console.error("[jobs/create] invalid cron expression", {
        schedule,
        error: err,
      });
      return NextResponse.json(
        { error: "Invalid cron expression" },
        { status: 400 },
      );
    }

    const job = await prisma.cronJob.create({
      data: {
        name,
        schedule,
        url,
        method: method || "GET",
        payload,
        nextRun,
      },
    });

    console.info("[jobs/create] created job", {
      jobId: job.id,
      name: job.name,
      nextRun: job.nextRun?.toISOString() ?? null,
    });

    return NextResponse.json(job, { status: 201 });
  } catch (error: any) {
    console.error("Error in POST /api/jobs:", error);
    return NextResponse.json(
      { error: "Failed to create job" },
      { status: 500 },
    );
  }
}
