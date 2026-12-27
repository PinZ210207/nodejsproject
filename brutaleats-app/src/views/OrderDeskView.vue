<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { assignDriver, listOrders, updateOrderStatus } from '@/services/orderService'
import { listDrivers } from '@/services/driverService'
import { listRestaurants } from '@/services/restaurantService'

const REFRESH_MS = 20000
const TABS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
]

const statusStyles = {
  pending: 'border-black',
  preparing: 'border-black bg-gray-200',
  delivered: 'border-black bg-black text-white',
  cancelled: 'border-gray-400 text-gray-500',
}

const orders = ref([])
const freeDrivers = ref([])
const names = ref({})
const tab = ref('all')
const loading = ref(true)
const error = ref('')
const busyId = ref('')
const confirmCancelId = ref('')
const driverPick = reactive({})
let timer = null

const isFinal = (order) => order.status === 'delivered' || order.status === 'cancelled'
const formatDate = (value) =>
  new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

const sorted = computed(() =>
  [...orders.value].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
)
const filtered = computed(() =>
  tab.value === 'all' ? sorted.value : sorted.value.filter((o) => o.status === tab.value)
)
const counts = computed(() =>
  Object.fromEntries(
    TABS.map((t) => [t.value, t.value === 'all' ? orders.value.length : orders.value.filter((o) => o.status === t.value).length])
  )
)

// Buttons that move an order forward
const nextSteps = (order) => {
  if (order.status === 'pending') return [{ label: 'Start preparing', status: 'preparing' }]
  if (order.status === 'preparing') return [{ label: 'Mark delivered', status: 'delivered' }]
  return []
}

async function load() {
  try {
    const [o, d, r] = await Promise.all([
      listOrders(),
      listDrivers({ isAvailable: true }),
      listRestaurants({ limit: 100 }),
    ])
    orders.value = o.data
    freeDrivers.value = d.data
    names.value = Object.fromEntries(r.data.map((x) => [x._id, x.name]))
    error.value = ''
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

async function run(order, action) {
  busyId.value = order._id
  error.value = ''
  try {
    await action()
    confirmCancelId.value = ''
    await load()
  } catch (err) {
    error.value = err.message
  } finally {
    busyId.value = ''
  }
}

const setStatus = (order, status) => run(order, () => updateOrderStatus(order._id, status))

function assign(order) {
  const driver = driverPick[order._id]
  if (!driver) {
    error.value = 'Choose a driver first.'
    return
  }
  run(order, () => assignDriver(order._id, driver))
}

onMounted(() => {
  load()
  timer = setInterval(load, REFRESH_MS)
})
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <p class="text-sm font-bold uppercase tracking-wide text-gray-500">Admin</p>
      <h1 class="text-2xl font-bold">Order desk</h1>
    </div>
    <p class="text-xs text-gray-500">Updates every 20 seconds</p>
  </div>

  <p v-if="error" class="mb-4 border-2 border-red-600 p-3 text-sm text-red-600">{{ error }}</p>

  <div class="mb-6 flex flex-wrap border-2 border-black">
    <button
      v-for="t in TABS"
      :key="t.value"
      :class="[
        'flex items-center gap-2 border-r-2 border-black px-4 py-2 font-bold last:border-r-0',
        tab === t.value ? 'bg-black text-white' : 'hover:bg-gray-100',
      ]"
      @click="tab = t.value"
    >
      {{ t.label }}
      <span class="text-xs tabular-nums opacity-80">{{ counts[t.value] }}</span>
    </button>
  </div>

  <p v-if="loading" class="text-gray-500">Loading...</p>
  <div v-else-if="!filtered.length" class="max-w-md border-2 border-dashed border-gray-400 p-6 text-center">
    No orders here.
  </div>

  <div v-else class="grid gap-4 xl:grid-cols-2">
    <article
      v-for="order in filtered"
      :key="order._id"
      :class="['border-2 border-black p-4', busyId === order._id ? 'opacity-60' : '']"
    >
      <header class="flex items-start justify-between gap-4">
        <div>
          <h2 class="text-lg font-bold">{{ names[order.restaurant] || 'Restaurant' }}</h2>
          <p class="text-sm text-gray-600">{{ formatDate(order.createdAt) }}</p>
        </div>
        <span :class="['border px-2 py-0.5 text-xs font-bold uppercase', statusStyles[order.status]]">
          {{ order.status }}
        </span>
      </header>

      <div class="mt-3 space-y-1 text-sm">
        <p class="font-bold">
          {{ order.customerName }} · <span class="font-normal tabular-nums">{{ order.customerPhone }}</span>
        </p>
        <p>
          {{ order.orderType === 'pickup' ? 'Pick up at the restaurant' : `Deliver to: ${order.deliveryAddress || '-'}` }}
        </p>

        <p v-if="order.driver">
          Driver: {{ order.driver.name }} ({{ order.driver.vehicle }}) · {{ order.driver.phone }}
        </p>
        <div
          v-else-if="order.orderType === 'delivery' && !isFinal(order)"
          class="mt-2 flex flex-wrap items-center gap-2"
        >
          <template v-if="freeDrivers.length">
            <select v-model="driverPick[order._id]" class="border-2 border-black p-1">
              <option value="" disabled>Choose a driver</option>
              <option v-for="d in freeDrivers" :key="d._id" :value="d._id">
                {{ d.name }} ({{ d.vehicle }})
              </option>
            </select>
            <button
              :disabled="busyId === order._id"
              class="border-2 border-black px-3 py-1 font-bold hover:bg-gray-100 disabled:opacity-40"
              @click="assign(order)"
            >
              Assign driver
            </button>
          </template>
          <p v-else class="text-gray-600">No free driver right now.</p>
        </div>
      </div>

      <ul class="mt-3 border-t-2 border-black">
        <li v-for="item in order.items" :key="item.menuItem" class="flex justify-between py-2 tabular-nums">
          <span>{{ item.name }} <span class="text-gray-500">× {{ item.quantity }}</span></span>
          <span>${{ (item.price * item.quantity).toFixed(2) }}</span>
        </li>
      </ul>
      <footer class="flex justify-between border-t-2 border-black pt-2 font-bold tabular-nums">
        <span>Total</span>
        <span>${{ order.total.toFixed(2) }}</span>
      </footer>

      <p v-if="order.status === 'cancelled' && order.cancelReason" class="mt-3 text-sm text-gray-600">
        Cancelled by customer: {{ order.cancelReason.replace(/_/g, ' ') }}<span v-if="order.cancelNote"> — {{ order.cancelNote }}</span>
      </p>

      <div v-if="!isFinal(order)" class="mt-4 flex flex-wrap items-center justify-end gap-2">
        <template v-if="confirmCancelId !== order._id">
          <button
            v-for="step in nextSteps(order)"
            :key="step.status"
            :disabled="busyId === order._id"
            class="bg-black px-3 py-1 font-bold text-white disabled:opacity-40"
            @click="setStatus(order, step.status)"
          >
            {{ step.label }}
          </button>
          <button
            class="px-3 py-1 text-sm text-gray-600 underline hover:text-red-600"
            @click="confirmCancelId = order._id"
          >
            Cancel order
          </button>
        </template>

        <div v-else class="flex items-center gap-4 text-sm">
          <span>Cancel this order?</span>
          <button class="text-gray-600 underline" @click="confirmCancelId = ''">Keep</button>
          <button
            :disabled="busyId === order._id"
            class="font-bold text-red-600 underline disabled:opacity-40"
            @click="setStatus(order, 'cancelled')"
          >
            Cancel order
          </button>
        </div>
      </div>
    </article>
  </div>
</template>
