<template>
  <button
    class="theme-toggle"
    @click="toggleTheme"
    :title="t('nav.themeToggle')"
    :aria-label="t('nav.themeToggle')"
  >
    <!-- Sun icon — shown in dark mode (clicking will switch to light) -->
    <svg
      v-if="isDark"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      class="theme-icon"
    >
      <circle cx="10" cy="10" r="4" stroke="currentColor" stroke-width="1.5"/>
      <path d="M10 2V4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M10 16V18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M2 10H4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M16 10H18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M4.22 4.22L5.64 5.64" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M14.36 14.36L15.78 15.78" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M15.78 4.22L14.36 5.64" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M5.64 14.36L4.22 15.78" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    </svg>

    <!-- Moon icon — shown in light mode (clicking will switch to dark) -->
    <svg
      v-else
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      class="theme-icon"
    >
      <path
        d="M17.5 11.5C16.5 14.5 13.5 17 10 17C6 17 3 14 3 10C3 6.5 5.5 3.5 8.5 2.5C7 4 6.5 6 7 8C7.5 10.5 9.5 12.5 12 13C14 13.5 16 13 17.5 11.5Z"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  </button>
</template>

<script setup>
import { useTheme } from '../composables/useTheme'
import { useI18n } from '../composables/useI18n'

const { isDark, toggleTheme } = useTheme()
const { t } = useI18n()
</script>

<style scoped>
.theme-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #64748b;
  flex-shrink: 0;
  margin-right: 0.75rem;
}

.theme-toggle:hover {
  background: #f8fafc;
  border-color: #cbd5e1;
  color: #0f172a;
}

.theme-icon {
  display: block;
}
</style>
