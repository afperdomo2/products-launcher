import { reactive, ref, type Ref, watch } from 'vue';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FiltersState<T extends Record<string, unknown>> {
  filters: T;
  activeFilters: Ref<number>;
}

export interface FiltersMethods<T extends Record<string, unknown>> {
  setFilter: (key: keyof T, value: T[keyof T]) => void;
  clearFilters: () => void;
  clearFilter: (key: keyof T) => void;
  hasActiveFilters: () => boolean;
}

export function useFilters<T extends Record<string, unknown>>(
  defaultFilters: T,
  onFilterChange?: (filters: T) => void,
) {
  const filters = reactive({ ...defaultFilters }) as T;
  const activeFiltersCount = ref(0);

  function countActiveFilters() {
    let count = 0;
    const defaultKeys = Object.keys(defaultFilters) as (keyof T)[];

    for (const key of defaultKeys) {
      const currentValue = filters[key];
      const defaultValue = defaultFilters[key];

      if (
        currentValue !== defaultValue &&
        currentValue !== '' &&
        currentValue !== null &&
        currentValue !== undefined
      ) {
        count++;
      }
    }

    activeFiltersCount.value = count;
  }

  function setFilter(key: keyof T, value: T[keyof T]) {
    (filters as Record<string, unknown>)[key as string] = value;
    countActiveFilters();

    if (onFilterChange) {
      onFilterChange({ ...filters });
    }
  }

  function clearFilter(key: keyof T) {
    const defaultValue = defaultFilters[key];
    (filters as Record<string, unknown>)[key as string] = defaultValue;
    countActiveFilters();

    if (onFilterChange) {
      onFilterChange({ ...filters });
    }
  }

  function clearFilters() {
    Object.keys(defaultFilters).forEach((key) => {
      const defaultValue = defaultFilters[key as keyof T];
      (filters as Record<string, unknown>)[key] = defaultValue;
    });
    countActiveFilters();

    if (onFilterChange) {
      onFilterChange({ ...filters });
    }
  }

  function hasActiveFilters(): boolean {
    return activeFiltersCount.value > 0;
  }

  watch(
    filters,
    () => {
      countActiveFilters();
    },
    { deep: true, immediate: true },
  );

  return {
    filters,
    activeFiltersCount,
    setFilter,
    clearFilters,
    clearFilter,
    hasActiveFilters,
  };
}
