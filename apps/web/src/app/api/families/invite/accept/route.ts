import { handleAcceptInvite } from "@/lib/api/invite-accept";

export async function POST(request: Request) {
  return handleAcceptInvite(request);
}
