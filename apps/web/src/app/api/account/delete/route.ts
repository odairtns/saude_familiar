import { handleDeleteAccount } from "@/lib/api/account-delete";

export async function POST(request: Request) {
  return handleDeleteAccount(request);
}
