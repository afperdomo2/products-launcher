<template>
  <span class="user-avatar" :class="`user-avatar--${size}`" aria-hidden="true">
    <img
      v-if="showImage"
      :src="avatarUrl ?? undefined"
      alt=""
      class="user-avatar__image"
      @error="imageFailed = true"
    />
    <span v-else class="user-avatar__initials">{{ initials }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    name?: string;
    email?: string;
    avatarUrl?: string | null;
    size?: 'sm' | 'md' | 'lg' | 'xl';
  }>(),
  {
    name: '',
    email: '',
    avatarUrl: null,
    size: 'md',
  },
);

const imageFailed = ref(false);

watch(
  () => props.avatarUrl,
  () => {
    imageFailed.value = false;
  },
);

const showImage = computed(
  () => Boolean(props.avatarUrl) && !imageFailed.value,
);

const initials = computed(() => {
  const name = props.name.trim();
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return (
      parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
    ).toUpperCase();
  }
  const email = props.email.trim();
  return email ? email.charAt(0).toUpperCase() : '?';
});
</script>

<style scoped>
.user-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 50%;
  background: #e2e8f0;
  color: #1a1a2e;
  font-weight: 700;
  letter-spacing: 0.02em;
  user-select: none;
}

.user-avatar__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-avatar--sm {
  width: 28px;
  height: 28px;
  font-size: 0.6875rem;
}

.user-avatar--md {
  width: 32px;
  height: 32px;
  font-size: 0.75rem;
}

.user-avatar--lg {
  width: 40px;
  height: 40px;
  font-size: 0.875rem;
}

.user-avatar--xl {
  width: 72px;
  height: 72px;
  font-size: 1.25rem;
}
</style>
