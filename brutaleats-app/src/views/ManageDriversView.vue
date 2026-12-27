<script setup>
import { onMounted, reactive, ref } from 'vue'
import { createDriver, deleteDriver, listDrivers, updateDriver } from '@/services/driverService'

const VEHICLES = [
  { value: 'motorbike', label: 'Motorbike' },
  { value: 'car', label: 'Car' },
  { value: 'bike', label: 'Bicycle' },
]
const blankForm = () => ({ name: '', phone: '', vehicle: 'motorbike', isAvailable: true })

const drivers = ref([])
const loading = ref(true)
const error = ref('')
const formOpen = ref(false)
const editingId = ref('')
const form = reactive(blankForm())
const saving = ref(false)
const confirmDeleteId = ref('')
const busyId = ref('')

const vehicleLabel = (value) => VEHICLES.find((v) => v.value === value)?.label || value

async function load() {
  try {
    const r = await listDrivers()
    drivers.value = r.data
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

function openEdit(d) {
  Object.assign(form, { name: d.name, phone: d.phone, vehicle: d.vehicle, isAvailable: d.isAvailable })
  editingId.value = d._id
  formOpen.value = true
}

function closeForm() {
  formOpen.value = false
  editingId.value = ''
}

async function save() {
  saving.value = true
  error.value = ''
  const data = { ...form, name: form.name.trim(), phone: form.phone.trim() }
  try {
    if (editingId.value) await updateDriver(editingId.value, data)
    else await createDriver(data)
    closeForm()
    await load()
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}

async function run(driver, action) {
  busyId.value = driver._id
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

const toggleAvailable = (d) => run(d, () => updateDriver(d._id, { isAvailable: !d.isAvailable }))
const remove = (d) => run(d, () => deleteDriver(d._id))

onMounted(load)
</script>

<template>
  <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <p class="text-sm font-bold uppercase tracking-wide text-gray-500">Admin</p>
      <h1 class="text-2xl font-bold">Drivers</h1>
    </div>
    <button
      v-if="!formOpen"
      class="bg-black px-4 py-2 font-bold text-white hover:bg-gray-800"
      @click="openCreate"
    >
      Add driver
    </button>
  </div>

  <p v-if="error" class="mb-4 border-2 border-red-600 p-3 text-sm text-red-600">{{ error }}</p>

  <!-- Create / edit form -->
  <form
    v-if="formOpen"
    class="mb-8 grid max-w-2xl gap-4 border-2 border-black p-5 sm:grid-cols-2"
    @submit.prevent="save"
  >
    <h2 class="font-bold sm:col-span-2">{{ editingId ? 'Edit driver' : 'New driver' }}</h2>

    <label class="text-xs font-bold uppercase tracking-wide text-gray-600">
      Name
      <input v-model="form.name" required class="mt-1 w-full border-2 border-black p-2 font-normal normal-case tracking-normal text-black" />
    </label>
    <label class="text-xs font-bold uppercase tracking-wide text-gray-600">
      Phone
      <input v-model.trim="form.phone" required class="mt-1 w-full border-2 border-black p-2 font-normal normal-case tracking-normal text-black" />
    </label>
    <label class="text-xs font-bold uppercase tracking-wide text-gray-600">
      Vehicle
      <select v-model="form.vehicle" class="mt-1 w-full border-2 border-black p-2 font-normal normal-case tracking-normal text-black">
        <option v-for="v in VEHICLES" :key="v.value" :value="v.value">{{ v.label }}</option>
      </select>
    </label>
    <label class="flex items-center gap-2 self-end text-sm font-bold">
      <input v-model="form.isAvailable" type="checkbox" class="h-4 w-4" />
      Available for orders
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
  <div v-else-if="!drivers.length" class="max-w-md border-2 border-dashed border-gray-400 p-6 text-center">
    No drivers yet. Add the first one.
  </div>

  <div v-else class="overflow-x-auto border-2 border-black">
    <table class="w-full text-left text-sm">
      <thead>
        <tr class="border-b-2 border-black bg-gray-100">
          <th class="px-4 py-3 font-bold">Name</th>
          <th class="px-4 py-3 font-bold">Phone</th>
          <th class="px-4 py-3 font-bold">Vehicle</th>
          <th class="px-4 py-3 font-bold">Status</th>
          <th class="px-4 py-3 text-right font-bold">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="d in drivers"
          :key="d._id"
          :class="['border-b border-gray-300 last:border-b-0', busyId === d._id ? 'opacity-60' : '']"
        >
          <td class="px-4 py-3 font-bold">{{ d.name }}</td>
          <td class="px-4 py-3 tabular-nums">{{ d.phone }}</td>
          <td class="px-4 py-3">{{ vehicleLabel(d.vehicle) }}</td>
          <td class="px-4 py-3">
            <span
              :class="[
                'border px-2 py-0.5 text-xs font-bold uppercase',
                d.isAvailable ? 'border-black' : 'border-gray-400 bg-gray-200',
              ]"
            >
              {{ d.isAvailable ? 'Available' : 'Busy' }}
            </span>
          </td>
          <td class="px-4 py-3 text-right">
            <div v-if="confirmDeleteId !== d._id" class="flex justify-end gap-4">
              <button class="underline" @click="openEdit(d)">Edit</button>
              <button class="underline" :disabled="busyId === d._id" @click="toggleAvailable(d)">
                {{ d.isAvailable ? 'Set busy' : 'Set available' }}
              </button>
              <button class="text-red-600 underline" @click="confirmDeleteId = d._id">Delete</button>
            </div>
            <div v-else class="flex flex-col items-end gap-1">
              <span class="text-xs text-gray-600">Remove this driver?</span>
              <div class="flex gap-4">
                <button class="text-gray-600 underline" @click="confirmDeleteId = ''">Keep</button>
                <button
                  :disabled="busyId === d._id"
                  class="font-bold text-red-600 underline disabled:opacity-40"
                  @click="remove(d)"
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
