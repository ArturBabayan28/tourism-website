<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { Feature, FeatureCollection, GeoJsonProperties, Geometry } from "geojson";
import type {
  GeoJSONSource,
  LngLatLike,
  Map as MapLibreMap,
  MapGeoJSONFeature,
  MapMouseEvent,
  StyleSpecification,
} from "maplibre-gl";
import type { PlaceSummary } from "@tourism/places";
import regions from "@tourism/armenia-regions";
import lakeSevan from "~/assets/lake-sevan.json";
import type { MapBounds } from "~/map/map-bounds";
import { placesFeatureCollection } from "~/map/place-points";
import {
  boundsOfGeometry,
  canPan,
  framePadding,
  offsetToStayInside,
  unionBounds,
  viewPitch,
  zoomLimits,
  type FramePadding,
  type LngLatBounds,
  type LngLatBox,
} from "~/map/view-limits";

const props = defineProps<{
  places: PlaceSummary[];
  selectedId: string | null;
}>();

const emit = defineEmits<{
  bounds: [bounds: MapBounds];
  select: [id: string];
}>();

const initialPitch = viewPitch(typeof window === "undefined" ? 1280 : window.innerWidth);
const mapElement = ref<HTMLElement | null>(null);
const label = ref("");
let map: MapLibreMap | null = null;
let hoveredId: string | null = null;
let paintedId: string | null = null;
let framed = false;
let measuring = false;
let clamping = false;
let homeView: LngLatBox | null = null;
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
        'Regions © <a href="https://www.geoboundaries.org">geoBoundaries</a>, Wikimedia. Lake Sevan © Natural Earth. Places © <a href="https://opentripmap.com">OpenTripMap</a> (ODbL)',
    }),
    "bottom-right",
  );
  holdStill(created);
  created.on("load", () => {
    framed = true;
    frame(created, countryBounds, true);
    replacePlaces(created);
    publishBounds(created);
  });
  created.on("moveend", () => {
    if (framed && !measuring) {
      publishBounds(created);
    }
  });
  created.on("zoom", () => syncPan(created));
  created.on("move", () => pullViewInside(created));
  created.on("mousemove", (event) => onPointerMove(created, event));
  created.on("click", (event) => onPointerClick(created, event));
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

watch(
  () => props.places,
  () => {
    if (map?.isStyleLoaded()) {
      replacePlaces(map);
    }
  },
);

watch(
  () => props.selectedId,
  (id) => {
    if (map?.isStyleLoaded()) {
      paintSelected(map, id);
    }
  },
);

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
  keepInsideHome(mapInstance, camera.center, limits.minZoom, tilt);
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

function keepInsideHome(
  mapInstance: MapLibreMap,
  center: LngLatLike,
  minZoom: number,
  tilt: number,
) {
  const home = boundsAt(mapInstance, center, minZoom, tilt);
  homeView = { west: home[0][0], south: home[0][1], east: home[1][0], north: home[1][1] };
  mapInstance.setMaxBounds(null);
  pullViewInside(mapInstance);
  syncPan(mapInstance);
}

function pullViewInside(mapInstance: MapLibreMap) {
  if (clamping || measuring || !homeView) {
    return;
  }

  clamping = true;
  stepInside(mapInstance, homeView, 0);
  clamping = false;
}

function stepInside(mapInstance: MapLibreMap, home: LngLatBox, attempt: number) {
  if (attempt >= 4) {
    return;
  }

  const box = mapInstance.getBounds();
  const offset = offsetToStayInside(
    { west: box.getWest(), south: box.getSouth(), east: box.getEast(), north: box.getNorth() },
    home,
  );
  if (offset.lng === 0 && offset.lat === 0) {
    return;
  }

  const center = mapInstance.getCenter();
  mapInstance.jumpTo({ center: [center.lng + offset.lng, center.lat + offset.lat] });
  stepInside(mapInstance, home, attempt + 1);
}

function boundsAt(
  mapInstance: MapLibreMap,
  center: LngLatLike,
  zoom: number,
  tilt: number,
): LngLatBounds {
  const saved = {
    center: mapInstance.getCenter(),
    zoom: mapInstance.getZoom(),
    pitch: mapInstance.getPitch(),
    bearing: mapInstance.getBearing(),
  };
  measuring = true;
  mapInstance.jumpTo({ center, zoom, pitch: tilt, bearing: 0 });
  const box = mapInstance.getBounds();
  mapInstance.jumpTo(saved);
  measuring = false;

  return [
    [box.getWest(), box.getSouth()],
    [box.getEast(), box.getNorth()],
  ];
}

