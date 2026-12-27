<script setup>
import { onMounted, reactive, ref } from 'vue'
import { placeOrder } from '@/services/orderService'
import { getRestaurant } from '@/services/restaurantService'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'

const auth = useAuthStore()
const cart = useCartStore()
const form = reactive({ customerName: auth.user?.name || '', customerPhone: '', orderType: 'delivery', deliveryAddress: '' })
const loading = ref(false)
const error = ref('')
const placed = ref(null)
const restaurantName = ref('')

onMounted(async () => {
  if (!cart.restaurantId) return
  try {
    const r = await getRestaurant(cart.restaurantId)
    restaurantName.value = r.data.name
  } catch {
    restaurantName.value = ''
  }
})

async function submit() {
  loading.value = true
  error.value = ''
  try {
    const result = await placeOrder({
      ...form,
      restaurant: cart.restaurantId,
      items: cart.items.map((i) => ({ menuItem: i.menuItem, quantity: i.quantity })),
    })
    placed.value = result.data
    cart.clear()
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <!-- Order confirmation -->
  <div v-if="placed" class="max-w-xl">
    <p class="text-sm font-bold uppercase tracking-wide text-gray-500">Thank you</p>
    <h1 class="mb-4 text-2xl font-bold">Order placed</h1>

    <div class="border-2 border-black p-5">
      <div class="flex items-center justify-between">
        <span class="text-sm text-gray-600">Status</span>
        <span class="border border-black px-2 py-0.5 text-xs font-bold uppercase">{{ placed.status }}</span>
      </div>
      <div class="mt-3 flex items-center justify-between border-t border-gray-200 pt-3">
        <span class="text-sm text-gray-600">Total</span>
        <span class="font-bold tabular-nums">${{ placed.total.toFixed(2) }}</span>
      </div>
      <p v-if="placed.driver" class="mt-3 border-t border-gray-200 pt-3 text-sm">
        Driver: {{ placed.driver.name }} ({{ placed.driver.vehicle }}) · {{ placed.driver.phone }}
      </p>
      <p v-else-if="placed.orderType === 'delivery'" class="mt-3 border-t border-gray-200 pt-3 text-sm text-gray-600">
        Waiting for a free driver.
      </p>
    </div>

    <div class="mt-4 flex gap-4 text-sm font-bold">
      <RouterLink to="/orders" class="underline">View my orders</RouterLink>
      <RouterLink to="/" class="underline">Back to restaurants</RouterLink>
    </div>
  </div>

  <!-- Empty cart -->
  <div v-else-if="!cart.items.length" class="max-w-md">
    <h1 class="mb-4 text-2xl font-bold">Your cart</h1>
    <div class="border-2 border-dashed border-gray-400 p-6 text-center">
      <p class="mb-2">Your cart is empty.</p>
      <RouterLink to="/" class="font-bold underline">Find food</RouterLink>
    </div>
  </div>

  <!-- Cart with items -->
  <div v-else>
    <div class="mb-6">
      <p class="text-sm font-bold uppercase tracking-wide text-gray-500">Your cart</p>
      <h1 class="text-2xl font-bold">{{ restaurantName || 'Checkout' }}</h1>
      <RouterLink
        v-if="cart.restaurantId"
        :to="`/restaurants/${cart.restaurantId}`"
        class="text-sm underline"
      >
        Add more items
      </RouterLink>
    </div>

    <div class="grid gap-8 lg:grid-cols-[1fr_360px]">
      <!-- Items -->
      <section>
        <ul class="divide-y divide-gray-400 border-y-2 border-black">
          <li
            v-for="item in cart.items"
            :key="item.menuItem"
            class="flex items-center gap-4 py-4"
          >
            <div class="min-w-0 flex-1">
              <p class="font-bold">{{ item.name }}</p>
              <p class="text-sm text-gray-600 tabular-nums">${{ item.price.toFixed(2) }} each</p>
              <button
                class="mt-1 text-xs text-gray-500 underline hover:text-red-600"
                @click="cart.setQuantity(item.menuItem, 0)"
              >
                Remove
              </button>
            </div>

            <div class="flex items-center border-2 border-black">
              <button
                class="h-8 w-8 font-bold hover:bg-gray-100"
                aria-label="Decrease quantity"
                @click="cart.setQuantity(item.menuItem, item.quantity - 1)"
              >−</button>
              <span class="w-8 text-center font-bold tabular-nums">{{ item.quantity }}</span>
              <button
                class="h-8 w-8 font-bold hover:bg-gray-100"
                aria-label="Increase quantity"
                @click="cart.setQuantity(item.menuItem, item.quantity + 1)"
              >+</button>
            </div>

            <p class="w-20 text-right font-bold tabular-nums">
              ${{ (item.price * item.quantity).toFixed(2) }}
            </p>
          </li>
        </ul>
      </section>

      <!-- Summary and checkout -->
      <aside class="lg:sticky lg:top-6 lg:self-start">
        <form class="flex flex-col gap-5 border-2 border-black p-5" @submit.prevent="submit">
          <div class="flex items-baseline justify-between">
            <h2 class="font-bold">Order summary</h2>
            <span class="text-sm text-gray-600">{{ cart.count }} items</span>
          </div>

          <div class="flex items-baseline justify-between border-t-2 border-black pt-3">
            <span class="font-bold">Total</span>
            <span class="text-xl font-bold tabular-nums">${{ cart.total.toFixed(2) }}</span>
          </div>

          <div class="border-t-2 border-black pt-4">
            <p class="mb-2 text-xs font-bold uppercase tracking-wide text-gray-600">How do you want it?</p>
            <div class="grid grid-cols-2 border-2 border-black font-bold">
              <button
                type="button"
                :class="['py-2', form.orderType === 'delivery' ? 'bg-black text-white' : 'hover:bg-gray-100']"
                @click="form.orderType = 'delivery'"
              >
                Delivery
              </button>
              <button
                type="button"
                :class="['py-2', form.orderType === 'pickup' ? 'bg-black text-white' : 'hover:bg-gray-100']"
                @click="form.orderType = 'pickup'"
              >
                Pick up
              </button>
            </div>
          </div>

          <div class="flex flex-col gap-3">
            <label class="text-xs font-bold uppercase tracking-wide text-gray-600">
              Name
              <input
                v-model="form.customerName"
                required
                class="mt-1 w-full border-2 border-black p-2 font-normal normal-case tracking-normal text-black"
              />
            </label>
            <label class="text-xs font-bold uppercase tracking-wide text-gray-600">
              Phone
              <input
                v-model.trim="form.customerPhone"
                type="tel"
                inputmode="tel"
                required
                pattern="\+?[0-9\- ]{8,20}"
                title="Enter a phone number: digits only, 8 to 15 numbers, optional leading +"
                placeholder="e.g. 012 345 678"
                class="mt-1 w-full border-2 border-black p-2 font-normal normal-case tracking-normal text-black"
              />
            </label>
            <label v-if="form.orderType === 'delivery'" class="text-xs font-bold uppercase tracking-wide text-gray-600">
              Delivery address
              <textarea
                v-model.trim="form.deliveryAddress"
                required
                rows="3"
                class="mt-1 w-full border-2 border-black p-2 font-normal normal-case tracking-normal text-black"
              ></textarea>
            </label>
            <p v-else class="text-sm text-gray-600">Collect your order at the restaurant.</p>
          </div>

          <p v-if="error" class="text-sm text-red-600">{{ error }}</p>

          <button
            :disabled="loading"
            class="bg-black p-3 font-bold text-white hover:bg-gray-800 disabled:opacity-40"
          >
            {{ loading ? 'Placing order...' : `Place order · $${cart.total.toFixed(2)}` }}
          </button>

          <button type="button" class="text-center text-sm text-gray-600 underline" @click="cart.clear()">
            Empty cart
          </button>
        </form>
      </aside>
    </div>
  </div>
</template>
