import { NextResponse } from "next/server";
import { corsHeaders } from "@/lib/cors";
import locations from "@/data/locations.json";

/**
 * Country / state / city lists for the website's location dropdowns.
 *
 * Data: dr5hn/countries-states-cities-database (ODbL-1.0), stored compactly in
 * src/data/locations.json as [id, name] pairs (countries also carry the dial code).
 * The ids are the same ones the old counselindia.com API used (India = 101), so the
 * website's fallback lists stay compatible.
 */
type Pair = [number, string];
type CountryRow = [number, string, string];

const data = locations as unknown as {
  countries: CountryRow[];
  states: Record<string, Pair[]>;
  cities: Record<string, Pair[]>;
};

export interface LocationItem {
  id: number;
  name: string;
}

export interface CountryItem extends LocationItem {
  phonecode: string;
}

export function listCountries(): CountryItem[] {
  return data.countries.map(([id, name, phonecode]) => ({ id, name, phonecode }));
}

export function listStates(countryId: string): LocationItem[] | null {
  if (!/^\d+$/.test(countryId)) return null;
  if (!data.countries.some(([id]) => String(id) === countryId)) return null;
  return (data.states[countryId] || []).map(([id, name]) => ({ id, name }));
}

export function listCities(stateId: string): LocationItem[] | null {
  if (!/^\d+$/.test(stateId)) return null;
  const cities = data.cities[stateId];
  if (cities) return cities.map(([id, name]) => ({ id, name }));
  // A real state with no cities in the dataset gives an empty list, not a 404
  const stateExists = Object.values(data.states).some((list) =>
    list.some(([id]) => String(id) === stateId)
  );
  return stateExists ? [] : null;
}

// The lists never change between deploys, so let browsers and proxies cache them for a day.
const CACHE_HEADERS = {
  ...corsHeaders,
  "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
};

export function locationResponse<T>(items: T[] | null, notFound: string) {
  if (items === null) {
    return NextResponse.json(
      { success: false, error: notFound },
      { status: 404, headers: corsHeaders }
    );
  }
  return NextResponse.json(
    { success: true, count: items.length, data: items },
    { headers: CACHE_HEADERS }
  );
}

export function locationOptions() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}
