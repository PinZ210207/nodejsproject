<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute } from "vue-router";
import { getRestaurant } from "@/services/restaurantService";
import { listMenuItems } from "@/services/menuItemService";
import { canReview as checkCanReview, listReviews, createReview } from "@/services/reviewService";
import { useAuthStore } from "@/stores/auth";
import { useCartStore } from "@/stores/cart";

const id = useRoute().params.id;
const auth = useAuthStore();
const cart = useCartStore();

// The saved cart may hold items from another restaurant; only show it here if it's this one
const cartHere = computed(() => cart.restaurantId === id && cart.count > 0);

const restaurant = ref(null);
const menu = ref([]);
const reviews = ref([]);
const canReview = ref(false);
const error = ref("");
const form = reactive({ rating: 5, comment: "" });

async function load() {
  try {
    const [r, m, v, c] = await Promise.all([
      getRestaurant(id),
      listMenuItems({ restaurant: id }),
      listReviews(id),
      checkCanReview(id),
    ]);
    restaurant.value = r.data;
    menu.value = m.data;
    reviews.value = v.data;
    canReview.value = c.data;
  } catch (err) {
    error.value = err.message;
  }
}

async function addReview() {
  error.value = "";
  try {
    await createReview(id, { customerName: auth.user?.name, ...form });
    form.comment = "";
    await load();
  } catch (err) {
    error.value = err.message;
  }
}

onMounted(load);
</script>

<template>
  <p v-if="error" class="mb-3 text-red-600">{{ error }}</p>
  <p v-if="!restaurant && !error">Loading...</p>

  <template v-if="restaurant">
    <h1 class="text-2xl font-bold">{{ restaurant.name }}</h1>
    <p>
      {{ restaurant.category }} · ★ {{ restaurant.rating }} ·
      {{ restaurant.isOpen ? "Open" : "Closed" }}
    </p>
    <p class="mb-6">{{ restaurant.address }} · {{ restaurant.phone }}</p>

    <h2 class="mb-2 text-xl font-bold">Menu</h2>
    <div
      v-if="!menu.length"
      class="mb-8 max-w-md border-2 border-dashed border-gray-400 p-6 text-center"
    >
      <p class="font-bold">No menu yet</p>
      <p class="mt-1 text-sm text-gray-600">This restaurant hasn't added any items. Check back soon.</p>
    </div>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div
        v-for="item in menu"
        :key="item._id"
        class="flex flex-col gap-1 border-2 border-black p-4"
      >
        <h3 class="font-bold">{{ item.name }}</h3>
        <p class="text-sm">{{ item.description }}</p>
        <p>${{ item.price.toFixed(2) }}</p>
        <button
          :disabled="!item.isAvailable || !restaurant.isOpen"
          class="mt-auto border-2 border-black p-1 font-bold disabled:opacity-40"
          @click="cart.add(item)"
        >
          {{ item.isAvailable ? "Add to cart" : "Sold out" }}
        </button>
      </div>
    </div>
    <div v-if="cartHere" class="mt-4 max-w-md border-2 border-black p-4">
      <h3 class="mb-2 font-bold">Cart: {{ cart.count }} items</h3>

      <table class="w-full tabular-nums">
        <thead>
          <tr class="border-b-2 border-black">
            <th class="py-1 text-left">Item</th>
            <th class="py-1 text-right">Price</th>
            <th class="py-1 text-right">Qty</th>
            <th class="py-1 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in cart.items" :key="item.menuItem">
            <td class="py-1 text-left">{{ item.name }}</td>
            <td class="py-1 text-right">${{ item.price.toFixed(2) }}</td>
            <td class="py-1 text-right">{{ item.quantity }}</td>
            <td class="py-1 text-right">
              ${{ (item.price * item.quantity).toFixed(2) }}
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr class="border-t-2 border-black font-bold">
            <td colspan="3" class="py-2 text-left">Total</td>
            <td class="py-2 text-right">${{ cart.total.toFixed(2) }}</td>
          </tr>
        </tfoot>
      </table>

      <RouterLink
        to="/cart"
        class="mt-3 block bg-black p-2 text-center font-bold text-white"
      >
        Go to cart
      </RouterLink>
    </div>

    <h2 class="mb-2 mt-8 text-xl font-bold">Reviews</h2>
    <form
      v-if="canReview"
      class="mb-4 flex max-w-md flex-col gap-2"
      @submit.prevent="addReview"
    >
      <select v-model.number="form.rating" class="border p-2">
        <option v-for="n in [5, 4, 3, 2, 1]" :key="n" :value="n">
          {{ n }} ★
        </option>
      </select>
      <textarea
        v-model="form.comment"
        placeholder="Your comment"
        class="border p-2"
      ></textarea>
      <button class="border-2 border-black bg-black p-2 font-bold text-white">
        Post review
      </button>
    </form>
    <p v-else class="mb-4">Order from this restaurant to leave a review.</p>
    <p v-if="!reviews.length">No reviews yet.</p>
    <div v-for="review in reviews" :key="review._id" class="mb-2 border p-3">
      <p class="font-bold">{{ review.customerName }} · ★ {{ review.rating }}</p>
      <p>{{ review.comment }}</p>
    </div>
  </template>
</template>
