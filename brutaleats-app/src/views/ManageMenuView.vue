<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { getRestaurant } from '@/services/restaurantService'
import {
  createMenuItem,
  deleteMenuItem,
  listMenuItems,
  updateMenuItem,
} from '@/services/menuItemService'

const restaurantId = useRoute().params.id
const blankForm = () => ({ name: '', description: '', price: null, isAvailable: true })

const restaurantName = ref('')
const items = ref([])
const loading = ref(true)
const error = ref('')
const formOpen = ref(false)
const editingId = ref('')
const form = reactive(blankForm())
const saving = ref(false)
const confirmDeleteId = ref('')
const busyId = ref('')

const available = computed(() => items.value.filter((i) => i.isAvailable).length)

async function load() {
  try {
    const [r, m] = await Promise.all([
      getRestaurant(restaurantId),
      listMenuItems({ restaurant: restaurantId, sort: 'name' }),
    ])
    restaurantName.value = r.data.name
    items.value = m.data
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

function openEdit(item) {
  Object.assign(form, {
    name: item.name,
    description: item.description || '',
    price: item.price,
    isAvailable: item.isAvailable,
  })
  editingId.value = item._id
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
    name: form.name.trim(),
    description: form.description.trim(),
    price: Number(form.price),
    isAvailable: form.isAvailable,
  }
  try {
    if (editingId.value) await updateMenuItem(editingId.value, data)
    else await createMenuItem({ ...data, restaurant: restaurantId })
    closeForm()
    await load()
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}

async function run(item, action) {
  busyId.value = item._id
  error.value = ''
  try {
    await action()
    confirmDeleteId.value = ''
    await load()
  } catch (err) {
    error.value = err.message
  } finally {
    busyId.value = ''
  }
}

const toggleAvailable = (item) =>
  run(item, () => updateMenuItem(item._id, { isAvailable: !item.isAvailable }))
const remove = (item) => run(item, () => deleteMenuItem(item._id))

onMounted(load)
</script>

<template>
  <RouterLink to="/staff/restaurants" class="text-sm underline">← Back to restaurants</RouterLink>

  <div class="mb-6 mt-3 flex flex-wrap items-end justify-between gap-4">
    <div>
      <p class="text-sm font-bold uppercase tracking-wide text-gray-500">Menu</p>
      <h1 class="text-2xl font-bold">{{ restaurantName || 'Restaurant' }}</h1>
      <p v-if="!loading" class="text-sm text-gray-600">
        {{ items.length }} items · {{ available }} available
      </p>
    </div>
    <button
      v-if="!formOpen"
      class="bg-black px-4 py-2 font-bold text-white hover:bg-gray-800"
      @click="openCreate"
    >
      Add menu item
    </button>
  </div>

  <p v-if="error" class="mb-4 border-2 border-red-600 p-3 text-sm text-red-600">{{ error }}</p>

  <!-- Create / edit form -->
  <form
    v-if="formOpen"
    class="mb-8 grid max-w-2xl gap-4 border-2 border-black p-5 sm:grid-cols-2"
    @submit.prevent="save"
  >
    <h2 class="font-bold sm:col-span-2">{{ editingId ? 'Edit menu item' : 'New menu item' }}</h2>

    <label class="text-xs font-bold uppercase tracking-wide text-gray-600 sm:col-span-2">
      Name
      <input v-model="form.name" required class="mt-1 w-full border-2 border-black p-2 font-normal normal-case tracking-normal text-black" />
    </label>
    <label class="text-xs font-bold uppercase tracking-wide text-gray-600 sm:col-span-2">
      Description
      <textarea v-model="form.description" rows="2" class="mt-1 w-full border-2 border-black p-2 font-normal normal-case tracking-normal text-black"></textarea>
    </label>
    <label class="text-xs font-bold uppercase tracking-wide text-gray-600">
      Price ($)
      <input
        v-model.number="form.price"
        type="number"
        min="0"
        step="0.01"
        required
        class="mt-1 w-full border-2 border-black p-2 font-normal normal-case tracking-normal text-black tabular-nums"
      />
    </label>
    <label class="flex items-center gap-2 self-end text-sm font-bold">
      <input v-model="form.isAvailable" type="checkbox" class="h-4 w-4" />
      Available to order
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
  <div v-else-if="!items.length" class="max-w-md border-2 border-dashed border-gray-400 p-6 text-center">
    <p class="font-bold">No menu items yet</p>
    <p class="mt-1 text-sm text-gray-600">Add the first dish for this restaurant.</p>
  </div>

  <div v-else class="overflow-x-auto border-2 border-black">
    <table class="w-full text-left text-sm">
      <thead>
        <tr class="border-b-2 border-black bg-gray-100">
          <th class="px-4 py-3 font-bold">Name</th>
          <th class="px-4 py-3 font-bold">Description</th>
          <th class="px-4 py-3 text-right font-bold">Price</th>
          <th class="px-4 py-3 font-bold">Status</th>
          <th class="px-4 py-3 text-right font-bold">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="item in items"
          :key="item._id"
          :class="['border-b border-gray-300 last:border-b-0', busyId === item._id ? 'opacity-60' : '']"
        >
          <td class="px-4 py-3 font-bold">{{ item.name }}</td>
          <td class="px-4 py-3 text-gray-600">{{ item.description || '-' }}</td>
          <td class="px-4 py-3 text-right tabular-nums">${{ item.price.toFixed(2) }}</td>
          <td class="px-4 py-3">
            <span
              :class="[
                'border px-2 py-0.5 text-xs font-bold uppercase',
                item.isAvailable ? 'border-black' : 'border-gray-400 bg-gray-200',
              ]"
            >
              {{ item.isAvailable ? 'Available' : 'Sold out' }}
            </span>
          </td>
          <td class="px-4 py-3 text-right">
            <div v-if="confirmDeleteId !== item._id" class="flex justify-end gap-4">
              <button class="underline" @click="openEdit(item)">Edit</button>
              <button class="underline" :disabled="busyId === item._id" @click="toggleAvailable(item)">
                {{ item.isAvailable ? 'Mark sold out' : 'Mark available' }}
              </button>
              <button class="text-red-600 underline" @click="confirmDeleteId = item._id">Delete</button>
            </div>
            <div v-else class="flex flex-col items-end gap-1">
              <span class="text-xs text-gray-600">Remove {{ item.name }} from the menu?</span>
              <div class="flex gap-4">
                <button class="text-gray-600 underline" @click="confirmDeleteId = ''">Keep</button>
                <button
                  :disabled="busyId === item._id"
                  class="font-bold text-red-600 underline disabled:opacity-40"
                  @click="remove(item)"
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
