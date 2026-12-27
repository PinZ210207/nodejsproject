<script setup>
import { onMounted, reactive, ref } from 'vue'
import { listRestaurants } from '@/services/restaurantService'

const categories = ['khmer', 'chinese', 'fast-food', 'drinks', 'turkish', 'vietnamese', 'other']
const PER_PAGE = 12 // 3 rows of 4

const filters = reactive({ category: '', isOpen: '', sort: '-createdAt' })
const restaurants = ref([])
const page = ref(1)
const total = ref(0)
const loading = ref(false)
const error = ref('')

async function load(newPage = 1) {
  page.value = newPage
  loading.value = true
  error.value = ''
  try {
    const result = await listRestaurants({
      page: page.value,
      limit: PER_PAGE,
      sort: filters.sort,
      category: filters.category || undefined,
      isOpen: filters.isOpen || undefined,
    })
    restaurants.value = result.data
    total.value = result.total
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

onMounted(() => load())
</script>

<template>
  <h1 class="mb-4 text-2xl font-bold">Restaurants</h1>

  <div class="mb-4 flex flex-wrap gap-2">
    <select v-model="filters.category" class="border p-2" @change="load()">
      <option value="">All categories</option>
      <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
    </select>
    <select v-model="filters.isOpen" class="border p-2" @change="load()">
      <option value="">Open and closed</option>
      <option value="true">Open</option>
      <option value="false">Closed</option>
    </select>
    <select v-model="filters.sort" class="border p-2" @change="load()">
      <option value="-createdAt">Newest</option>
      <option value="-rating">Top rated</option>
      <option value="name">Name</option>
    </select>
  </div>

  <p v-if="loading">Loading...</p>
  <p v-else-if="error" class="text-red-600">{{ error }}</p>
  <p v-else-if="!restaurants.length">No restaurants found.</p>

  <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <RouterLink v-for="r in restaurants" :key="r._id" :to="`/restaurants/${r._id}`" class="border-2 border-black p-4">
      <h2 class="text-lg font-bold">{{ r.name }}</h2>
      <p>{{ r.category }} · ★ {{ r.rating }} · {{ r.isOpen ? 'Open' : 'Closed' }}</p>
      <p class="text-sm">{{ r.address }}</p>
    </RouterLink>
  </div>

  <div class="mt-4 flex items-center gap-3">
    <button :disabled="page === 1" class="border px-3 py-1 disabled:opacity-40" @click="load(page - 1)">Previous</button>
    <span>Page {{ page }}</span>
    <button :disabled="page * PER_PAGE >= total" class="border px-3 py-1 disabled:opacity-40" @click="load(page + 1)">Next</button>
  </div>
</template>