import { ref, computed, watch } from 'vue'

// Module-singleton pattern (same as useI18n.js)
const getInitialTheme = () => {
  const saved = localStorage.getItem('app-theme')
  if (saved === 'light' || saved === 'dark') return saved
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark'
  }
  return 'light'
}

const currentTheme = ref(getInitialTheme())

// Apply class immediately at module load to avoid FOUC
if (currentTheme.value === 'dark') {
  document.documentElement.classList.add('dark')
} else {
  document.documentElement.classList.remove('dark')
}

// Keep class in sync with theme ref
watch(currentTheme, (theme) => {
  if (theme === 'dark') {
    document.documentElement.classList.add('dark')
  } else {
    document.documentElement.classList.remove('dark')
  }
  localStorage.setItem('app-theme', theme)
})

export function useTheme() {
  const isDark = computed(() => currentTheme.value === 'dark')

  const toggleTheme = () => {
    currentTheme.value = currentTheme.value === 'dark' ? 'light' : 'dark'
  }

  return {
    currentTheme,
    isDark,
    toggleTheme
  }
}
