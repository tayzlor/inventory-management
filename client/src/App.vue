<template>
  <div class="app">
    <header class="top-nav">
      <div class="nav-container">
        <div class="logo">
          <h1>{{ t('nav.companyName') }}</h1>
          <span class="subtitle">{{ t('nav.subtitle') }}</span>
        </div>
        <nav class="nav-tabs">
          <router-link to="/" :class="{ active: $route.path === '/' }">
            {{ t('nav.overview') }}
          </router-link>
          <router-link to="/inventory" :class="{ active: $route.path === '/inventory' }">
            {{ t('nav.inventory') }}
          </router-link>
          <router-link to="/orders" :class="{ active: $route.path === '/orders' }">
            {{ t('nav.orders') }}
          </router-link>
          <router-link to="/spending" :class="{ active: $route.path === '/spending' }">
            {{ t('nav.finance') }}
          </router-link>
          <router-link to="/demand" :class="{ active: $route.path === '/demand' }">
            {{ t('nav.demandForecast') }}
          </router-link>
          <router-link to="/restocking" :class="{ active: $route.path === '/restocking' }">
            {{ t('nav.restocking') }}
          </router-link>
          <router-link to="/reports" :class="{ active: $route.path === '/reports' }">
            Reports
          </router-link>
        </nav>
        <ThemeToggle />
        <LanguageSwitcher />
        <ProfileMenu
          @show-profile-details="showProfileDetails = true"
          @show-tasks="showTasks = true"
        />
      </div>
    </header>
    <FilterBar />
    <main class="main-content">
      <router-view />
    </main>

    <ProfileDetailsModal
      :is-open="showProfileDetails"
      @close="showProfileDetails = false"
    />

    <TasksModal
      :is-open="showTasks"
      :tasks="tasks"
      @close="showTasks = false"
      @add-task="addTask"
      @delete-task="deleteTask"
      @toggle-task="toggleTask"
    />
  </div>
</template>

<script>
import { ref, onMounted, computed } from 'vue'
import { api } from './api'
import { useAuth } from './composables/useAuth'
import { useI18n } from './composables/useI18n'
import FilterBar from './components/FilterBar.vue'
import ProfileMenu from './components/ProfileMenu.vue'
import ProfileDetailsModal from './components/ProfileDetailsModal.vue'
import TasksModal from './components/TasksModal.vue'
import LanguageSwitcher from './components/LanguageSwitcher.vue'
import ThemeToggle from './components/ThemeToggle.vue'

export default {
  name: 'App',
  components: {
    FilterBar,
    ProfileMenu,
    ProfileDetailsModal,
    TasksModal,
    LanguageSwitcher,
    ThemeToggle
  },
  setup() {
    const { currentUser } = useAuth()
    const { t } = useI18n()
    const showProfileDetails = ref(false)
    const showTasks = ref(false)
    const apiTasks = ref([])

    // Merge mock tasks from currentUser with API tasks
    const tasks = computed(() => {
      return [...currentUser.value.tasks, ...apiTasks.value]
    })

    const loadTasks = async () => {
      try {
        apiTasks.value = await api.getTasks()
      } catch (err) {
        console.error('Failed to load tasks:', err)
      }
    }

    const addTask = async (taskData) => {
      try {
        const newTask = await api.createTask(taskData)
        // Add new task to the beginning of the array
        apiTasks.value.unshift(newTask)
      } catch (err) {
        console.error('Failed to add task:', err)
      }
    }

    const deleteTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const isMockTask = currentUser.value.tasks.some(t => t.id === taskId)

        if (isMockTask) {
          // Remove from mock tasks
          const index = currentUser.value.tasks.findIndex(t => t.id === taskId)
          if (index !== -1) {
            currentUser.value.tasks.splice(index, 1)
          }
        } else {
          // Remove from API tasks
          await api.deleteTask(taskId)
          apiTasks.value = apiTasks.value.filter(t => t.id !== taskId)
        }
      } catch (err) {
        console.error('Failed to delete task:', err)
      }
    }

    const toggleTask = async (taskId) => {
      try {
        // Check if it's a mock task (from currentUser)
        const mockTask = currentUser.value.tasks.find(t => t.id === taskId)

        if (mockTask) {
          // Toggle mock task status
          mockTask.status = mockTask.status === 'pending' ? 'completed' : 'pending'
        } else {
          // Toggle API task
          const updatedTask = await api.toggleTask(taskId)
          const index = apiTasks.value.findIndex(t => t.id === taskId)
          if (index !== -1) {
            apiTasks.value[index] = updatedTask
          }
        }
      } catch (err) {
        console.error('Failed to toggle task:', err)
      }
    }

    onMounted(loadTasks)

    return {
      t,
      showProfileDetails,
      showTasks,
      tasks,
      addTask,
      deleteTask,
      toggleTask
    }
  }
}
</script>

