import { noStoreJsonResponse, requireMemoriesAdmin } from "@lib/memories/admin-auth";
import { privateLabAccess, PRIVATE_LAB_EVENT } from "@lib/memories/private-lab";

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const access = privateLabAccess(request);
  if (!access) return noStoreJsonResponse({ success: false }, 404);
  const admin = requireMemoriesAdmin(request);
  if (!admin.ok) return admin.response;
  const input = await request.json().catch(() => null);
  if (!input || typeof input.participantId !== "string" || !uuid.test(input.participantId)
    || (input.role !== "guest" && input.role !== "host")) return noStoreJsonResponse({ success: false }, 400);
  try {
    const token = await access.issue(PRIVATE_LAB_EVENT, input.participantId, input.role, new Date(Date.now() + 86_400_000));
    return noStoreJsonResponse({ success: true, token }, 201);
  } catch {
    return noStoreJsonResponse({ success: false }, 503);
  }
}

export async function DELETE(request: Request) {
  const access = privateLabAccess(request);
  if (!access) return noStoreJsonResponse({ success: false }, 404);
  const admin = requireMemoriesAdmin(request);
  if (!admin.ok) return admin.response;
  const input = await request.json().catch(() => null);
  if (!input || typeof input.participantId !== "string" || !uuid.test(input.participantId)) {
    return noStoreJsonResponse({ success: false }, 400);
  }
  try {
    await access.revoke(PRIVATE_LAB_EVENT, input.participantId);
    return noStoreJsonResponse({ success: true }, 200);
  } catch {
    return noStoreJsonResponse({ success: false }, 503);
  }
}
