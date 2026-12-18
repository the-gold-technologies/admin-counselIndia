import { listCountries, locationOptions, locationResponse } from "@/lib/locations";

export const OPTIONS = locationOptions;

export async function GET() {
  return locationResponse(listCountries(), "Countries not found");
}
