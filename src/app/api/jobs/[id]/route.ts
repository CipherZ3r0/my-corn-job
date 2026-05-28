import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { calculateNextRun } from "@/lib/job-execution";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const job = await prisma.cronJob.findUnique({
      where: { id },
      include: {
        logs: {
          orderBy: { createdAt: "desc" },
          take: 10,
        },
      },
    });

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    return NextResponse.json(job);
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch job" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { name, schedule, url, method, payload, isActive } = body;

    let nextRun = undefined;
    if (schedule) {
      try {
        const nextRunResult = calculateNextRun(
          schedule,
          new Date(),
          "Asia/Kolkata",
        );
        nextRun = nextRunResult.nextRun;
        console.info("[jobs/update] recalculated next run", {
          jobId: id,
          schedule,
          currentDate: new Date().toISOString(),
          nextRun: nextRun.toISOString(),
        });
      } catch (err: any) {
        console.error("[jobs/update] invalid cron expression", {
          jobId: id,
          schedule,
          error: err,
        });
        return NextResponse.json(
          { error: "Invalid cron expression" },
          { status: 400 },
        );
      }
    }

    const updatedJob = await prisma.cronJob.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(schedule && { schedule }),
        ...(url && { url }),
        ...(method && { method }),
        ...(payload !== undefined && { payload }),
        ...(isActive !== undefined && { isActive }),
        ...(nextRun && { nextRun }),
      },
    });

    return NextResponse.json(updatedJob);
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to update job" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    await prisma.cronJob.delete({
      where: { id },
    });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to delete job" },
      { status: 500 },
    );
  }
}
