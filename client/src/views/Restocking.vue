<template>
  <div class="restocking">
    <div class="page-header">
      <h2>Restocking</h2>
      <p>Recommend purchase orders within a budget.</p>
    </div>

    <!-- Success banner -->
    <div v-if="successMessage" class="banner banner-success">
      {{ successMessage }}
      <router-link to="/orders" class="banner-link">View in Orders</router-link>
      <button class="banner-dismiss" @click="successMessage = null">x</button>
    </div>

    <!-- Error banner -->
    <div v-if="errorMessage" class="banner banner-error">
      {{ errorMessage }}
      <button class="banner-dismiss" @click="errorMessage = null">x</button>
    </div>

    <div v-if="loading" class="loading">Loading...</div>
    <div v-else-if="loadError" class="error">{{ loadError }}</div>
    <div v-else>
      <!-- KPI tiles -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Budget</div>
          <div class="stat-value">{{ formatCurrency(budget) }}</div>
        </div>
        <div class="stat-card info">
          <div class="stat-label">Items Selected</div>
          <div class="stat-value">{{ selectedItems.length }} <span class="stat-of">of {{ recommendations.length }}</span></div>
        </div>
        <div class="stat-card" :class="totalCost > budget ? 'danger' : 'success'">
          <div class="stat-label">Total Cost</div>
          <div class="stat-value">{{ formatCurrency(totalCost) }}</div>
          <div class="stat-meta">{{ budgetPercent }}% of budget</div>
        </div>
      </div>

      <!-- Budget slider card -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Budget</h3>
          <span class="budget-display">{{ formatCurrency(budget) }}</span>
        </div>
        <div class="slider-container">
          <span class="slider-bound">{{ formatCurrency(0) }}</span>
          <input
            type="range"
            class="budget-slider"
            v-model.number="budget"
            min="0"
            max="100000"
            step="500"
          />
          <span class="slider-bound">{{ formatCurrency(100000) }}</span>
        </div>
      </div>

      <!-- Recommendations card -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Recommended Items</h3>
          <span class="count-badge">{{ recommendations.length }} candidates</span>
        </div>

        <div v-if="recommendations.length === 0" class="empty-state">
          <p class="empty-text">No restock candidates available.</p>
          <p class="empty-sub">Try adjusting the warehouse filter or check demand forecasts.</p>
        </div>

        <div v-else class="table-container">
          <table class="restock-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Name</th>
                <th>Warehouse</th>
                <th>Trend</th>
                <th class="text-right">Forecast Qty</th>
                <th class="text-right">Unit Cost</th>
                <th class="text-right">Line Total</th>
                <th class="text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in recommendations"
                :key="item.item_sku"
                :class="['restock-row', { 'row-selected': item.selected, 'row-over-budget': !item.selected }]"
              >
                <td class="col-sku">{{ item.item_sku }}</td>
                <td class="col-name">{{ item.item_name }}</td>
                <td>
                  <span class="pill pill-warehouse">{{ item.warehouse }}</span>
                </td>
                <td>
                  <span :class="['pill', 'pill-trend', 'pill-trend--' + item.trend]">
                    {{ item.trend.toUpperCase() }}
                  </span>
                </td>
                <td class="text-right">{{ item.restock_qty }}</td>
                <td class="text-right">{{ formatCurrency(item.unit_cost) }}</td>
                <td class="text-right col-total">{{ formatCurrency(item.line_cost) }}</td>
                <td class="text-center">
                  <span v-if="item.selected" class="status-check">Selected</span>
                  <span v-else class="badge danger">Over budget</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Action footer -->
      <div class="action-footer">
        <div class="footer-summary">
          <span>{{ selectedItems.length }} item(s) selected</span>
          <span class="footer-separator">|</span>
          <span>Total: <strong>{{ formatCurrency(totalCost) }}</strong></span>
        </div>
        <button
          class="po-button create"
          :disabled="selectedItems.length === 0 || submitting"
          @click="placeOrders"
        >
          {{ submitting ? 'Submitting...' : 'Place Order' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, watch, onMounted } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { useAuth } from '../composables/useAuth'
import { formatCurrency as formatCurrencyUtil } from '../utils/currency'

export default {
  name: 'Restocking',
  setup() {
    const { currentCurrency } = useI18n()
    const { currentUser } = useAuth()
    const { selectedLocation, getCurrentFilters } = useFilters()

    const loading = ref(false)
    const loadError = ref(null)
    const submitting = ref(false)
    const successMessage = ref(null)
    const errorMessage = ref(null)

    const forecasts = ref([])
    const inventoryItems = ref([])
    const budget = ref(25000)

    const formatCurrency = (value) => formatCurrencyUtil(value, currentCurrency.value)

    // Trend rank for sorting: lower = higher priority
    const trendRankMap = { increasing: 0, stable: 1, decreasing: 2 }

    // Join forecasts with inventory, compute per-item values, sort, then greedy-select
    const recommendations = computed(() => {
      const inventoryBySkuMap = {}
      for (const inv of inventoryItems.value) {
        inventoryBySkuMap[inv.sku] = inv
      }

      // Build joined list, drop forecasts with no inventory match
      const joined = []
      for (const fc of forecasts.value) {
        const inv = inventoryBySkuMap[fc.item_sku]
        if (!inv) continue

        const restock_qty = fc.forecasted_demand
        const unit_cost = inv.unit_cost || 0
        const line_cost = restock_qty * unit_cost
        const stockout_urgency = fc.forecasted_demand - (inv.quantity_on_hand || 0)
        const trend = (fc.trend || 'stable').toLowerCase()
        const trend_rank = trendRankMap[trend] ?? 1

        joined.push({
          item_sku: fc.item_sku,
          item_name: fc.item_name || inv.name || fc.item_sku,
          warehouse: inv.warehouse,
          category: inv.category,
          trend,
          trend_rank,
          restock_qty,
          unit_cost,
          line_cost,
          stockout_urgency,
          selected: false
        })
      }

      // Sort: trend_rank asc, stockout_urgency desc, line_cost asc
      joined.sort((a, b) => {
        if (a.trend_rank !== b.trend_rank) return a.trend_rank - b.trend_rank
        if (b.stockout_urgency !== a.stockout_urgency) return b.stockout_urgency - a.stockout_urgency
        return a.line_cost - b.line_cost
      })

      // Greedy selection: walk in order, accumulate cost, no skipping
      let cumulative = 0
      let budgetExceeded = false
      for (const item of joined) {
        if (!budgetExceeded && cumulative + item.line_cost <= budget.value) {
          item.selected = true
          cumulative += item.line_cost
        } else {
          item.selected = false
          budgetExceeded = true
        }
      }

      return joined
    })

    const selectedItems = computed(() => recommendations.value.filter(i => i.selected))

    const totalCost = computed(() => selectedItems.value.reduce((sum, i) => sum + i.line_cost, 0))

    const budgetPercent = computed(() => {
      if (budget.value === 0) return 0
      return Math.min(Math.round((totalCost.value / budget.value) * 100), 999)
    })

    const loadData = async () => {
      loading.value = true
      loadError.value = null
      try {
        const filters = getCurrentFilters()
        const [forecastData, inventoryData] = await Promise.all([
          api.getDemandForecasts(),
          api.getInventory({ warehouse: filters.warehouse, category: filters.category })
        ])
        forecasts.value = forecastData
        inventoryItems.value = inventoryData
      } catch (err) {
        loadError.value = 'Failed to load restocking data: ' + err.message
        console.error(err)
      } finally {
        loading.value = false
      }
    }

    // Refetch inventory when warehouse filter changes
    watch(selectedLocation, async () => {
      try {
        const filters = getCurrentFilters()
        inventoryItems.value = await api.getInventory({ warehouse: filters.warehouse, category: filters.category })
      } catch (err) {
        console.error('Failed to refresh inventory:', err)
      }
    })

    const placeOrders = async () => {
      if (selectedItems.value.length === 0) return

      submitting.value = true
      successMessage.value = null
      errorMessage.value = null

      try {
        // Group by warehouse
        const groups = {}
        for (const item of selectedItems.value) {
          if (!groups[item.warehouse]) {
            groups[item.warehouse] = { warehouse: item.warehouse, items: [], category: item.category }
          }
          groups[item.warehouse].items.push({
            sku: item.item_sku,
            name: item.item_name,
            quantity: item.restock_qty,
            unit_price: item.unit_cost
          })
        }

        const customerName = currentUser.value.name || 'Internal Restocking'

        const payloads = Object.values(groups).map(g => ({
          customer: customerName,
          warehouse: g.warehouse,
          category: g.category,
          items: g.items
        }))

        const results = await Promise.all(payloads.map(p => api.createOrder(p)))
        const count = results.length
        successMessage.value = `${count} order${count !== 1 ? 's' : ''} submitted.`
      } catch (err) {
        errorMessage.value = 'Failed to submit orders: ' + (err.response?.data?.detail || err.message)
        console.error(err)
      } finally {
        submitting.value = false
      }
    }

    onMounted(loadData)

    return {
      loading,
      loadError,
      submitting,
      successMessage,
      errorMessage,
      budget,
      recommendations,
      selectedItems,
      totalCost,
      budgetPercent,
      formatCurrency,
      placeOrders
    }
  }
}
</script>

<style scoped>
/* ---- Banners ---- */
.banner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1.25rem;
  border-radius: 8px;
  margin-bottom: 1.25rem;
  font-size: 0.938rem;
  font-weight: 500;
}

