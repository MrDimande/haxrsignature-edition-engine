import { noStoreJsonResponse, requireMemoriesAdmin } from "@lib/memories/admin-auth";
import { privateLabAccess, PRIVATE_LAB_EVENT, withPrivateLabRecipient } from "@lib/memories/private-lab";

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
    const participantId = input.participantId.toLowerCase();
    const token = await withPrivateLabRecipient(participantId, async access => {
      if (input.replace === true) await access.revoke(PRIVATE_LAB_EVENT, participantId);
      else if (await access.hasActiveCredential(PRIVATE_LAB_EVENT, participantId)) return null;
      return access.issue(PRIVATE_LAB_EVENT, participantId, input.role, new Date(Date.now() + 86_400_000));
    });
    if (!token) return noStoreJsonResponse({ success: false, error: "Já existe um acesso activo." }, 409);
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
    const participantId = input.participantId.toLowerCase();
    await withPrivateLabRecipient(participantId, access => access.revoke(PRIVATE_LAB_EVENT, participantId));
    return noStoreJsonResponse({ success: true }, 200);
  } catch {
    return noStoreJsonResponse({ success: false }, 503);
  }
}
