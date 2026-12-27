import { createRouter, createWebHistory } from 'vue-router'
import RestaurantListView from '@/views/RestaurantListView.vue'
import RestaurantView from '@/views/RestaurantView.vue'
import EditReviewView from '@/views/EditReviewView.vue'
import CartView from '@/views/CartView.vue'
import MyOrdersView from '@/views/MyOrdersView.vue'
import OrderView from '@/views/OrderView.vue'
import OrderDeskView from '@/views/OrderDeskView.vue'
import ManageRestaurantsView from '@/views/ManageRestaurantsView.vue'
import ManageMenuView from '@/views/ManageMenuView.vue'
import ManageDriversView from '@/views/ManageDriversView.vue'
import NotFoundView from '@/views/NotFoundView.vue'
import LoginView from '@/views/LoginView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'restaurants', component: RestaurantListView },
    { path: '/login', name: 'login', component: LoginView },
    { path: '/register', name: 'register', component: LoginView },
    { path: '/restaurants/:id', name: 'restaurant', component: RestaurantView },
    { path: '/reviews/:id/edit', name: 'edit-review', component: EditReviewView },
    { path: '/cart', name: 'cart', component: CartView },
    { path: '/orders', name: 'my-orders', component: MyOrdersView },
    { path: '/orders/:id', name: 'order', component: OrderView },
    { path: '/staff/orders', name: 'order-desk', component: OrderDeskView },
    { path: '/staff/restaurants', name: 'manage-restaurants', component: ManageRestaurantsView },
    { path: '/staff/restaurants/:id/menu', name: 'manage-menu', component: ManageMenuView },
    { path: '/staff/drivers', name: 'manage-drivers', component: ManageDriversView },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView },
  ],
})

router.beforeEach((to) => {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));
  const isAdmin = user?.role === "admin";
  const isAuthPage = to.name === "login" || to.name === "register";
  if (!token && !isAuthPage) return { name: "login" };

  // admins start on the order desk, not the customer restaurant list
  if (token && isAdmin && (isAuthPage || to.path === "/")) return { name: "order-desk" };
  if (token && isAuthPage) return { name: "restaurants" };

  // only admins can open these pages
  const adminOnly =
    to.path.startsWith("/staff/orders") ||
    to.path.startsWith("/staff/restaurants") ||
    to.path.startsWith("/staff/drivers");
  if (adminOnly && !isAdmin) return { name: "restaurants" };
});



export default router;
