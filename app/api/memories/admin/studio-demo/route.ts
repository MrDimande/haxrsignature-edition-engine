import type { AdminMemoryPhotoRow, ModerationStatus } from "@lib/db/types";
import { renderStudio, studioHeaders } from "@lib/memories/studio-view";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const loopback = /^127\.0\.0\.1:\d{1,5}$/;
const records: AdminMemoryPhotoRow[] = Array.from({ length: 12 }, (_, index) => ({
  id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  created_at: new Date(Date.UTC(2026, 11, 5, 8, 30 + index * 5)).toISOString(),
  original_filename: index === 1 ? "teste-video.mp4" : `teste-fotografia-${index + 1}.jpg`,
  caption: index === 0 ? "Momento Livre · exemplo de fotografia" : null,
  content_type: index === 1 ? "video/mp4" : "image/jpeg",
  moderation_status: index === 10 ? "approved" : index === 11 ? "rejected" : "pending",
  storage_path: "",
  file_size_bytes: 0,
  challenge_id: null,
  guest_name: null,
  table_id: null,
  participant_id: null,
}));

export function GET(request: Request) {
  // The synthetic renderer never accesses the database, storage, or the admin service secret.
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.MEMORIES_STUDIO_LOCAL_DEMO !== "1" ||
    !loopback.test(request.headers.get("host") ?? "")
  ) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const parameters = new URL(request.url).searchParams;
  if (parameters.has("preview")) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const requestedStatus = parameters.get("status");
  const status: ModerationStatus = requestedStatus === "approved" || requestedStatus === "rejected"
    ? requestedStatus
    : "pending";
  const page = parameters.get("page") === "2" ? 2 : 1;
  const pageSize = 8;
  const review = records.find((row) => row.id === parameters.get("review"));
  const rows = records.filter((row) => row.moderation_status === status);

  return new Response(renderStudio({
    counts: { pending: 10, approved: 1, rejected: 1, total: 12 },
    rows: rows.slice((page - 1) * pageSize, page * pageSize),
    status, page, pageSize,
    review: review ? { ...review, identity: "0".repeat(64) } : undefined,
    fixture: true,
  }), { headers: studioHeaders("text/html; charset=utf-8") });
}
