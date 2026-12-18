import { listCities, locationOptions, locationResponse } from "@/lib/locations";

export const OPTIONS = locationOptions;

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return locationResponse(listCities(id), "State not found");
}
