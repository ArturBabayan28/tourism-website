<script setup lang="ts">
import { ref } from "vue";
import type { FeatureCollection, GeoJsonProperties, Geometry } from "geojson";
import type { PlaceDetail, PlaceSummary } from "@tourism/places";
import regions from "~/assets/armenia-regions.json";
import { overlapWithCountry, placesInside } from "~/map/inside-armenia";
import { boundsKey, type MapBounds } from "~/map/map-bounds";
import { requestPlace, requestPlaces } from "~/map/place-requests";
import { boundsOfGeometry, unionBounds } from "~/map/view-limits";

const config = useRuntimeConfig();
const places = ref<PlaceSummary[]>([]);
const selectedId = ref<string | null>(null);
const detail = ref<PlaceDetail | null>(null);
const loading = ref(true);
const detailLoading = ref(false);
const error = ref("");
const detailError = ref("");

const regionCollection = regions as FeatureCollection<Geometry, GeoJsonProperties>;
const armeniaShapes = regionCollection.features.map((feature) => feature.geometry);
const armeniaBounds = boundsOfRegions(armeniaShapes);

let loadedKey = "";
let listRequest = 0;
let detailRequest = 0;
let lastBounds: MapBounds | null = null;

async function onBounds(bounds: MapBounds) {
  const key = boundsKey(bounds);
  if (key === loadedKey && error.value === "") {
    return;
  }

  lastBounds = bounds;
  loadedKey = key;
  const area = armeniaBounds ? overlapWithCountry(bounds, armeniaBounds) : null;
  if (!area) {
    loading.value = false;
    places.value = [];
    error.value = "";
    return;
  }

  const current = ++listRequest;
  loading.value = true;
  error.value = "";
  const result = await requestPlaces(config.public.apiBase, area);
  if (current !== listRequest) {
    return;
  }

  loading.value = false;
  if (!result.ok) {
    loadedKey = "";
    places.value = [];
    error.value = result.error;
    return;
  }

  places.value = placesInside(result.places, armeniaShapes);
}

function boundsOfRegions(shapes: readonly Geometry[]): MapBounds | null {
  const boxes = shapes.flatMap((shape) => {
    const bounds = boundsOfGeometry(shape);
    return bounds ? [bounds] : [];
  });
  const united = unionBounds(boxes);
  if (!united) {
    return null;
  }

  const [[west, south], [east, north]] = united;
  return { west, south, east, north };
}

async function onSelect(id: string) {
  selectedId.value = id;
  detail.value = null;
  detailError.value = "";
  detailLoading.value = true;
  const current = ++detailRequest;
  const result = await requestPlace(config.public.apiBase, id);
  if (current !== detailRequest) {
    return;
  }

  detailLoading.value = false;
  if (!result.ok) {
    detailError.value = result.error;
    return;
  }

  detail.value = result.place;
}

function closeDetail() {
  detailRequest += 1;
  selectedId.value = null;
  detail.value = null;
  detailError.value = "";
  detailLoading.value = false;
}

function retry() {
  if (!lastBounds) {
    return;
  }

  loadedKey = "";
  void onBounds(lastBounds);
}
</script>

<template>
  <main class="relative flex h-dvh w-full flex-col bg-white sm:block">
    <h1 class="sr-only">Places in Armenia</h1>
    <div class="relative min-h-0 w-full flex-1 sm:absolute sm:inset-0">
    <ArmeniaMap
      class="h-full w-full"
      :places="places"
      :selected-id="selectedId"
      @bounds="onBounds"
      @select="onSelect"
    />
    </div>
    <PlacePanel
      :places="places"
      :selected-id="selectedId"
      :detail="detail"
      :loading="loading"
      :detail-loading="detailLoading"
      :error="error"
      :detail-error="detailError"
      @select="onSelect"
      @close="closeDetail"
      @retry="retry"
    />
  </main>
</template>