.banner-success {
  background: #d1fae5;
  color: #065f46;
  border: 1px solid #6ee7b7;
}

.banner-error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.banner-link {
  color: inherit;
  font-weight: 700;
  text-decoration: underline;
  margin-left: auto;
}

.banner-dismiss {
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  color: inherit;
  opacity: 0.6;
  padding: 0 0.25rem;
  line-height: 1;
}

.banner-dismiss:hover {
  opacity: 1;
}

/* ---- KPI stat-of ---- */
.stat-of {
  font-size: 1rem;
  font-weight: 400;
  color: #64748b;
}

.stat-meta {
  margin-top: 0.5rem;
  font-size: 0.813rem;
  color: #64748b;
}

/* ---- Slider ---- */
.slider-container {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.5rem 0;
}

.slider-bound {
  font-size: 0.813rem;
  color: #64748b;
  white-space: nowrap;
  min-width: 60px;
}

.slider-bound:last-child {
  text-align: right;
}

.budget-slider {
  flex: 1;
  -webkit-appearance: none;
  appearance: none;
  height: 6px;
  background: #e2e8f0;
  border-radius: 3px;
  outline: none;
  cursor: pointer;
}

.budget-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  background: #3b82f6;
  border-radius: 50%;
  cursor: pointer;
  transition: background 0.2s ease;
  box-shadow: 0 1px 3px rgba(59, 130, 246, 0.4);
}

