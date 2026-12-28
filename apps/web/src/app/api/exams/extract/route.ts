import { handleExamExtract } from "@/lib/api/exam-extract";

export const maxDuration = 60;

export async function POST(request: Request) {
  return handleExamExtract(request);
}
