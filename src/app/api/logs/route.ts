import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get("jobId") || undefined;
    const limit = Math.min(Number(searchParams.get("limit") || "50"), 200);

    const logs = await prisma.jobLog.findMany({
      where: jobId ? { jobId } : undefined,
      orderBy: { createdAt: "desc" },
      take: Number.isFinite(limit) ? limit : 50,
      include: {
        job: {
          select: {
            id: true,
            name: true,
            schedule: true,
            url: true,
            method: true,
          },
        },
      },
    });

    return NextResponse.json(logs);
  } catch (error: any) {
    console.error("Error in GET /api/logs:", error);
    return NextResponse.json(
      { error: "Failed to fetch logs" },
      { status: 500 },
    );
  }
}
