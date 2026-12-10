<script setup lang="ts">
import { ref, watch } from "vue";
import type { PlaceDetail, PlaceSummary } from "@tourism/places";
import { kindLabel } from "~/map/kind-label";

const props = defineProps<{
  places: PlaceSummary[];
  selectedId: string | null;
  detail: PlaceDetail | null;
  loading: boolean;
  detailLoading: boolean;
  error: string;
  detailError: string;
}>();

defineEmits<{
  select: [id: string];
  close: [];
  retry: [];
}>();

const panel = ref<HTMLElement | null>(null);

watch(
  () => props.selectedId,
  () => {
    panel.value?.scrollTo({ top: 0 });
  },
);
</script>

<template>
  <aside
    ref="panel"
    class="z-10 flex h-[42dvh] w-full shrink-0 flex-col overflow-y-auto overscroll-y-contain border-t border-sky-200 bg-white px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-sky-950 max-sm:landscape:h-[34dvh] sm:absolute sm:top-3 sm:right-3 sm:h-auto sm:max-h-[min(40rem,calc(100%-6rem))] sm:w-80 sm:rounded-md sm:border sm:pb-3"
  >
    <h2 class="text-sm font-medium">Places</h2>
    <p v-if="loading" class="mt-2 text-sm" role="status">Loading places…</p>
    <p v-else-if="error" class="mt-2 text-sm" role="status">
      {{ error }}
      <button type="button" class="mt-2 block min-h-11 underline" @click="$emit('retry')">Try again</button>
    </p>
    <p v-else-if="places.length === 0" class="mt-2 text-sm">No places in this view.</p>
    <p v-else class="mt-2 text-xs text-sky-800">
      {{ places.length === 500 ? "Showing the first 500 places in this view." : `${places.length} places` }}
    </p>

    <article v-if="selectedId" class="mt-3 border-t border-sky-100 pt-3">
      <button type="button" class="min-h-11 text-base underline sm:min-h-0 sm:text-xs" @click="$emit('close')">
        Close
      </button>
      <p v-if="detailLoading" class="mt-2 text-sm" role="status">Loading place…</p>
      <p v-else-if="detailError" class="mt-2 text-sm" role="status">{{ detailError }}</p>
      <template v-else-if="detail">
        <img
          v-if="detail.imageUrl"
          :src="detail.imageUrl"
          :alt="detail.name"
          class="mt-2 max-h-40 w-full object-cover"
        />
        <h3 class="mt-2 text-base font-medium break-words sm:text-sm">{{ detail.name }}</h3>
        <p class="mt-1 text-base whitespace-pre-wrap break-words sm:text-sm">
          {{ detail.description ?? "No description is available for this place." }}
        </p>
        <a
          v-if="detail.wikipediaUrl"
          :href="detail.wikipediaUrl"
          class="mt-2 block text-sm underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          Wikipedia
        </a>
      </template>
    </article>

    <ul class="mt-3 flex flex-col gap-1" aria-label="Places in view">
      <li v-for="place in places" :key="place.id">
        <button
          type="button"
          class="min-h-11 w-full px-2 py-2 text-left active:bg-sky-50 sm:min-h-0 sm:py-1.5"
          :class="place.id === selectedId ? 'bg-sky-100' : 'bg-white'"
          :aria-current="place.id === selectedId ? 'true' : undefined"
          @click="$emit('select', place.id)"
        >
          <span class="block text-base font-medium break-words sm:text-sm">{{ place.name }}</span>
          <span v-if="kindLabel(place.kinds)" class="block text-xs text-sky-800">
            {{ kindLabel(place.kinds) }}
          </span>
        </button>
      </li>
    </ul>
    <p class="mt-3 text-xs text-sky-800">
      Places ©
      <a href="https://opentripmap.com" class="underline" target="_blank" rel="noopener noreferrer">OpenTripMap</a>
      (ODbL)
    </p>
  </aside>
</template>
