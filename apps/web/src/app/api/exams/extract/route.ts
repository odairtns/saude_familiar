import { handleExamExtract } from "@/lib/api/exam-extract";

export async function POST(request: Request) {
  return handleExamExtract(request);
}
