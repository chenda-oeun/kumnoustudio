<script setup lang="ts">
import {
  onBeforeUnmount,
  onMounted,
  ref,
} from "vue";
import { Check } from "@lucide/vue";
import PosterArt from "./PosterArt.vue";
import { newProject } from "../studio/model";
import type { PosterTemplate } from "../studio/templates";
const props = defineProps<{
  item: PosterTemplate;
  active: boolean;
  draft?: boolean;
}>();
const emit = defineEmits<{
  choose: [];
}>();
const card = ref<HTMLElement>(),
  visible = ref(props.item.index < 10);
const preview = newProject(props.item);
let observer:
  | IntersectionObserver
  | undefined;
onMounted(() => {
  if (!visible.value && card.value) {
    observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          visible.value = true;
          observer?.disconnect();
        }
      },
      { rootMargin: "170px" },
    );
    observer.observe(card.value);
  }
});
onBeforeUnmount(() =>
  observer?.disconnect(),
);
</script>
<template>
  <button
    ref="card"
    class="template-card"
    :class="{ chosen: active }"
    :aria-pressed="active"
    @click="emit('choose')"
  >
    <span
      class="template-art"
      :style="{
        background:
          item.palette.background,
      }"
    >
      <PosterArt
        v-if="visible"
        :project="preview"
        :prefix="'card-' + item.id"
        thumbnail
      />
      <span
        v-if="active"
        class="template-check"
        ><Check
      /></span>
    </span>
    <span class="template-name"
      >{{ item.name
      }}<small
        v-if="draft"
        class="template-draft"
        title="Saved draft"
        >Draft</small
      ></span
    >
  </button>
</template>
