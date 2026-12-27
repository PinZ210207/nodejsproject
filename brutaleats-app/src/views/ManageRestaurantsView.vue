<script setup>
import { onMounted, reactive, ref } from 'vue'
import {
  createRestaurant,
  deleteRestaurant,
  listRestaurants,
  replaceRestaurant,
} from '@/services/restaurantService'

const CATEGORIES = ['khmer', 'chinese', 'fast-food', 'drinks', 'turkish', 'vietnamese', 'other']
const blankForm = () => ({ name: '', category: 'khmer', address: '', phone: '', isOpen: true })

const restaurants = ref([])
const loading = ref(true)
const error = ref('')
const formOpen = ref(false)
const editingId = ref('')
const form = reactive(blankForm())
const saving = ref(false)
const confirmDeleteId = ref('')
const busyId = ref('')

async function load() {
  try {
    const r = await listRestaurants({ limit: 100, sort: 'name' })
    restaurants.value = r.data
    error.value = ''
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

function openCreate() {
  Object.assign(form, blankForm())
  editingId.value = ''
  formOpen.value = true
}

function openEdit(r) {
  Object.assign(form, {
    name: r.name,
    category: r.category,
    address: r.address,
    phone: r.phone,
    isOpen: r.isOpen,
  })
  editingId.value = r._id
  formOpen.value = true
}

function closeForm() {
  formOpen.value = false
  editingId.value = ''
}

async function save() {
  saving.value = true
  error.value = ''
  const data = {
    ...form,
    name: form.name.trim(),
    address: form.address.trim(),
    phone: form.phone.trim(),
  }
  try {
    if (editingId.value) await replaceRestaurant(editingId.value, data)
    else await createRestaurant(data)
    closeForm()
    await load()
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}

async function remove(r) {
  busyId.value = r._id
  error.value = ''
  try {
    await deleteRestaurant(r._id)
    confirmDeleteId.value = ''
    await load()
  } catch (err) {
    error.value = err.message
  } finally {
    busyId.value = ''
  }
}

onMounted(load)
</script>

<template>
  <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <p class="text-sm font-bold uppercase tracking-wide text-gray-500">Admin</p>
      <h1 class="text-2xl font-bold">Restaurants</h1>
    </div>
    <button
      v-if="!formOpen"
      class="bg-black px-4 py-2 font-bold text-white hover:bg-gray-800"
      @click="openCreate"
    >
      Add restaurant
    </button>
  </div>

  <p v-if="error" class="mb-4 border-2 border-red-600 p-3 text-sm text-red-600">{{ error }}</p>

  <!-- Create / edit form -->
  <form
    v-if="formOpen"
    class="mb-8 grid max-w-2xl gap-4 border-2 border-black p-5 sm:grid-cols-2"
    @submit.prevent="save"
  >
    <h2 class="font-bold sm:col-span-2">{{ editingId ? 'Edit restaurant' : 'New restaurant' }}</h2>

    <label class="text-xs font-bold uppercase tracking-wide text-gray-600 sm:col-span-2">
      Name
      <input v-model="form.name" required class="mt-1 w-full border-2 border-black p-2 font-normal normal-case tracking-normal text-black" />
    </label>
    <label class="text-xs font-bold uppercase tracking-wide text-gray-600">
      Category
      <select v-model="form.category" class="mt-1 w-full border-2 border-black p-2 font-normal normal-case tracking-normal text-black">
        <option v-for="c in CATEGORIES" :key="c" :value="c">{{ c }}</option>
      </select>
    </label>
    <label class="text-xs font-bold uppercase tracking-wide text-gray-600">
      Phone
      <input v-model.trim="form.phone" required class="mt-1 w-full border-2 border-black p-2 font-normal normal-case tracking-normal text-black" />
    </label>
    <label class="text-xs font-bold uppercase tracking-wide text-gray-600 sm:col-span-2">
      Address
      <input v-model="form.address" required class="mt-1 w-full border-2 border-black p-2 font-normal normal-case tracking-normal text-black" />
    </label>
    <label class="flex items-center gap-2 text-sm font-bold sm:col-span-2">
      <input v-model="form.isOpen" type="checkbox" class="h-4 w-4" />
      Open for orders
    </label>

    <div class="flex gap-3 sm:col-span-2">
      <button :disabled="saving" class="bg-black px-4 py-2 font-bold text-white disabled:opacity-40">
        {{ saving ? 'Saving...' : 'Save' }}
      </button>
      <button type="button" class="border-2 border-black px-4 py-2 font-bold" @click="closeForm">
        Cancel
      </button>
    </div>
  </form>

  <p v-if="loading" class="text-gray-500">Loading...</p>
  <div v-else-if="!restaurants.length" class="max-w-md border-2 border-dashed border-gray-400 p-6 text-center">
    No restaurants yet. Add the first one.
  </div>

  <div v-else class="overflow-x-auto border-2 border-black">
    <table class="w-full text-left text-sm">
      <thead>
        <tr class="border-b-2 border-black bg-gray-100">
          <th class="px-4 py-3 font-bold">Name</th>
          <th class="px-4 py-3 font-bold">Category</th>
          <th class="px-4 py-3 font-bold">Address</th>
          <th class="px-4 py-3 font-bold">Phone</th>
          <th class="px-4 py-3 text-right font-bold">Rating</th>
          <th class="px-4 py-3 font-bold">Status</th>
          <th class="px-4 py-3 text-right font-bold">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="r in restaurants"
          :key="r._id"
          :class="['border-b border-gray-300 last:border-b-0', busyId === r._id ? 'opacity-60' : '']"
        >
          <td class="px-4 py-3 font-bold">{{ r.name }}</td>
          <td class="px-4 py-3 capitalize">{{ r.category }}</td>
          <td class="px-4 py-3">{{ r.address }}</td>
          <td class="px-4 py-3 tabular-nums">{{ r.phone }}</td>
          <td class="px-4 py-3 text-right tabular-nums">★ {{ r.rating }}</td>
          <td class="px-4 py-3">
            <span
              :class="[
                'border px-2 py-0.5 text-xs font-bold uppercase',
                r.isOpen ? 'border-black' : 'border-gray-400 text-gray-500',
              ]"
            >
              {{ r.isOpen ? 'Open' : 'Closed' }}
            </span>
          </td>
          <td class="px-4 py-3 text-right">
            <div v-if="confirmDeleteId !== r._id" class="flex justify-end gap-4">
              <RouterLink :to="`/staff/restaurants/${r._id}/menu`" class="underline">Menu</RouterLink>
              <button class="underline" @click="openEdit(r)">Edit</button>
              <button class="text-red-600 underline" @click="confirmDeleteId = r._id">Delete</button>
            </div>
            <div v-else class="flex flex-col items-end gap-1">
              <span class="text-xs text-gray-600">Also deletes its menu and reviews.</span>
              <div class="flex gap-4">
                <button class="text-gray-600 underline" @click="confirmDeleteId = ''">Keep</button>
                <button
                  :disabled="busyId === r._id"
                  class="font-bold text-red-600 underline disabled:opacity-40"
                  @click="remove(r)"
                >
                  Delete
                </button>
              </div>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
