import { getModerationStudio, postModerationStudio } from "@lib/memories/moderation-studio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return getModerationStudio(request);
}

export async function POST(request: Request) {
  return postModerationStudio(request);
}
