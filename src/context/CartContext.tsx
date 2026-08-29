import React, { createContext, useContext, useState, useEffect } from "react";
import { CartItem, Product } from "../types";
import { useAuth } from "./AuthContext";

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, selectedVariants: Record<string, string>, quantity?: number) => boolean;
  removeFromCart: (productId: string, variantKey?: string) => void;
  updateQuantity: (productId: string, quantity: number, variantKey?: string) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  shippingFee: number;
  grandTotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function getVariantKey(variants: Record<string, string>): string {
  return Object.entries(variants)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v}`)
    .join("|");
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, openAuthModal } = useAuth();

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem("myproducts_cart");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("myproducts_cart", JSON.stringify(cart));
  }, [cart]);

  const addToCart = (
    product: Product,
    selectedVariants: Record<string, string>,
    quantity = 1
  ): boolean => {
    if (!user) {
      openAuthModal(`Please sign in or create an account to add "${product.name}" to your shopping bag.`);
      return false;
    }

    setCart((prev) => {
      const targetVariantKey = getVariantKey(selectedVariants);
      const existingIndex = prev.findIndex(
        (item) =>
          item.productId === product.id &&
          getVariantKey(item.selectedVariants) === targetVariantKey
      );

      if (existingIndex > -1) {
        const next = [...prev];
        const newQty = Math.min(next[existingIndex].quantity + quantity, product.stock);
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: newQty,
        };
        return next;
      } else {
        const newItem: CartItem = {
          productId: product.id,
          name: product.name,
          price: product.price,
          image: product.images[0] || "",
          quantity: Math.min(quantity, product.stock),
          selectedVariants,
          maxStock: product.stock,
        };
        return [...prev, newItem];
      }
    });

    return true;
  };

  const removeFromCart = (productId: string, variantKey?: string) => {
    setCart((prev) =>
      prev.filter((item) => {
        if (item.productId !== productId) return true;
        if (variantKey !== undefined) {
          return getVariantKey(item.selectedVariants) !== variantKey;
        }
        return false;
      })
    );
  };

  const updateQuantity = (productId: string, quantity: number, variantKey?: string) => {
    if (quantity <= 0) {
      removeFromCart(productId, variantKey);
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.productId === productId) {
          if (variantKey === undefined || getVariantKey(item.selectedVariants) === variantKey) {
            return {
              ...item,
              quantity: Math.min(quantity, item.maxStock),
            };
          }
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem("myproducts_cart");
  };

  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const shippingFee = subtotal > 1999 || subtotal === 0 ? 0 : 99; // Free shipping over ₹1999
  const grandTotal = subtotal + shippingFee;

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal,
        shippingFee,
        grandTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within a CartProvider");
  return context;
}
