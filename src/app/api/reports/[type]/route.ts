import { type NextRequest } from "next/server";
import * as XLSX from "xlsx";
import { getSessionUser } from "@/lib/session";
import { buildReport, isReportType } from "@/lib/reports";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ type: string }> }
) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { type } = await params;
  if (!isReportType(type)) return new Response("Unknown report", { status: 404 });

  const wantXlsx = req.nextUrl.searchParams.get("format") === "xlsx";
  const { filename, rows } = await buildReport(type);

  // json_to_sheet needs at least one row to infer headers.
  const worksheet = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Note: "No data" }]);

  if (!wantXlsx) {
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}.csv"`,
      },
    });
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}.xlsx"`,
    },
  });
}
