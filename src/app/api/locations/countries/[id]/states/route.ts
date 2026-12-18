import { listStates, locationOptions, locationResponse } from "@/lib/locations";

export const OPTIONS = locationOptions;

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return locationResponse(listStates(id), "Country not found");
}
