import { handleVaccineExtract } from "@/lib/api/vaccine-extract";

export async function POST(request: Request) {
  return handleVaccineExtract(request);
}
