<script setup>
import { computed, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const isRegister = computed(() => route.name === 'register')
const form = reactive({ name: '', email: '', password: '', age: '' })

function switchMode() {
  auth.error = null
  router.push({ name: isRegister.value ? 'login' : 'register' })
}

async function submit() {
  try {
    if (isRegister.value) await auth.register({ ...form })
    else await auth.login({ email: form.email, password: form.password })
    router.push('/')
  } catch {
    
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-sm flex-col gap-3 pt-8">
    <h1 class="text-2xl font-bold"> Welcome to <span class="text-red-600">BrutalEat</span> / {{ isRegister ? 'Register' : 'Log in' }} </h1>
    <form class="flex flex-col gap-3" @submit.prevent="submit">
      <input v-if="isRegister" v-model="form.name" placeholder="Name" required class="border p-2" />
      <input v-model="form.email" type="email" placeholder="Email" required class="border p-2" />
      <input v-model="form.password" type="password" placeholder="Password (8+ characters)" required minlength="8" class="border p-2" />
      <input v-if="isRegister" v-model="form.age" type="number" placeholder="Age" required min="18" max="100" class="border p-2" />
      <p v-if="auth.error" class="text-red-600">{{ auth.error }}</p>
      <button :disabled="auth.loading" class="border-2 border-black bg-black p-2 font-bold text-white">
        {{ isRegister ? 'Create account' : 'Log in' }}
      </button>
    </form>
    <button type="button" class="border-2 border-black p-2 font-bold" @click="switchMode">
      {{ isRegister ? 'Back to log in' : 'Register' }}
    </button>
  </div>
</template>