function syncPan(mapInstance: MapLibreMap) {
  if (canPan(mapInstance.getZoom(), mapInstance.getMinZoom())) {
    mapInstance.dragPan.enable();
    return;
  }

  mapInstance.dragPan.disable();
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

function publishBounds(mapInstance: MapLibreMap) {
  const box = mapInstance.getBounds();
  emit("bounds", {
    west: box.getWest(),
    south: box.getSouth(),
    east: box.getEast(),
    north: box.getNorth(),
  });
}

function replacePlaces(mapInstance: MapLibreMap) {
  const source = mapInstance.getSource("places");
  if (source?.type !== "geojson") {
    return;
  }

  (source as GeoJSONSource).setData(placesFeatureCollection(props.places));
  paintedId = null;
  paintSelected(mapInstance, props.selectedId);
}

function paintSelected(mapInstance: MapLibreMap, id: string | null) {
  if (paintedId) {
    mapInstance.setFeatureState({ source: "places", id: paintedId }, { selected: false });
  }

  paintedId = id;
  if (!paintedId) {
    return;
  }

  mapInstance.setFeatureState({ source: "places", id: paintedId }, { selected: true });
}

function onPointerMove(mapInstance: MapLibreMap, event: MapMouseEvent) {
  const placeName = placeNameAt(mapInstance, event);
  if (placeName) {
    showPlaceLabel(mapInstance, placeName);
    return;
  }

  showFeature(mapInstance, event);
}

function onPointerClick(mapInstance: MapLibreMap, event: MapMouseEvent) {
  const placeId = placeIdAt(mapInstance, event);
  if (placeId) {
    emit("select", placeId);
    return;
  }

  showFeature(mapInstance, event);
}

function showPlaceLabel(mapInstance: MapLibreMap, name: string) {
  label.value = name;
  mapInstance.getCanvas().style.cursor = "pointer";
  paintHover(mapInstance, null);
}

function placeNameAt(mapInstance: MapLibreMap, event: MapMouseEvent): string | null {
  const name = placeFeature(mapInstance, event)?.properties?.name;
  return typeof name === "string" && name !== "" ? name : null;
}

function placeIdAt(mapInstance: MapLibreMap, event: MapMouseEvent): string | null {
  const id = placeFeature(mapInstance, event)?.properties?.id;
  return typeof id === "string" && id !== "" ? id : null;
}

function placeFeature(mapInstance: MapLibreMap, event: MapMouseEvent) {
  if (!mapInstance.getLayer("places-circle")) {
    return undefined;
  }

  return mapInstance.queryRenderedFeatures(event.point, { layers: ["places-circle"] })[0];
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
  label.value = "Lake Sevan";
  mapInstance.getCanvas().style.cursor = "pointer";
  paintHover(mapInstance, null);
}

function nameRegion(mapInstance: MapLibreMap, feature: MapGeoJSONFeature) {
  const id = feature.properties?.shapeISO;
  const name = feature.properties?.shapeName;
  label.value = typeof name === "string" ? name : "";
  mapInstance.getCanvas().style.cursor = "pointer";
  if (typeof id === "string") {
    paintHover(mapInstance, id);
  }
}

function clearRegion(mapInstance: MapLibreMap) {
  label.value = "";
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
): StyleSpecification {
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
      places: {
        type: "geojson" as const,
        data: placesFeatureCollection([]),
        promoteId: "id",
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
      {
        id: "places-circle",
        type: "circle" as const,
        source: "places",
        paint: {
          "circle-radius": ["case", ["boolean", ["feature-state", "selected"], false], 8, 5],
          "circle-color": ["case", ["boolean", ["feature-state", "selected"], false], "#075985", "#0F3A5F"],
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 1.5,
          "circle-pitch-alignment": "map",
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
      v-if="label"
      class="pointer-events-none absolute inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] px-16 text-center text-sm font-medium break-words text-sky-900"
    >
      {{ label }}
    </p>
  </div>
</template>
