<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="cartStore.isOpen"
        class="cart-overlay"
        @click="cartStore.closeCart"
      >
        <Transition name="slide">
          <div v-if="cartStore.isOpen" class="cart-sidebar" @click.stop>
            <div class="cart-sidebar__header">
              <h2 class="cart-sidebar__title">Carrito de Compras</h2>
              <button class="cart-sidebar__close" @click="cartStore.closeCart">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div
              v-if="cartStore.items.length === 0"
              class="cart-sidebar__empty"
            >
              <svg
                width="64"
                height="64"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
              >
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path
                  d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"
                />
              </svg>
              <p>Tu carrito está vacío</p>
            </div>

            <div v-else class="cart-sidebar__content">
              <div class="cart-items">
                <div
                  v-for="item in cartStore.items"
                  :key="item.product.id"
                  class="cart-item"
                >
                  <img
                    :src="`https://picsum.photos/id/${item.product.id}/100/100`"
                    :alt="item.product.name"
                    class="cart-item__image"
                  />
                  <div class="cart-item__info">
                    <h3 class="cart-item__name">{{ item.product.name }}</h3>
                    <p class="cart-item__price">
                      ${{ formatPrice(item.product.price) }}
                    </p>
                    <div class="cart-item__quantity">
                      <button
                        class="quantity-btn"
                        @click="decreaseQuantity(item)"
                      >
                        -
                      </button>
                      <span class="quantity-value">{{ item.quantity }}</span>
                      <button
                        class="quantity-btn"
                        :disabled="item.quantity >= item.product.stock"
                        @click="increaseQuantity(item)"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div class="cart-item__actions">
                    <p class="cart-item__subtotal">
                      ${{ formatPrice(item.product.price * item.quantity) }}
                    </p>
                    <button
                      class="remove-btn"
                      @click="cartStore.removeItem(item.product.id)"
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                      >
                        <polyline points="3,6 5,6 21,6" />
                        <path
                          d="M19,6v14a2,2 0 0,1-2,2H7a2,2 0 0,1-2-2V6m3,0V4a2,2 0 0,1,2-2h4a2,2 0 0,1,2,2v2"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div v-if="cartStore.items.length > 0" class="cart-sidebar__footer">
              <div class="cart-total">
                <span>Total:</span>
                <span class="cart-total__amount"
                  >${{ formatPrice(cartStore.totalAmount) }}</span
                >
              </div>
              <BaseButton
                variant="primary"
                size="lg"
                class="checkout-btn"
                @click="$emit('checkout')"
              >
                Finalizar Compra
              </BaseButton>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { useCartStore, type CartItem } from '@/stores/cart';
import BaseButton from '@/components/ui/BaseButton.vue';

const cartStore = useCartStore();

defineEmits<{
  checkout: [];
}>();

function formatPrice(price: number): string {
  return price.toLocaleString('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

function increaseQuantity(item: CartItem) {
  cartStore.updateQuantity(item.product.id, item.quantity + 1);
}

function decreaseQuantity(item: CartItem) {
  cartStore.updateQuantity(item.product.id, item.quantity - 1);
}
</script>

<style scoped>
.cart-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
}

.cart-sidebar {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  max-width: 420px;
  background: #fff;
  display: flex;
  flex-direction: column;
  box-shadow: -4px 0 24px rgba(0, 0, 0, 0.15);
}

.cart-sidebar__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #e2e8f0;
}

.cart-sidebar__title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1e293b;
  margin: 0;
}

.cart-sidebar__close {
  background: none;
  border: none;
  padding: 0.25rem;
  cursor: pointer;
  color: #64748b;
  border-radius: 6px;
  transition:
    background 0.2s,
    color 0.2s;
}

.cart-sidebar__close:hover {
  background: #f1f5f9;
  color: #1e293b;
}

.cart-sidebar__empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #94a3b8;
  gap: 1rem;
}

.cart-sidebar__empty p {
  font-size: 1rem;
}

.cart-sidebar__content {
  flex: 1;
  overflow-y: auto;
  padding: 1rem;
}

.cart-items {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.cart-item {
  display: flex;
  gap: 0.75rem;
  padding: 0.75rem;
  background: #f8fafc;
  border-radius: 12px;
}

.cart-item__image {
  width: 70px;
  height: 70px;
  object-fit: cover;
  border-radius: 8px;
  flex-shrink: 0;
}

.cart-item__info {
  flex: 1;
  min-width: 0;
}

.cart-item__name {
  font-size: 0.9rem;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 0.25rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cart-item__price {
  font-size: 0.8rem;
  color: #64748b;
  margin: 0 0 0.5rem;
}

.cart-item__quantity {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.quantity-btn {
  width: 28px;
  height: 28px;
  border: 1px solid #e2e8f0;
  background: #fff;
  border-radius: 6px;
  cursor: pointer;
  font-size: 1rem;
  color: #64748b;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.quantity-btn:hover:not(:disabled) {
  background: #f1f5f9;
  color: #1e293b;
  border-color: #cbd5e1;
}

.quantity-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.quantity-value {
  font-size: 0.9rem;
  font-weight: 500;
  color: #1e293b;
  min-width: 24px;
  text-align: center;
}

.cart-item__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;
}

.cart-item__subtotal {
  font-size: 0.95rem;
  font-weight: 600;
  color: #1a1a2e;
  margin: 0;
}

.remove-btn {
  background: none;
  border: none;
  padding: 0.25rem;
  cursor: pointer;
  color: #94a3b8;
  border-radius: 6px;
  transition: all 0.2s;
}

.remove-btn:hover {
  color: #ef4444;
  background: #fef2f2;
}

.cart-sidebar__footer {
  padding: 1.25rem 1.5rem;
  border-top: 1px solid #e2e8f0;
  background: #fff;
}

.cart-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.cart-total span:first-child {
  font-size: 1rem;
  color: #64748b;
}

.cart-total__amount {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1a1a2e;
}

.checkout-btn {
  width: 100%;
}

/* Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-enter-active,
.slide-leave-active {
  transition: transform 0.3s ease;
}

.slide-enter-from,
.slide-leave-to {
  transform: translateX(100%);
}

@media (max-width: 480px) {
  .cart-sidebar {
    max-width: 100%;
  }

  .cart-sidebar__header {
    padding: 1rem;
  }

  .cart-sidebar__title {
    font-size: 1.125rem;
  }

  .cart-sidebar__content {
    padding: 0.75rem;
  }

  .cart-item {
    padding: 0.625rem;
  }

  .cart-item__image {
    width: 60px;
    height: 60px;
  }

  .quantity-btn {
    width: 36px;
    height: 36px;
  }

  .cart-sidebar__footer {
    padding: 1rem;
    padding-bottom: max(1rem, env(safe-area-inset-bottom));
  }

  .cart-total__amount {
    font-size: 1.25rem;
  }
}
</style>
