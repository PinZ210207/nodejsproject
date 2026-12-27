<script setup>
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";

const auth = useAuthStore();
const router = useRouter();

function logout() {
  auth.logout();
  router.push("/login");
}
</script>

<template>
  <nav
    v-if="auth.isAuthenticated"
    class="flex flex-wrap items-center gap-4 border-b-2 border-black p-4 font-bold"
  >
    <!-- Customer links: admins don't see these -->
    <template v-if="!auth.isAdmin">
      <RouterLink
        to="/"
        class="px-2 py-1"
        active-class=""
        exact-active-class="bg-red-600 text-white"
        >Restaurants</RouterLink
      >
      <RouterLink
        to="/cart"
        class="px-2 py-1"
        active-class="bg-red-600 text-white"
        >Cart</RouterLink
      >
      <RouterLink
        to="/orders"
        class="px-2 py-1"
        active-class="bg-red-600 text-white"
        >My orders</RouterLink
      >
    </template>
    <RouterLink
      v-if="auth.isAdmin"
      to="/staff/orders"
      class="px-2 py-1"
      active-class="bg-red-600 text-white"
      >Order desk</RouterLink
    >
    <RouterLink
      v-if="auth.isAdmin"
      to="/staff/restaurants"
      class="px-2 py-1"
      active-class="bg-red-600 text-white"
      >Manage restaurants</RouterLink
    >
    <RouterLink
      v-if="auth.isAdmin"
      to="/staff/drivers"
      class="px-2 py-1"
      active-class="bg-red-600 text-white"
      >Drivers</RouterLink
    >
    <div class="ml-auto flex items-center gap-3">
      <span>Hi, {{ auth.user?.name }}</span>
      <button class="border-2 border-black px-3 py-1" @click="logout">
        Log out
      </button>
    </div>
  </nav>
  <main class="w-full px-6 py-4 lg:px-16">
    <RouterView />
  </main>
</template>
