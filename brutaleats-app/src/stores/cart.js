import { defineStore } from 'pinia'

const saved = JSON.parse(localStorage.getItem('cart')) || { restaurantId: null, items: [] }

export const useCartStore = defineStore('cart', {
  state: () => saved,
  getters: {
    count: (state) => state.items.reduce((sum, i) => sum + i.quantity, 0),
    total: (state) => state.items.reduce((sum, i) => sum + i.price * i.quantity, 0),
  },
  actions: {
    add(item) {
      // one cart holds food from one restaurant only
      if (this.restaurantId !== item.restaurant) {
        this.items = []
        this.restaurantId = item.restaurant
      }
      const found = this.items.find((i) => i.menuItem === item._id)
      if (found) found.quantity++
      else this.items.push({ menuItem: item._id, name: item.name, price: item.price, quantity: 1 })
      this.save()
    },
    setQuantity(id, quantity) {
      const item = this.items.find((i) => i.menuItem === id)
      if (item) item.quantity = quantity
      this.items = this.items.filter((i) => i.quantity > 0)
      this.save()
    },
    clear() {
      this.items = []
      this.restaurantId = null
      this.save()
    },
    save() {
      localStorage.setItem('cart', JSON.stringify({ restaurantId: this.restaurantId, items: this.items }))
    },
  },
})