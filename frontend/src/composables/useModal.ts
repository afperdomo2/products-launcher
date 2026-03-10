import { ref, type Ref } from 'vue';

export interface ModalState<T = unknown> {
  isOpen: Ref<boolean>;
  data: Ref<T | null>;
}

export interface ModalMethods<T = unknown> {
  open: (data?: T) => void;
  close: () => void;
  openWith: (data: T) => void;
  toggle: () => void;
}

export function useModal<T = unknown>() {
  const isOpen = ref(false);
  const data = ref<T | null>(null);

  function open(newData?: T) {
    isOpen.value = true;
    if (newData !== undefined) {
      data.value = newData;
    }
  }

  function close() {
    isOpen.value = false;
    data.value = null;
  }

  function openWith(newData: T) {
    data.value = newData;
    isOpen.value = true;
  }

  function toggle() {
    if (isOpen.value) {
      close();
    } else {
      open();
    }
  }

  return {
    isOpen,
    data,
    open,
    close,
    openWith,
    toggle,
  };
}
