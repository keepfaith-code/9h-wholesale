"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Product, User } from "@/lib/types";

export interface CartItem {
  product: Product;
  quantity: number;
}

interface RfqContextValue {
  items: CartItem[];
  addItem: (product: Product, quantity?: number) => void;
  updateQty: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  totalItems: number;
  user: Omit<User, "password"> | null;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const RfqContext = createContext<RfqContextValue | null>(null);

export function getTierPrice(product: Product, qty: number): number {
  if (!product.priceTiers || product.priceTiers.length === 0) return product.basePrice;
  const sorted = [...product.priceTiers].sort((a, b) => b.minQty - a.minQty);
  const match = sorted.find((t) => qty >= t.minQty);
  return match ? match.price : product.basePrice;
}

export function RfqProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [user, setUser] = useState<Omit<User, "password"> | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("9h_rfq_cart");
      if (saved) setItems(JSON.parse(saved));
    } catch {
      // ignore
    }
    refreshUser();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("9h_rfq_cart", JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  async function refreshUser() {
    try {
      const res = await fetch("/api/auth");
      const data = await res.json();
      setUser(data.user || null);
    } catch {
      setUser(null);
    }
  }

  async function logout() {
    await fetch("/api/auth", { method: "DELETE" });
    setUser(null);
  }

  function addItem(product: Product, quantity?: number) {
    const qtyToAdd = Math.max(quantity ?? product.moq, product.moq);
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + qtyToAdd } : i
        );
      }
      return [...prev, { product, quantity: qtyToAdd }];
    });
  }

  function updateQty(productId: string, quantity: number) {
    setItems((prev) =>
      prev.map((i) =>
        i.product.id === productId
          ? { ...i, quantity: Math.max(i.product.moq, quantity) }
          : i
      )
    );
  }

  function removeItem(productId: string) {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  }

  function clearCart() {
    setItems([]);
  }

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <RfqContext.Provider
      value={{
        items,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        totalItems,
        user,
        refreshUser,
        logout,
      }}
    >
      {children}
    </RfqContext.Provider>
  );
}

export function useRfq() {
  const ctx = useContext(RfqContext);
  if (!ctx) throw new Error("useRfq must be used within RfqProvider");
  return ctx;
}
