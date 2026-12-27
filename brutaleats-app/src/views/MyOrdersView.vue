<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { cancelOrder, hideOrder, listOrders } from '@/services/orderService'
import { listRestaurants } from '@/services/restaurantService'

const orders = ref([])
const names = ref({})
const loading = ref(true)
const error = ref('')

// Cancel form: only one order can be open at a time
const CANCEL_REASONS = [
  { value: 'changed_mind', label: 'Changed my mind' },
  { value: 'ordered_by_mistake', label: 'Ordered by mistake' },
  { value: 'wrong_items', label: 'Wrong items or quantity' },
  { value: 'delivery_too_slow', label: 'Delivery is taking too long' },
  { value: 'other', label: 'Other' },
]
const reasonLabel = (value) => CANCEL_REASONS.find((r) => r.value === value)?.label || value
const cancelingId = ref('')
const cancelForm = reactive({ reason: '', note: '' })
const cancelError = ref('')
const cancelling = ref(false)

function startCancel(order) {
  cancelingId.value = order._id
  cancelForm.reason = ''
  cancelForm.note = ''
  cancelError.value = ''
}

function stopCancel() {
  cancelingId.value = ''
}

async function submitCancel(order) {
  cancelError.value = ''
  if (!cancelForm.reason) {
    cancelError.value = 'Choose a reason.'
    return
  }
  cancelling.value = true
  try {
    await cancelOrder(order._id, { reason: cancelForm.reason, note: cancelForm.note })
    cancelingId.value = ''
    await load()
  } catch (err) {
    cancelError.value = err.message
  } finally {
    cancelling.value = false
  }
}

// Remove a finished order from this list (the restaurant keeps its record)
const confirmRemoveId = ref('')
const removingId = ref('')
const removeError = ref('')
const isFinished = (order) => order.status === 'delivered' || order.status === 'cancelled'

function askRemove(order) {
  removeError.value = ''
  confirmRemoveId.value = order._id
}

function keepOrder() {
  confirmRemoveId.value = ''
}

async function removeOrder(order) {
  removingId.value = order._id
  try {
    await hideOrder(order._id)
    confirmRemoveId.value = ''
    await load()
  } catch (err) {
    removeError.value = err.message
  } finally {
    removingId.value = ''
  }
}

// Newest first
const sorted = computed(() =>
  [...orders.value].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
)

const statusStyles = {
  pending: 'border-black',
  preparing: 'border-black bg-gray-200',
  delivered: 'border-black bg-black text-white',
  cancelled: 'border-gray-400 text-gray-500',
}

const formatDate = (value) =>
  new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [o, r] = await Promise.all([listOrders({ mine: true }), listRestaurants({ limit: 100 })])
    orders.value = o.data
    names.value = Object.fromEntries(r.data.map((x) => [x._id, x.name]))
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <h1 class="mb-6 text-2xl font-bold">My orders</h1>

  <p v-if="loading" class="text-gray-500">Loading...</p>
  <p v-else-if="error" class="text-red-600">{{ error }}</p>
  <p v-if="removeError" class="mb-4 text-sm text-red-600">{{ removeError }}</p>

  <div v-else-if="!orders.length" class="max-w-md border-2 border-dashed border-gray-400 p-6 text-center">
    <p class="mb-2">You haven't placed any orders yet.</p>
    <RouterLink to="/restaurants" class="font-bold underline">Browse restaurants</RouterLink>
  </div>

  <div v-else class="grid max-w-3xl gap-4">
    <article v-for="order in sorted" :key="order._id" class="border-2 border-black p-4">
      <header class="flex items-start justify-between gap-4">
        <div>
          <h2 class="text-lg font-bold">{{ names[order.restaurant] || 'Restaurant' }}</h2>
          <p class="text-sm text-gray-600">{{ formatDate(order.createdAt) }}</p>
        </div>
        <span
          :class="['border px-2 py-0.5 text-xs font-bold uppercase', statusStyles[order.status]]"
        >
          {{ order.status }}
        </span>
      </header>

      <div class="mt-3 space-y-1 text-sm">
        <p>
          {{ order.orderType === 'pickup' ? 'Pick up' : `Delivery to ${order.deliveryAddress || '-'}` }}
        </p>
        <p v-if="order.driver">
          Driver: {{ order.driver.name }} ({{ order.driver.vehicle }}) · {{ order.driver.phone }}
        </p>
        <p v-else-if="order.orderType === 'delivery'" class="text-gray-600">
          Waiting for a free driver.
        </p>
      </div>

      <ul class="mt-3 border-t-2 border-black">
        <li
          v-for="item in order.items"
          :key="item.menuItem"
          class="flex justify-between py-2 tabular-nums"
        >
          <span>
            {{ item.name }} <span class="text-gray-500">× {{ item.quantity }}</span>
          </span>
          <span>${{ (item.price * item.quantity).toFixed(2) }}</span>
        </li>
      </ul>

      <footer class="flex justify-between border-t-2 border-black pt-2 font-bold tabular-nums">
        <span>Total</span>
        <span>${{ order.total.toFixed(2) }}</span>
      </footer>

      <p v-if="order.status === 'cancelled' && order.cancelReason" class="mt-3 text-sm text-gray-600">
        Cancelled: {{ reasonLabel(order.cancelReason) }}<span v-if="order.cancelNote"> — {{ order.cancelNote }}</span>
      </p>

      <div v-if="isFinished(order)" class="mt-3 flex justify-end">
        <button
          v-if="confirmRemoveId !== order._id"
          class="text-sm text-gray-600 underline hover:text-red-600"
          @click="askRemove(order)"
        >
          Remove from list
        </button>

        <div v-else class="flex items-center gap-4 text-sm">
          <span>Remove this order from your list?</span>
          <button class="text-gray-600 underline" @click="keepOrder">Keep</button>
          <button
            :disabled="removingId === order._id"
            class="font-bold text-red-600 underline disabled:opacity-40"
            @click="removeOrder(order)"
          >
            Remove
          </button>
        </div>
      </div>

      <div v-if="order.status === 'pending'" class="mt-3">
        <button
          v-if="cancelingId !== order._id"
          class="border-2 border-black px-3 py-1 font-bold"
          @click="startCancel(order)"
        >
          Cancel order
        </button>

        <form v-else class="space-y-2 border-2 border-black p-3" @submit.prevent="submitCancel(order)">
          <p class="font-bold">Why are you cancelling?</p>
          <label v-for="r in CANCEL_REASONS" :key="r.value" class="flex items-center gap-2">
            <input
              v-model="cancelForm.reason"
              type="radio"
              :name="`reason-${order._id}`"
              :value="r.value"
            />
            {{ r.label }}
          </label>

          <textarea
            v-if="cancelForm.reason === 'other'"
            v-model="cancelForm.note"
            maxlength="300"
            placeholder="Tell us more"
            class="w-full border p-2"
          ></textarea>

          <p v-if="cancelError" class="text-sm text-red-600">{{ cancelError }}</p>

          <div class="flex gap-2 pt-1">
            <button type="button" class="border-2 border-black px-3 py-1 font-bold" @click="stopCancel">
              Keep order
            </button>
            <button
              type="submit"
              :disabled="cancelling"
              class="border-2 border-black bg-black px-3 py-1 font-bold text-white disabled:opacity-40"
            >
              Confirm cancel
            </button>
          </div>
        </form>
      </div>
    </article>
  </div>
</template>
