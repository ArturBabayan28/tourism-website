<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import type { Feature, FeatureCollection, GeoJsonProperties, Geometry } from "geojson";
import type { LngLatLike, Map as MapLibreMap, MapGeoJSONFeature, MapMouseEvent } from "maplibre-gl";
import regions from "~/assets/armenia-regions.json";
import lakeSevan from "~/assets/lake-sevan.json";
import {
  boundsOfGeometry,
  framePadding,
  unionBounds,
  viewPitch,
  zoomLimits,
  type FramePadding,
  type LngLatBounds,
} from "~/map/view-limits";

const initialPitch = viewPitch(typeof window === "undefined" ? 1280 : window.innerWidth);
const mapElement = ref<HTMLElement | null>(null);
const regionName = ref("");
let map: MapLibreMap | null = null;
let hoveredId: string | null = null;
let onResize: (() => void) | null = null;

const collection = regions as FeatureCollection<Geometry, GeoJsonProperties>;
const lake = lakeSevan as Feature<Geometry, GeoJsonProperties>;
const regionBounds = collection.features.flatMap((feature) => {
  const bounds = boundsOfGeometry(feature.geometry);
  return bounds ? [bounds] : [];
});
const countryBounds = unionBounds(regionBounds);

onMounted(async () => {
  try {
  await nextTick();
  if (!mapElement.value || !countryBounds) {
    return;
  }

  const maplibregl = await import("maplibre-gl");
  const worker = await import("maplibre-gl/dist/maplibre-gl-worker.mjs?url");
  maplibregl.setWorkerUrl(worker.default);
  const created = new maplibregl.Map({
    container: mapElement.value,
    style: mapStyle(collection, lake),
    pitch: initialPitch,
    bearing: 0,
    minPitch: initialPitch,
    maxPitch: initialPitch,
    attributionControl: false,
    dragPan: false,
    dragRotate: false,
    boxZoom: false,
    doubleClickZoom: false,
    keyboard: false,
    touchPitch: false,
    scrollZoom: { around: "center" },
    touchZoomRotate: { around: "center" },
    pitchWithRotate: false,
    fadeDuration: 0,
  });
  map = created;
  created.addControl(
    new maplibregl.NavigationControl({ showCompass: false, visualizePitch: false }),
    "top-left",
  );
  created.addControl(
    new maplibregl.AttributionControl({
      compact: true,
      customAttribution:
        'Regions © <a href="https://www.geoboundaries.org">geoBoundaries</a>, Wikimedia. Lake Sevan © Natural Earth',
    }),
    "bottom-right",
  );
  holdStill(created);
  created.on("load", () => frame(created, countryBounds, true));
  created.on("mousemove", (event) => showFeature(created, event));
  created.on("click", (event) => showFeature(created, event));
  created.on("mouseout", () => clearRegion(created));

  onResize = () => {
    created.resize();
    frame(created, countryBounds, false);
  };
  window.addEventListener("resize", onResize);
  } catch (error) {
    console.error(error);
  }
});

onBeforeUnmount(() => {
  if (onResize) {
    window.removeEventListener("resize", onResize);
  }
  map?.remove();
  map = null;
});

function frame(mapInstance: MapLibreMap, bounds: LngLatBounds, resetView: boolean) {
  const padding = framePadding(mapInstance.getContainer().clientWidth);
  const tilt = viewPitch(mapInstance.getContainer().clientWidth);
  const camera = mapInstance.cameraForBounds(bounds, { padding, pitch: tilt, bearing: 0 });
  const regionZooms = fittedZooms(mapInstance, regionBounds, padding, tilt);
  const limits = camera?.zoom == null ? null : zoomLimits(camera.zoom, regionZooms);
  if (!limits || !camera?.center) {
    return;
  }

  lockPitch(mapInstance, tilt);
  lockZoom(mapInstance, limits);
  moveToFrame(mapInstance, camera.center, limits, tilt, resetView);
}

function lockPitch(mapInstance: MapLibreMap, tilt: number) {
  if (tilt > mapInstance.getMaxPitch()) {
    mapInstance.setMaxPitch(tilt);
    mapInstance.setMinPitch(tilt);
    return;
  }

  mapInstance.setMinPitch(tilt);
  mapInstance.setMaxPitch(tilt);
}

function lockZoom(mapInstance: MapLibreMap, limits: { minZoom: number; maxZoom: number }) {
  if (limits.minZoom > mapInstance.getMaxZoom()) {
    mapInstance.setMaxZoom(limits.maxZoom);
    mapInstance.setMinZoom(limits.minZoom);
    return;
  }

  mapInstance.setMinZoom(limits.minZoom);
  mapInstance.setMaxZoom(limits.maxZoom);
}

function fittedZooms(
  mapInstance: MapLibreMap,
  boundsList: readonly LngLatBounds[],
  padding: FramePadding,
  tilt: number,
) {
  return boundsList.flatMap((bounds) => {
    const zoom = mapInstance.cameraForBounds(bounds, { padding, pitch: tilt, bearing: 0 })?.zoom;
    return zoom == null ? [] : [zoom];
  });
}

