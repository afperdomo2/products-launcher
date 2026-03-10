import { ref, computed, type Ref } from 'vue';

export interface PaginationState {
  page: Ref<number>;
  limit: Ref<number>;
  totalRows: Ref<number>;
  totalPages: Ref<number>;
}

export interface PaginationMethods {
  changePage: (page: number) => void;
  nextPage: () => void;
  prevPage: () => void;
  reset: () => void;
}

export interface PaginationComputed {
  hasNextPage: boolean;
  hasPrevPage: boolean;
  paginationRange: number[];
}

export function usePagination(initialPage = 1, initialLimit = 10) {
  const page = ref(initialPage);
  const limit = ref(initialLimit);
  const totalRows = ref(0);
  const totalPages = ref(1);

  function changePage(newPage: number) {
    if (newPage >= 1 && newPage <= totalPages.value) {
      page.value = newPage;
    }
  }

  function nextPage() {
    changePage(page.value + 1);
  }

  function prevPage() {
    changePage(page.value - 1);
  }

  function reset() {
    page.value = 1;
  }

  function setMeta(meta: {
    page: number;
    total?: number;
    lastPage?: number;
    totalRows?: number;
    totalPages?: number;
  }) {
    page.value = meta.page;
    // Handle both old format (total, lastPage) and new format (totalRows, totalPages)
    totalRows.value = meta.totalRows ?? meta.total ?? 0;
    totalPages.value = meta.totalPages ?? meta.lastPage ?? 1;
  }

  const hasNextPage = computed(() => page.value < totalPages.value);
  const hasPrevPage = computed(() => page.value > 1);

  const paginationRange = computed(() => {
    const range: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, page.value - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages.value, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      range.push(i);
    }

    return range;
  });

  return {
    page,
    limit,
    totalRows,
    totalPages,
    changePage,
    nextPage,
    prevPage,
    reset,
    setMeta,
    hasNextPage,
    hasPrevPage,
    paginationRange,
  };
}