.budget-slider::-webkit-slider-thumb:hover {
  background: #2563eb;
}

.budget-slider::-moz-range-thumb {
  width: 20px;
  height: 20px;
  background: #3b82f6;
  border-radius: 50%;
  cursor: pointer;
  border: none;
  transition: background 0.2s ease;
}

.budget-slider::-moz-range-thumb:hover {
  background: #2563eb;
}

.budget-display {
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f172a;
}

/* ---- Table ---- */
.restock-table {
  width: 100%;
  border-collapse: collapse;
}

.restock-row {
  transition: opacity 0.2s ease, background-color 0.15s ease;
}

.row-selected {
  border-left: 3px solid #3b82f6;
  background: #f0f7ff;
}

.row-over-budget {
  opacity: 0.45;
}

.col-sku {
  font-family: 'Monaco', 'Courier New', monospace;
  font-size: 0.813rem;
  font-weight: 600;
  color: #0f172a;
}

.col-name {
  color: #0f172a;
  font-weight: 500;
}

.col-total {
  font-weight: 700;
  color: #0f172a;
}

.text-right {
  text-align: right;
}

.text-center {
  text-align: center;
}

/* ---- Pills ---- */
.pill {
  display: inline-block;
  border-radius: 4px;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  white-space: nowrap;
}

.pill-warehouse {
  background: #f1f5f9;
  color: #475569;
}

.pill-trend--increasing {
  background: #dcfce7;
  color: #15803d;
}

.pill-trend--stable {
  background: #f1f5f9;
  color: #475569;
}

.pill-trend--decreasing {
  background: #fee2e2;
  color: #b91c1c;
}

/* ---- Selection status ---- */
.status-check {
  display: inline-block;
  font-size: 0.75rem;
  font-weight: 600;
  color: #2563eb;
  background: #dbeafe;
  padding: 2px 8px;
  border-radius: 4px;
}

/* ---- Empty state ---- */
.empty-state {
  padding: 3rem;
  text-align: center;
}

.empty-text {
  font-size: 1rem;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 0.5rem;
}

.empty-sub {
  font-size: 0.875rem;
  color: #94a3b8;
}

/* ---- Action footer ---- */
.action-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 0;
  border-top: 1px solid #e2e8f0;
  margin-top: 0.5rem;
}

.footer-summary {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.938rem;
  color: #475569;
}

.footer-separator {
  color: #cbd5e1;
}

/* Po-button pattern from Dashboard.vue */
.po-button {
  padding: 0.5rem 1.5rem;
  border: none;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.po-button.create {
  background: #3b82f6;
  color: white;
}

.po-button.create:hover:not(:disabled) {
  background: #2563eb;
  transform: translateY(-1px);
  box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
}

.po-button.create:disabled {
  background: #94a3b8;
  cursor: not-allowed;
}
</style>