<style>
/* =====================================================
   CSS Custom Properties — Light palette (default)
   ===================================================== */
:root {
  --bg: #f8fafc;
  --surface: #ffffff;
  --surface-alt: #f8fafc;
  --surface-hover: #f1f5f9;
  --border: #e2e8f0;
  --border-muted: #f1f5f9;
  --text: #1e293b;
  --text-heading: #0f172a;
  --text-muted: #64748b;
  --text-secondary: #475569;
  --text-body: #334155;
}

/* =====================================================
   CSS Custom Properties — Dark palette override
   ===================================================== */
html.dark {
  --bg: #0f172a;
  --surface: #1e293b;
  --surface-alt: #162032;
  --surface-hover: #263549;
  --border: #334155;
  --border-muted: #1e293b;
  --text: #e2e8f0;
  --text-heading: #f1f5f9;
  --text-muted: #94a3b8;
  --text-secondary: #94a3b8;
  --text-body: #cbd5e1;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  background: var(--bg);
  color: var(--text);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.top-nav {
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.05);
  position: sticky;
  top: 0;
  z-index: 100;
}

.nav-container {
  max-width: 1600px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  padding: 0 2rem;
  height: 70px;
}

.nav-container > .nav-tabs {
  margin-left: auto;
  margin-right: 1rem;
}

.nav-container > .language-switcher {
  margin-right: 1rem;
}

.logo {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
}

.logo h1 {
  font-size: 1.375rem;
  font-weight: 700;
  color: var(--text-heading);
  letter-spacing: -0.025em;
}

.subtitle {
  font-size: 0.813rem;
  color: var(--text-muted);
  font-weight: 400;
  padding-left: 0.75rem;
  border-left: 1px solid var(--border);
}

.nav-tabs {
  display: flex;
  gap: 0.25rem;
}

.nav-tabs a {
  padding: 0.625rem 1.25rem;
  color: var(--text-muted);
  text-decoration: none;
  font-weight: 500;
  font-size: 0.938rem;
  border-radius: 6px;
  transition: all 0.2s ease;
  position: relative;
}

.nav-tabs a:hover {
  color: var(--text-heading);
  background: var(--surface-hover);
}

.nav-tabs a.active {
  color: #2563eb;
  background: #eff6ff;
}

html.dark .nav-tabs a.active {
  background: #1e3a5f;
}

.nav-tabs a.active::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  right: 0;
  height: 2px;
  background: #2563eb;
}

.main-content {
  flex: 1;
  max-width: 1600px;
  width: 100%;
  margin: 0 auto;
  padding: 1.5rem 2rem;
}

.page-header {
  margin-bottom: 1.5rem;
}

.page-header h2 {
  font-size: 1.875rem;
  font-weight: 700;
  color: var(--text-heading);
  margin-bottom: 0.375rem;
  letter-spacing: -0.025em;
}

.page-header p {
  color: var(--text-muted);
  font-size: 0.938rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.25rem;
  margin-bottom: 1.5rem;
}

.stat-card {
  background: var(--surface);
  padding: 1.25rem;
  border-radius: 10px;
  border: 1px solid var(--border);
  transition: all 0.2s ease;
}

