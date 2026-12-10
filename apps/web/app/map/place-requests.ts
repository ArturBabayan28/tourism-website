import type { PlaceDetail, PlaceSummary } from "@tourism/places";
import { boundsQuery, type MapBounds } from "./map-bounds";
import { errorMessage, placeDetailFromBody, placeSummariesFromBody } from "./place-response";

export type PlacesResult =
  | { ok: true; places: PlaceSummary[] }
  | { ok: false; error: string };

export type PlaceResult = { ok: true; place: PlaceDetail } | { ok: false; error: string };

export async function requestPlaces(apiBase: string, bounds: MapBounds): Promise<PlacesResult> {
  try {
    const response = await fetch(`${trimSlash(apiBase)}/places?${boundsQuery(bounds)}`, {
      cache: "no-store",
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      return { ok: false, error: errorMessage(body, "Places could not be loaded.") };
    }

    const places = placeSummariesFromBody(body);
    if (!places) {
      return { ok: false, error: "Places could not be loaded." };
    }

    return { ok: true, places };
  } catch {
    return { ok: false, error: "Places could not be loaded." };
  }
}

export async function requestPlace(apiBase: string, id: string): Promise<PlaceResult> {
  try {
    const response = await fetch(`${trimSlash(apiBase)}/places/${encodeURIComponent(id)}`, {
      cache: "no-store",
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      return { ok: false, error: errorMessage(body, "This place could not be loaded.") };
    }

    const place = placeDetailFromBody(body);
    if (!place) {
      return { ok: false, error: "This place could not be loaded." };
    }

    return { ok: true, place };
  } catch {
    return { ok: false, error: "This place could not be loaded." };
  }
}

function trimSlash(apiBase: string): string {
  return apiBase.endsWith("/") ? apiBase.slice(0, -1) : apiBase;
}
