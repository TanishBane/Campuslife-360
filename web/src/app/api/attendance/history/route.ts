import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getAttendanceHistory,
  reviewAttendanceEntry,
  undoLastEntryChange,
} from "@/db/repositories/attendance.repo";
import { parseJsonBody, withApiHandler } from "@/lib/resilience/api-handler";

export const GET = withApiHandler(async (request) => {
  const rows = await getAttendanceHistory();
  const format = request.nextUrl.searchParams.get("format");

  if (format === "csv") {
    const header = "id,date,subject_code,subject_name,status,source,reviewed_at";
    const csvRows = rows.map((r) =>
      [
        r.id,
        r.sessionDate,
        `"${r.subjectCode.replace(/"/g, '""')}"`,
        `"${r.subjectName.replace(/"/g, '""')}"`,
        r.status,
        r.source,
        r.reviewedAt ?? "",
      ].join(",")
    );
    const csv = [header, ...csvRows].join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="campuslife360-attendance.csv"',
      },
    });
  }

  return NextResponse.json({ entries: rows });
});

const historyActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("undo"), entryId: z.number().int().positive() }),
  z.object({
    action: z.literal("edit"),
    entryId: z.number().int().positive(),
    status: z.enum(["present", "absent", "cancelled"]),
  }),
]);

export const POST = withApiHandler(async (request) => {
  const data = parseJsonBody(historyActionSchema, await request.json());

  if (data.action === "undo") {
    await undoLastEntryChange(data.entryId);
  } else {
    await reviewAttendanceEntry(data.entryId, data.status);
  }

  return NextResponse.json({ entries: await getAttendanceHistory() });
});