.stat-card:hover {
  border-color: var(--text-secondary);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.stat-label {
  color: var(--text-muted);
  font-size: 0.875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 0.625rem;
}

.stat-value {
  font-size: 2.25rem;
  font-weight: 700;
  color: var(--text-heading);
  letter-spacing: -0.025em;
}

.stat-card.warning .stat-value {
  color: #ea580c;
}

.stat-card.success .stat-value {
  color: #059669;
}

.stat-card.danger .stat-value {
  color: #dc2626;
}

.stat-card.info .stat-value {
  color: #2563eb;
}

.card {
  background: var(--surface);
  border-radius: 10px;
  padding: 1.25rem;
  border: 1px solid var(--border);
  margin-bottom: 1.25rem;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  padding-bottom: 0.875rem;
  border-bottom: 1px solid var(--border);
}

.card-title {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--text-heading);
  letter-spacing: -0.025em;
}

.table-container {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

thead {
  background: var(--surface-alt);
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}

th {
  text-align: left;
  padding: 0.5rem 0.75rem;
  font-weight: 600;
  color: var(--text-secondary);
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

td {
  padding: 0.5rem 0.75rem;
  border-top: 1px solid var(--border-muted);
  color: var(--text-body);
  font-size: 0.875rem;
}

tbody tr {
  transition: background-color 0.15s ease;
}

tbody tr:hover {
  background: var(--surface-alt);
}

.badge {
  display: inline-block;
  padding: 0.313rem 0.75rem;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.025em;
}

.badge.success {
  background: #d1fae5;
  color: #065f46;
}

.badge.warning {
  background: #fed7aa;
  color: #92400e;
}

.badge.danger {
  background: #fecaca;
  color: #991b1b;
}

.badge.info {
  background: #dbeafe;
  color: #1e40af;
}

.badge.increasing {
  background: #d1fae5;
  color: #065f46;
}

.badge.decreasing {
  background: #fecaca;
  color: #991b1b;
}

.badge.stable {
  background: #e0e7ff;
  color: #3730a3;
}

.badge.high {
  background: #fecaca;
  color: #991b1b;
}

.badge.medium {
  background: #fed7aa;
  color: #92400e;
}

.badge.low {
  background: #dbeafe;
  color: #1e40af;
}

html.dark .badge.success { background: #064e3b; color: #6ee7b7; }
html.dark .badge.warning { background: #451a03; color: #fcd34d; }
html.dark .badge.danger  { background: #450a0a; color: #fca5a5; }
html.dark .badge.info    { background: #1e3a5f; color: #93c5fd; }
html.dark .badge.increasing { background: #064e3b; color: #6ee7b7; }
html.dark .badge.decreasing { background: #450a0a; color: #fca5a5; }
html.dark .badge.stable  { background: #1e1b4b; color: #a5b4fc; }
html.dark .badge.high    { background: #450a0a; color: #fca5a5; }
html.dark .badge.medium  { background: #451a03; color: #fcd34d; }
html.dark .badge.low     { background: #1e3a5f; color: #93c5fd; }

.loading {
  text-align: center;
  padding: 3rem;
  color: var(--text-muted);
  font-size: 0.938rem;
}

.error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
  padding: 1rem;
  border-radius: 8px;
  margin: 1rem 0;
  font-size: 0.938rem;
}

html.dark .error {
  background: #450a0a;
  border-color: #7f1d1d;
  color: #fca5a5;
}

/* =====================================================
   Dark mode overrides for scoped component styles
   ===================================================== */

/* FilterBar */
html.dark .filters-bar {
  background: var(--surface-alt);
  border-bottom-color: var(--border);
}

html.dark .filter-group label {
  color: var(--text-muted);
}

html.dark .filter-select {
  background: var(--surface);
  color: var(--text-heading);
  border-color: var(--border);
}

html.dark .filter-select:hover {
  border-color: #64748b;
}

html.dark .reset-filters-btn {
  background: var(--surface);
  border-color: var(--border);
  color: var(--text-muted);
}

html.dark .reset-filters-btn:hover:not(:disabled) {
  background: var(--surface-hover);
  border-color: #64748b;
  color: var(--text-heading);
}

/* LanguageSwitcher */
html.dark .language-button {
  background: var(--surface);
  border-color: var(--border);
  color: var(--text-body);
}

html.dark .language-button:hover {
  background: var(--surface-hover);
  border-color: #64748b;
}

html.dark .language-button .globe-icon,
html.dark .language-button .chevron {
  color: var(--text-muted);
}

html.dark .language-button:hover .globe-icon,
html.dark .language-button:hover .chevron {
  color: var(--text-heading);
}

html.dark .dropdown-menu {
  background: var(--surface);
  border-color: var(--border);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4);
}

html.dark .dropdown-item {
  color: var(--text-body);
}

html.dark .dropdown-item:hover {
  background: var(--surface-hover);
}

html.dark .dropdown-item.active {
  background: #1e3a5f;
  color: #93c5fd;
}

/* ThemeToggle */
html.dark .theme-toggle {
  background: var(--surface);
  border-color: var(--border);
  color: var(--text-muted);
}

html.dark .theme-toggle:hover {
  background: var(--surface-hover);
  border-color: #64748b;
  color: var(--text-heading);
}

/* ProfileMenu */
html.dark .profile-button {
  background: var(--surface);
  border-color: var(--border);
}

html.dark .profile-button:hover {
  background: var(--surface-hover);
  border-color: #64748b;
}

html.dark .profile-name {
  color: var(--text-heading);
}

html.dark .profile-menu .dropdown-menu {
  background: var(--surface);
  border-color: var(--border);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4);
}

html.dark .dropdown-header {
  background: var(--surface-alt);
}

html.dark .user-name {
  color: var(--text-heading);
}

html.dark .user-email {
  color: var(--text-muted);
}

html.dark .dropdown-divider {
  background: var(--border);
}

html.dark .profile-menu .dropdown-item {
  color: var(--text-body);
}

html.dark .profile-menu .dropdown-item:hover {
  background: var(--surface-hover);
}

html.dark .profile-menu .dropdown-item svg {
  color: var(--text-muted);
}

html.dark .dropdown-item.logout:hover {
  background: #450a0a;
}

/* Modals (ProfileDetailsModal, TasksModal, InventoryDetailModal, etc.) */
html.dark .modal-overlay {
  background: rgba(0, 0, 0, 0.7);
}

html.dark .modal-content,
html.dark .modal {
  background: var(--surface);
  border-color: var(--border);
}

html.dark .modal-header {
  border-bottom-color: var(--border);
  background: var(--surface-alt);
}

html.dark .modal-header h2,
html.dark .modal-header h3 {
  color: var(--text-heading);
}

html.dark .modal-close-btn,
html.dark .close-btn {
  color: var(--text-muted);
}

html.dark .modal-close-btn:hover,
html.dark .close-btn:hover {
  background: var(--surface-hover);
  color: var(--text-heading);
}

html.dark .modal-footer {
  border-top-color: var(--border);
  background: var(--surface-alt);
}

html.dark .modal-footer .btn-secondary,
html.dark .close-button {
  background: var(--surface-hover);
  border-color: var(--border);
  color: var(--text-body);
}

html.dark .modal-footer .btn-secondary:hover,
html.dark .close-button:hover {
  background: var(--border);
}

html.dark .detail-label,
html.dark .info-label {
  color: var(--text-muted);
}

html.dark .detail-value,
html.dark .info-value {
  color: var(--text-heading);
}

html.dark .section-divider {
  border-color: var(--border);
}

/* Dashboard specific */
html.dark .progress-bar-track {
  background: var(--border);
}

html.dark .chart-y-label,
html.dark .chart-x-label {
  fill: var(--text-muted);
}

html.dark .kpi-card {
  background: var(--surface);
  border-color: var(--border);
}

html.dark .kpi-value {
  color: var(--text-heading);
}

html.dark .kpi-label {
  color: var(--text-muted);
}

html.dark .shortage-row:hover {
  background: var(--surface-hover) !important;
}

html.dark .top-product-row:hover {
  background: var(--surface-hover) !important;
}

/* Inventory view */
html.dark .search-input {
  background: var(--surface);
  border-color: var(--border);
  color: var(--text-heading);
}

html.dark .search-input:focus {
  border-color: #3b82f6;
  background: var(--surface);
}

html.dark .search-input::placeholder {
  color: var(--text-muted);
}

html.dark .search-clear-btn {
  color: var(--text-muted);
}

html.dark .inventory-row:hover {
  background: var(--surface-hover) !important;
}

/* Orders view */
html.dark .order-row:hover {
  background: var(--surface-hover) !important;
}

html.dark .order-items-list {
  background: var(--surface-alt);
  border-color: var(--border);
}

html.dark .order-item-entry {
  border-bottom-color: var(--border-muted);
  color: var(--text-body);
}

html.dark .order-sku {
  color: var(--text-muted);
}

html.dark .expand-btn {
  color: var(--text-secondary);
  background: var(--surface-hover);
}

/* Spending / Finance view */
html.dark .chart-area {
  background: var(--surface-alt);
}

html.dark .chart-grid-line {
  stroke: var(--border);
}

html.dark .legend-label {
  color: var(--text-muted);
}

html.dark .transaction-row:hover {
  background: var(--surface-hover) !important;
}

html.dark .category-bar-bg {
  background: var(--surface-hover);
}

html.dark .spending-amount {
  color: var(--text-heading);
}

html.dark .spending-percent {
  color: var(--text-muted);
}

/* Demand Forecast view */
html.dark .forecast-card {
  background: var(--surface);
  border-color: var(--border);
}

html.dark .forecast-row:hover {
  background: var(--surface-hover);
}

/* Restocking view */
html.dark .restock-row:hover {
  background: var(--surface-hover) !important;
}

html.dark .restock-row.selected {
  background: #1e3a5f !important;
  border-left-color: #3b82f6;
}

html.dark .restock-detail-panel {
  background: var(--surface-alt);
  border-color: var(--border);
}

html.dark .restock-section-title {
  color: var(--text-heading);
}

html.dark .restock-label {
  color: var(--text-muted);
}

html.dark .restock-value {
  color: var(--text-heading);
}

html.dark .progress-track {
  background: var(--border);
}

html.dark .restock-actions .btn-primary {
  background: #2563eb;
}

html.dark .restock-actions .btn-secondary {
  background: var(--surface-hover);
  border-color: var(--border);
  color: var(--text-body);
}

/* Reports view — scoped .card override */
html.dark .reports .card {
  background: var(--surface);
  border-color: var(--border);
}

html.dark .reports .card-title {
  color: var(--text-heading);
}

html.dark .reports .reports-table th {
  background: var(--surface-alt);
  color: var(--text-secondary);
  border-bottom-color: var(--border);
}

html.dark .reports .reports-table td {
  border-bottom-color: var(--border-muted);
  color: var(--text-body);
}

html.dark .reports .reports-table tr:hover td {
  background: var(--surface-hover);
}

html.dark .report-card {
  background: var(--surface);
  border-color: var(--border);
}

html.dark .report-header {
  background: var(--surface-alt);
  border-bottom-color: var(--border);
}

html.dark .report-title {
  color: var(--text-heading);
}

html.dark .report-legend-item {
  color: var(--text-muted);
}

html.dark .report-bar-bg {
  background: var(--surface-hover);
}

html.dark .report-metric-value {
  color: var(--text-heading);
}

html.dark .report-metric-label {
  color: var(--text-muted);
}

/* Dashboard — inventory bar container */
html.dark .h-bar-container {
  background: var(--surface-hover);
}

html.dark .h-bar-label {
  color: var(--text-secondary);
}

/* Demand Forecast — trend summary cards */
html.dark .trend-card {
  background: var(--surface);
  border-color: var(--border);
}

html.dark .trend-header {
  border-bottom-color: var(--border-muted);
}

html.dark .trend-count {
  color: var(--text-heading);
}

html.dark .trend-label {
  color: var(--text-muted);
}

html.dark .trend-items-list .item-name {
  color: var(--text-body);
}

html.dark .trend-item {
  background: var(--surface-hover);
}

html.dark .trend-item:hover {
  background: var(--border);
}

html.dark .item-name {
  color: var(--text-body);
}

html.dark .trend-count {
  color: var(--text-heading);
}

html.dark .trend-label {
  color: var(--text-muted);
}

html.dark .trend-header {
  border-bottom-color: var(--border-muted);
}

html.dark .forecast-row:hover td {
  background: var(--surface-hover);
}

/* Reports table rows */
html.dark .reports-table tbody tr:hover {
  background: var(--surface-hover);
}

/* General interactive dark overrides */
html.dark select {
  color-scheme: dark;
}

html.dark input,
html.dark select,
html.dark textarea {
  background: var(--surface);
  border-color: var(--border);
  color: var(--text-heading);
}

html.dark input::placeholder,
html.dark textarea::placeholder {
  color: var(--text-muted);
}

/* ==========================================================
   Dashboard — Order Health card specific fixes
   ========================================================== */

/* SVG donut center text */
html.dark .donut-center-value {
  fill: var(--text-heading);
}

html.dark .donut-center-label {
  fill: var(--text-muted);
}

/* Right-column stat values */
html.dark .health-metric-value {
  color: var(--text-heading);
}

/* Legend text */
html.dark .legend-item-compact {
  color: var(--text-secondary);
}

/* KPI section labels / goals */
html.dark .kpi-goal {
  color: var(--text-muted);
}

html.dark .section-title {
  color: var(--text-secondary);
}

/* Clickable row hover in dark mode */
html.dark .clickable-row:hover {
  background: var(--surface-hover) !important;
}

/* Task text */
html.dark .task-text {
  color: var(--text-body);
}

/* ==========================================================
   Inventory view — scoped class fixes
   ========================================================== */

html.dark .inventory .card-title {
  color: var(--text-heading);
}

html.dark .inventory .card-header {
  border-bottom-color: var(--border);
}

/* ==========================================================
   Orders view — scoped class fixes
   ========================================================== */

/* Items dropdown popup */
html.dark .items-dropdown {
  background: var(--surface);
  border-color: var(--border);
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.4);
}

html.dark .item-entry {
  border-bottom-color: var(--border-muted);
}

html.dark .item-name {
  color: var(--text-heading);
}

html.dark .item-meta {
  color: var(--text-muted);
}

/* Submitted orders section */
html.dark .submitted-row {
  border-bottom-color: var(--border-muted);
}

html.dark .submitted-row:hover {
  background: var(--surface-hover);
}

html.dark .submitted-value {
  color: var(--text-body);
}

html.dark .submitted-value--bold {
  color: var(--text-heading);
}

html.dark .mono {
  color: var(--text-heading);
}

html.dark .count-badge {
  background: var(--surface-hover);
  color: var(--text-secondary);
}

html.dark .pill-warehouse {
  background: var(--surface-hover);
  color: var(--text-secondary);
}

html.dark .empty-text {
  color: var(--text-muted);
}

html.dark .empty-sub {
  color: var(--text-muted);
}

/* ==========================================================
   Spending / Finance view — scoped class fixes
   ========================================================== */

html.dark .legend-item {
  color: var(--text-muted);
}

/* Revenue-color dot — swap from near-black to visible light */
html.dark .legend-dot.revenue-color {
  background: var(--text-body);
}

html.dark .revenue-bar {
  background: var(--text-body);
}

html.dark .category-name {
  color: var(--text-heading);
}

html.dark .y-axis {
  color: var(--text-muted);
  border-right-color: var(--border);
}

html.dark .bar-label {
  color: var(--text-muted);
}

html.dark .transaction-description {
  color: var(--text-heading);
}

html.dark .transaction-amount {
  color: var(--text-heading);
}

html.dark .transaction-vendor {
  color: var(--text-muted);
}

html.dark .transaction-date {
  color: var(--text-muted);
}

html.dark .transaction-id {
  color: var(--text-muted);
}

html.dark .transactions-table thead {
  background: var(--surface-alt);
}

html.dark .transactions-table th {
  color: var(--text-secondary);
  border-bottom-color: var(--border);
}

html.dark .transactions-table td {
  border-bottom-color: var(--border-muted);
}

html.dark .transactions-table tbody tr:hover {
  background: var(--surface-hover) !important;
}

html.dark .stat-meta {
  color: var(--text-muted);
}

html.dark .category-bar-container {
  background: var(--surface-hover);
}

html.dark .percentage {
  color: var(--text-muted);
}

/* ==========================================================
   Demand Forecast view — scoped class fixes
   ========================================================== */

html.dark .trend-card {
  background: var(--surface);
  border-color: var(--border);
}

/* Override left-border accent — keep the existing accent colors */
html.dark .increasing-card {
  border-left-color: #10b981;
}

html.dark .stable-card {
  border-left-color: #3b82f6;
}

html.dark .decreasing-card {
  border-left-color: #ef4444;
}

html.dark .trend-header {
  border-bottom-color: var(--border-muted);
}

html.dark .trend-count {
  color: var(--text-heading);
}

html.dark .trend-label {
  color: var(--text-muted);
}

html.dark .trend-item {
  background: var(--surface-hover);
}

html.dark .trend-item:hover {
  background: var(--border);
}

html.dark .demand .item-name {
  color: var(--text-body);
}

html.dark .more-items {
  color: var(--text-muted);
}

/* Demand icon backgrounds — keep legible on dark */
html.dark .increasing-card .trend-icon {
  background: #064e3b;
  color: #6ee7b7;
}

html.dark .stable-card .trend-icon {
  background: #1e3a5f;
  color: #93c5fd;
}

html.dark .decreasing-card .trend-icon {
  background: #450a0a;
  color: #fca5a5;
}

/* ==========================================================
   Restocking view — scoped class fixes
   ========================================================== */

html.dark .budget-display {
  color: var(--text-heading);
}

html.dark .col-sku {
  color: var(--text-heading);
}

html.dark .col-name {
  color: var(--text-heading);
}

html.dark .col-total {
  color: var(--text-heading);
}

html.dark .row-selected {
  background: #1a2f4a !important;
  border-left-color: #3b82f6;
}

html.dark .stat-of {
  color: var(--text-muted);
}

html.dark .budget-slider {
  background: var(--border);
}

html.dark .slider-bound {
  color: var(--text-muted);
}

html.dark .footer-summary {
  color: var(--text-secondary);
}

html.dark .footer-separator {
  color: var(--border);
}

html.dark .action-footer {
  border-top-color: var(--border);
}

html.dark .pill-trend--stable {
  background: var(--surface-hover);
  color: var(--text-secondary);
}

html.dark .pill-trend--increasing {
  background: #064e3b;
  color: #6ee7b7;
}

html.dark .pill-trend--decreasing {
  background: #450a0a;
  color: #fca5a5;
}

html.dark .status-check {
  background: #1e3a5f;
  color: #93c5fd;
}

html.dark .banner-success {
  background: #064e3b;
  color: #6ee7b7;
  border-color: #065f46;
}

html.dark .banner-error {
  background: #450a0a;
  color: #fca5a5;
  border-color: #7f1d1d;
}

/* ==========================================================
   Reports view — scoped class fixes
   ========================================================== */

/* Reports uses its own .card class (scoped), App.vue already has
   html.dark .reports .card but we also need the stat-card */
html.dark .reports .stat-card {
  background: var(--surface);
  border-left-color: #3b82f6;
}

html.dark .reports .stat-value {
  color: var(--text-heading);
}

html.dark .reports .stat-label {
  color: var(--text-muted);
}

html.dark .reports .bar-label {
  color: var(--text-muted);
}

html.dark .reports .loading {
  color: var(--text-muted);
}

html.dark .reports .reports-table td {
  color: var(--text-body);
}

/* ==========================================================
   Modal containers — shared across all modal components
   ========================================================== */

html.dark .modal-container {
  background: var(--surface);
  border: 1px solid var(--border);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
}

html.dark .modal-header {
  border-bottom-color: var(--border);
  background: var(--surface-alt);
}

html.dark .modal-title {
  color: var(--text-heading);
}

html.dark .modal-footer {
  border-top-color: var(--border);
  background: var(--surface-alt);
}

html.dark .btn-secondary {
  background: var(--surface-hover);
  border-color: var(--border);
  color: var(--text-body);
}

html.dark .btn-secondary:hover {
  background: var(--border);
}

html.dark .close-button {
  color: var(--text-muted);
}

html.dark .close-button:hover {
  background: var(--surface-hover);
  color: var(--text-heading);
}

/* Modal info grids */
html.dark .info-label {
  color: var(--text-muted);
}

html.dark .info-value {
  color: var(--text-heading);
}

/* ProductDetailModal */
html.dark .product-header,
html.dark .shortage-header,
html.dark .item-header {
  border-bottom-color: var(--border);
}

html.dark .product-name,
html.dark .item-name {
  color: var(--text-heading);
}

html.dark .product-sku,
html.dark .item-sku {
  color: var(--text-muted);
}

html.dark .stock-badge.success { background: #064e3b; color: #6ee7b7; }
html.dark .stock-badge.warning { background: #451a03; color: #fcd34d; }
html.dark .stock-badge.danger  { background: #450a0a; color: #fca5a5; }

/* BacklogDetailModal */
html.dark .priority-badge.high   { background: #450a0a; color: #fca5a5; }
html.dark .priority-badge.medium { background: #451a03; color: #fcd34d; }
html.dark .priority-badge.low    { background: #1e3a5f; color: #93c5fd; }

html.dark .summary-card.danger {
  border-color: #7f1d1d;
  background: #450a0a;
}

html.dark .summary-card.warning {
  border-color: #78350f;
  background: #451a03;
}

html.dark .summary-value {
  color: var(--text-heading);
}

html.dark .summary-card.danger .summary-value {
  color: #fca5a5;
}

html.dark .summary-card.warning .summary-value {
  color: #fcd34d;
}

html.dark .summary-label {
  color: var(--text-muted);
}

html.dark .summary-subtitle {
  color: var(--text-muted);
}

/* InventoryDetailModal */
html.dark .summary-card.primary {
  border-color: #1e3a5f;
  background: #162032;
}

html.dark .summary-card.primary .summary-value {
  color: var(--text-heading);
}

html.dark .summary-card.success-card {
  border-color: #064e3b;
  background: #052e16;
}

html.dark .summary-card.success-card .summary-value {
  color: #6ee7b7;
}

html.dark .summary-card.warning-card {
  border-color: #78350f;
  background: #451a03;
}

html.dark .summary-card.warning-card .summary-value {
  color: #fcd34d;
}

html.dark .summary-card.danger-card {
  border-color: #7f1d1d;
  background: #450a0a;
}

html.dark .summary-card.danger-card .summary-value {
  color: #fca5a5;
}

/* CostDetailModal */
html.dark .cost-item.procurement {
  border-color: #1e3a5f;
  background: #162032;
}

html.dark .cost-item.operational {
  border-color: #2e1065;
  background: #1e1b4b;
}

html.dark .cost-item.labor {
  border-color: #064e3b;
  background: #052e16;
}

html.dark .cost-item.overhead {
  border-color: #78350f;
  background: #451a03;
}

html.dark .cost-name {
  color: var(--text-heading);
}

html.dark .cost-amount {
  color: var(--text-heading);
}

html.dark .cost-percentage {
  color: var(--text-muted);
}
</style>