function moveToFrame(
  mapInstance: MapLibreMap,
  center: LngLatLike,
  limits: { minZoom: number; maxZoom: number },
  tilt: number,
  resetView: boolean,
) {
  if (resetView) {
    mapInstance.jumpTo({ center, zoom: limits.minZoom, pitch: tilt, bearing: 0 });
    return;
  }

  const zoom = Math.min(limits.maxZoom, Math.max(limits.minZoom, mapInstance.getZoom()));
  mapInstance.jumpTo({ zoom, pitch: tilt, bearing: 0 });
}

function holdStill(mapInstance: MapLibreMap) {
  mapInstance.dragPan.disable();
  mapInstance.boxZoom.disable();
  mapInstance.doubleClickZoom.disable();
  mapInstance.keyboard.disable();
  mapInstance.dragRotate.disable();
  mapInstance.touchPitch.disable();
  mapInstance.touchZoomRotate.disableRotation();
  mapInstance.scrollZoom.enable({ around: "center" });
  mapInstance.touchZoomRotate.enable({ around: "center" });
}

function showFeature(mapInstance: MapLibreMap, event: MapMouseEvent) {
  const feature = mapInstance.queryRenderedFeatures(event.point, {
    layers: ["sevan-fill", "regions-fill"],
  })[0];
  if (!feature) {
    clearRegion(mapInstance);
    return;
  }
  if (feature.layer.id === "sevan-fill") {
    nameLake(mapInstance);
    return;
  }

  nameRegion(mapInstance, feature);
}

function nameLake(mapInstance: MapLibreMap) {
  regionName.value = "Lake Sevan";
  mapInstance.getCanvas().style.cursor = "pointer";
  paintHover(mapInstance, null);
}

function nameRegion(mapInstance: MapLibreMap, feature: MapGeoJSONFeature) {
  const id = feature.properties?.shapeISO;
  const name = feature.properties?.shapeName;
  regionName.value = typeof name === "string" ? name : "";
  mapInstance.getCanvas().style.cursor = "pointer";
  if (typeof id === "string") {
    paintHover(mapInstance, id);
  }
}

function clearRegion(mapInstance: MapLibreMap) {
  regionName.value = "";
  mapInstance.getCanvas().style.cursor = "";
  paintHover(mapInstance, null);
}

function paintHover(mapInstance: MapLibreMap, id: string | null) {
  if (hoveredId) {
    mapInstance.setFeatureState({ source: "regions", id: hoveredId }, { hover: false });
  }
  hoveredId = id;
  if (hoveredId) {
    mapInstance.setFeatureState({ source: "regions", id: hoveredId }, { hover: true });
  }
}

function mapStyle(
  data: FeatureCollection<Geometry, GeoJsonProperties>,
  lakeShape: Feature<Geometry, GeoJsonProperties>,
) {
  return {
    version: 8 as const,
    sources: {
      regions: {
        type: "geojson" as const,
        data,
        promoteId: "shapeISO",
      },
      sevan: {
        type: "geojson" as const,
        data: lakeShape,
      },
    },
    layers: [
      {
        id: "background",
        type: "background" as const,
        paint: { "background-color": "#ffffff" },
      },
      {
        id: "regions-fill",
        type: "fill" as const,
        source: "regions",
        paint: {
          "fill-color": [
            "case",
            ["boolean", ["feature-state", "hover"], false],
            "#8EC5EA",
            ["match", ["get", "shapeISO"],
              "AM-AG", "#C8E7F8",
              "AM-AR", "#B5DCF4",
              "AM-AV", "#D0EBFA",
              "AM-GR", "#A9D4F0",
              "AM-KT", "#C0E3F7",
              "AM-LO", "#B7DFF6",
              "AM-SH", "#D4EEFB",
              "AM-SU", "#A3D0EE",
              "AM-TV", "#C4E6F8",
              "AM-VD", "#B0D8F2",
              "AM-ER", "#9ECAEA",
              "#B7DFF6",
            ],
          ],
          "fill-opacity": 1,
        },
      },
      {
        id: "regions-line",
        type: "line" as const,
        source: "regions",
        paint: {
          "line-color": "#7EBFEC",
          "line-width": 1.5,
        },
      },
      {
        id: "sevan-fill",
        type: "fill" as const,
        source: "sevan",
        paint: {
          "fill-color": "#C5C9CE",
          "fill-opacity": 1,
        },
      },
      {
        id: "sevan-line",
        type: "line" as const,
        source: "sevan",
        paint: {
          "line-color": "#8B929A",
          "line-width": 1.5,
        },
      },
    ],
  };
}
</script>

<template>
  <div class="relative h-full w-full bg-white">
    <div ref="mapElement" class="h-full w-full"></div>
    <p
      v-if="regionName"
      class="pointer-events-none absolute inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] text-center text-sm font-medium text-sky-900"
    >
      {{ regionName }}
    </p>
  </div>
</template>
