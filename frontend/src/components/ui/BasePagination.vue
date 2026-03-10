<template>
  <div class="base-pagination">
    <button
      class="base-pagination__btn base-pagination__btn--nav"
      :disabled="!hasPrev"
      @click="$emit('prev')"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M15 18l-6-6 6-6" />
      </svg>
      Anterior
    </button>

    <div class="base-pagination__pages">
      <button
        v-for="page in range"
        :key="page"
        class="base-pagination__btn base-pagination__btn--page"
        :class="{ 'base-pagination__btn--active': page === currentPage }"
        @click="$emit('page', page)"
      >
        {{ page }}
      </button>
    </div>

    <button
      class="base-pagination__btn base-pagination__btn--nav"
      :disabled="!hasNext"
      @click="$emit('next')"
    >
      Siguiente
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M9 18l6-6-6-6" />
      </svg>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  currentPage: number;
  lastPage: number;
  maxVisible?: number;
}>();

defineEmits<{
  prev: [];
  next: [];
  page: [page: number];
}>();

const hasPrev = computed(() => props.currentPage > 1);
const hasNext = computed(() => props.currentPage < props.lastPage);

const range = computed(() => {
  const pages: number[] = [];
  const maxVisible = props.maxVisible || 5;
  let start = Math.max(1, props.currentPage - Math.floor(maxVisible / 2));
  let end = Math.min(props.lastPage, start + maxVisible - 1);

  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1);
  }

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  return pages;
});
</script>

<style scoped>
.base-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 1rem 0;
}

.base-pagination__pages {
  display: flex;
  gap: 0.25rem;
}

.base-pagination__btn {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 0.875rem;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #fff;
  color: #475569;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}

.base-pagination__btn:hover:not(:disabled) {
  border-color: #1a1a2e;
  color: #1a1a2e;
}

.base-pagination__btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.base-pagination__btn--active {
  background: #1a1a2e;
  border-color: #1a1a2e;
  color: #fff;
}

.base-pagination__btn--active:hover:not(:disabled) {
  background: #16213e;
  border-color: #16213e;
  color: #fff;
}

.base-pagination__btn--nav {
  padding: 0.5rem 1rem;
}
</style>
