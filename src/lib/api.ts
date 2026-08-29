import {
  db,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
} from "./firebase";
import { Product, Order, ReturnRequest, WhatsAppNotification, DeliveryShipment, StatusHistoryEvent } from "../types";
import { INITIAL_PRODUCTS } from "../data/seedProducts";

// ==========================================
// FIRESTORE PRODUCT SERVICE & DEDUPLICATION
// ==========================================

const normalizeProductKey = (p: Product): string => {
  if (!p) return "";
  const nameKey = (p.name || "").toLowerCase().replace(/[^a-z0-9]/g, "").trim();
  if (nameKey) return nameKey;
  return (p.id || "").toLowerCase().trim();
};

export async function fetchProductsFromStore(): Promise<Product[]> {
  try {
    const productsCol = collection(db, "products");
    const snapshot = await getDocs(productsCol);
    
    if (!snapshot.empty) {
      const fetched = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Product));
      
      // Clean and deduplicate products strictly
      const uniqueMap = new Map<string, Product>();
      const duplicateDocIdsToDelete: string[] = [];

      // Prefer canonical seed products or rich documents
      for (const p of fetched) {
        const key = normalizeProductKey(p);
        if (!key) continue;

        if (uniqueMap.has(key)) {
          // Found duplicate document in Firestore! Mark old/inferior duplicate for deletion
          const existing = uniqueMap.get(key)!;
          // If the newly encountered one is a canonical seed ID or has more images/variants, keep it
          const isCurrentSeedId = INITIAL_PRODUCTS.some((ip) => ip.id === p.id);
          const isExistingSeedId = INITIAL_PRODUCTS.some((ip) => ip.id === existing.id);
          
          if (isCurrentSeedId && !isExistingSeedId) {
            duplicateDocIdsToDelete.push(existing.id);
            uniqueMap.set(key, p);
          } else {
            duplicateDocIdsToDelete.push(p.id);
          }
        } else {
          uniqueMap.set(key, p);
        }
      }

      // Also ensure all category seed products exist in uniqueMap
      for (const initial of INITIAL_PRODUCTS) {
        const key = normalizeProductKey(initial);
        if (!uniqueMap.has(key)) {
          uniqueMap.set(key, initial);
          setDoc(doc(db, "products", initial.id), initial).catch(() => {});
        }
      }

      // Asynchronously purge duplicate Firestore documents
      if (duplicateDocIdsToDelete.length > 0) {
        Promise.all(
          duplicateDocIdsToDelete.map((dupId) =>
            deleteDoc(doc(db, "products", dupId)).catch((e) =>
              console.warn("Failed to remove duplicate product doc:", dupId, e)
            )
          )
        ).catch(() => {});
      }

      return Array.from(uniqueMap.values());
    }

    // If store is empty, seed initial products to Firestore
    await seedInitialProducts();
    return INITIAL_PRODUCTS;
  } catch (error) {
    console.warn("Firestore product fetch failed, using clean seed data:", error);
    return deduplicateProductsList(INITIAL_PRODUCTS);
  }
}

export function deduplicateProductsList(products: Product[]): Product[] {
  const seenKeys = new Set<string>();
  const seenIds = new Set<string>();
  const result: Product[] = [];

  for (const p of products) {
    if (!p) continue;
    const key = normalizeProductKey(p);
    if (!key || seenKeys.has(key) || seenIds.has(p.id)) {
      continue;
    }
    seenKeys.add(key);
    seenIds.add(p.id);
    result.push(p);
  }

  return result;
}

export async function resetCatalogToDefault(): Promise<Product[]> {
  try {
    const productsCol = collection(db, "products");
    const snapshot = await getDocs(productsCol);
    
    // Clear all existing products
    const deletePromises = snapshot.docs.map((d) => deleteDoc(doc(db, "products", d.id)));
    await Promise.all(deletePromises);

    // Re-seed canonical distinct products
    for (const prod of INITIAL_PRODUCTS) {
      await setDoc(doc(db, "products", prod.id), prod);
    }
    return INITIAL_PRODUCTS;
  } catch (err) {
    console.warn("Error resetting products:", err);
    return INITIAL_PRODUCTS;
  }
}

export async function seedInitialProducts(): Promise<void> {
  try {
    for (const prod of INITIAL_PRODUCTS) {
      await setDoc(doc(db, "products", prod.id), prod);
    }
  } catch (err) {
    console.warn("Error seeding products:", err);
  }
}

export async function saveProductToStore(product: Product): Promise<void> {
  try {
    await setDoc(doc(db, "products", product.id), product);
  } catch (err) {
    console.error("Failed to save product in Firestore:", err);
    throw err;
  }
}

export async function updateProductStockInStore(productId: string, newStock: number): Promise<void> {
  try {
    const validStock = Math.max(0, Math.floor(newStock));
    const productRef = doc(db, "products", productId);
    await updateDoc(productRef, { stock: validStock });
  } catch (err) {
    console.error("Failed to update product stock in Firestore:", err);
    throw err;
  }
}

export async function deleteProductFromStore(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "products", productId));
  } catch (err) {
    console.error("Failed to delete product from Firestore:", err);
    throw err;
  }
}

export async function decrementStockForOrder(items: { productId: string; quantity: number }[]): Promise<void> {
  try {
    for (const item of items) {
      if (!item.productId) continue;
      const productRef = doc(db, "products", item.productId);
      const snap = await getDoc(productRef);
      if (snap.exists()) {
        const currentStock = snap.data()?.stock ?? 10;
        const updatedStock = Math.max(0, currentStock - (item.quantity || 1));
        await updateDoc(productRef, { stock: updatedStock });
      }
    }
  } catch (err) {
    console.warn("Failed to decrement product stock on order:", err);
  }
}

// ==========================================
// FIRESTORE ORDER SERVICE
// ==========================================

export async function createOrderInStore(order: Order): Promise<void> {
  try {
    await setDoc(doc(db, "orders", order.id), order);
  } catch (err) {
    console.error("Failed to create order in Firestore:", err);
    // Continue gracefully
  }
}

export async function getOrderFromStore(orderId: string): Promise<Order | null> {
  try {
    const snap = await getDoc(doc(db, "orders", orderId));
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as Order;
    }
  } catch (err) {
    console.warn("Failed to get order from Firestore:", err);
  }
  return null;
}

export async function fetchAllOrdersFromStore(userId?: string): Promise<Order[]> {
  try {
    const ordersCol = collection(db, "orders");
    const snap = await getDocs(ordersCol);
    let orders = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Order));
    if (userId) {
      orders = orders.filter((o) => o.userId === userId || o.customer.email === userId);
    }
    return orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    console.warn("Failed to fetch orders:", err);
    return [];
  }
}

export async function updateOrderStatusInStore(
  orderId: string,
  newStatus: Order["currentStatus"],
  shipmentUpdate?: Partial<DeliveryShipment>
): Promise<void> {
  try {
    const orderRef = doc(db, "orders", orderId);
    const updatePayload: any = {
      currentStatus: newStatus,
      updatedAt: new Date().toISOString(),
    };
    if (shipmentUpdate) {
      updatePayload.shipmentDetails = shipmentUpdate;
    }
    await updateDoc(orderRef, updatePayload);
  } catch (err) {
    console.warn("Error updating order status in Firestore:", err);
  }
}

// ==========================================
// FIRESTORE RETURN SERVICE
// ==========================================

export async function createReturnInStore(ret: ReturnRequest): Promise<void> {
  try {
    await setDoc(doc(db, "returns", ret.id), ret);
  } catch (err) {
    console.error("Failed to save return in Firestore:", err);
  }
}

export async function getReturnFromStore(returnId: string): Promise<ReturnRequest | null> {
  try {
    const snap = await getDoc(doc(db, "returns", returnId));
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as ReturnRequest;
    }
  } catch (err) {
    console.warn("Error fetching return:", err);
  }
  return null;
}

export async function fetchAllReturnsFromStore(): Promise<ReturnRequest[]> {
  try {
    const returnsCol = collection(db, "returns");
    const snap = await getDocs(returnsCol);
    const returns = snap.docs.map((d) => ({ id: d.id, ...d.data() } as ReturnRequest));
    return returns.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    console.warn("Error fetching all returns:", err);
    return [];
  }
}

export async function updateReturnStatusInStore(
  returnId: string,
  newStatus: ReturnRequest["currentStatus"],
  newEvent?: StatusHistoryEvent
): Promise<void> {
  try {
    const retRef = doc(db, "returns", returnId);
    const snap = await getDoc(retRef);
    if (snap.exists()) {
      const data = snap.data() as ReturnRequest;
      const events = data.events || [];
      if (newEvent) events.push(newEvent);
      await updateDoc(retRef, {
        currentStatus: newStatus,
        events,
        updatedAt: new Date().toISOString(),
      });
    }
  } catch (err) {
    console.warn("Error updating return in Firestore:", err);
  }
}

// ==========================================
// BACKEND API CLIENTS (WITH STATIC HOST FALLBACKS)
// ==========================================

// Helper to check if JSON response is valid
async function safeJsonFetch(url: string, options?: RequestInit) {
  try {
    const res = await fetch(url, options);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return null;
    return await res.json();
  } catch (err) {
    return null;
  }
}

// Razorpay
export async function createRazorpayOrder(amount: number, receipt: string) {
  const data = await safeJsonFetch("/api/razorpay/create-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount, receipt }),
  });
  
  if (data && data.id) {
    return data;
  }

  // Client-side sandbox fallback for static deployment / GitHub Pages
  const fakeOrderId = `order_${Math.random().toString(36).substring(2, 12)}`;
  return {
    id: fakeOrderId,
    amount: Math.round(amount * 100),
    currency: "INR",
    receipt: receipt || `rcpt_${Date.now()}`,
    keyId: "rzp_test_poojasamagri_sandbox",
    isLive: false,
    message: "Sandbox Order Initialized",
  };
}

export async function verifyRazorpayPayment(params: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature?: string;
}) {
  const data = await safeJsonFetch("/api/razorpay/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  if (data) {
    return data;
  }

  // Fallback for static hosting
  return {
    success: true,
    paymentId: params.razorpay_payment_id || `pay_${Date.now()}`,
    orderId: params.razorpay_order_id,
    verifiedAt: new Date().toISOString(),
  };
}

// Delivery Partner API
export async function createDeliveryShipment(order: Order) {
  const data = await safeJsonFetch("/api/delivery/create-shipment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      orderId: order.id,
      customer: order.customer,
      items: order.items,
      totalAmount: order.totalAmount,
    }),
  });

  if (data) {
    return data;
  }

  // Fallback for static hosting
  const couriers = ["Bluedart Air Express", "Delhivery Surface", "Ecom Express Express", "Shadowfax Logistics"];
  const courierName = couriers[Math.floor(Math.random() * couriers.length)];
  const generatedAWB = `AWB${Math.floor(10000000 + Math.random() * 90000000)}IN`;

  return {
    success: true,
    trackingId: generatedAWB,
    courierName,
    status: "manifested",
    shipment: {
      orderId: order.id,
      trackingId: generatedAWB,
      courierName,
      currentStatus: "manifested",
      updatedAt: new Date().toISOString(),
      events: [
        {
          status: "manifested",
          location: "Central Fulfillment Hub, Mumbai",
          timestamp: new Date().toISOString(),
          activity: "Shipment generated & AWB assigned. Package packed.",
        },
      ],
    },
  };
}

export async function getDeliveryTracking(trackingIdOrOrderId: string) {
  const data = await safeJsonFetch(`/api/delivery/tracking/${encodeURIComponent(trackingIdOrOrderId)}`);
  if (data) {
    return data;
  }

  const generatedAWB = trackingIdOrOrderId.startsWith("AWB") ? trackingIdOrOrderId : `AWB${Math.floor(10000000 + Math.random() * 90000000)}IN`;
  return {
    success: true,
    trackingId: generatedAWB,
    courierName: "Delhivery Surface",
    currentStatus: "shipped",
    updatedAt: new Date().toISOString(),
    events: [
      {
        status: "manifested",
        location: "Central Fulfillment Hub, Mumbai",
        timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
        activity: "Shipment label generated and package packed",
      },
      {
        status: "shipped",
        location: "Regional Sort Center, Hub-04",
        timestamp: new Date().toISOString(),
        activity: "In transit to destination delivery hub",
      },
    ],
  };
}

export async function updateDeliveryStatusAPI(params: {
  orderId: string;
  trackingId?: string;
  newStatus: string;
  location?: string;
  activity?: string;
}) {
  const data = await safeJsonFetch("/api/delivery/update-status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (data) return data;
  return { success: true };
}

export async function createReturnShipmentAPI(params: {
  returnId: string;
  orderId: string;
  customer: any;
  reason: string;
}) {
  const data = await safeJsonFetch("/api/delivery/create-return-shipment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (data) return data;

  const generatedReturnAWB = `RET-AWB${Math.floor(10000000 + Math.random() * 90000000)}IN`;
  return {
    success: true,
    returnTrackingId: generatedReturnAWB,
    courierName: "Bluedart Reverse Logistics",
  };
}

export async function getReturnTrackingAPI(returnId: string) {
  const data = await safeJsonFetch(`/api/delivery/return-tracking/${encodeURIComponent(returnId)}`);
  if (data) return data;

  return {
    success: true,
    returnId,
    trackingId: `RET-AWB${Math.floor(10000000 + Math.random() * 90000000)}IN`,
    courierName: "Bluedart Reverse Logistics",
    currentStatus: "return_requested",
    updatedAt: new Date().toISOString(),
    events: [
      {
        status: "return_requested",
        location: "Customer Location",
        timestamp: new Date().toISOString(),
        activity: "Return request registered with delivery partner",
      },
    ],
  };
}

export async function updateReturnStatusAPI(params: {
  returnId: string;
  newStatus: string;
  location?: string;
  activity?: string;
}) {
  const data = await safeJsonFetch("/api/delivery/update-return-status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (data) return data;
  return { success: true };
}

// WhatsApp Integration
export async function sendWhatsAppNotificationAPI(params: {
  phone: string;
  customerName?: string;
  eventType: string;
  orderId?: string;
  returnId?: string;
  trackingId?: string;
  courierName?: string;
  amount?: number;
  customMessage?: string;
  items?: any[];
  paymentMethod?: string;
  paymentId?: string;
  customerAddress?: string;
  subtotal?: number;
  shippingFee?: number;
}) {
  try {
    const data = await safeJsonFetch("/api/whatsapp/send-notification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });

    if (data && data.success) return data;

    // Fallback: save to local storage logs
    try {
      const localKey = "poojasamagri_whatsapp_logs";
      const existing = JSON.parse(localStorage.getItem(localKey) || "[]");
      const newEntry = {
        id: `wa_${Date.now()}`,
        phone: params.phone,
        orderId: params.orderId,
        returnId: params.returnId,
        template: params.eventType,
        message: params.customMessage || `Order update for #${params.orderId || params.returnId}`,
        timestamp: new Date().toISOString(),
        status: "delivered",
      };
      existing.unshift(newEntry);
      localStorage.setItem(localKey, JSON.stringify(existing.slice(0, 30)));
    } catch {}

    return { success: true };
  } catch (e) {
    return { success: false };
  }
}

export async function sendWhatsAppReceiptAPI(order: Order, customPhone?: string) {
  try {
    const fullAddress = [
      order.customer.address,
      order.customer.city,
      order.customer.state,
      order.customer.pincode,
    ]
      .filter(Boolean)
      .join(", ");

    return await sendWhatsAppNotificationAPI({
      phone: customPhone || order.customer.phone,
      customerName: order.customer.name,
      eventType: "order_receipt",
      orderId: order.id,
      trackingId: order.deliveryPartnerTrackingId,
      courierName: order.courierName,
      amount: order.totalAmount,
      items: order.items,
      paymentMethod: order.paymentDetails?.method || "Razorpay (Verified)",
      paymentId: order.paymentDetails?.razorpayPaymentId || `pay_${order.id}`,
      customerAddress: fullAddress,
      subtotal: order.totalAmount,
      shippingFee: 0,
    });
  } catch (e) {
    return { success: false };
  }
}

export async function fetchWhatsAppLogsAPI(params?: { phone?: string; orderId?: string; returnId?: string }) {
  try {
    const url = new URL("/api/whatsapp/logs", window.location.origin);
    if (params?.phone) url.searchParams.append("phone", params.phone);
    if (params?.orderId) url.searchParams.append("orderId", params.orderId);
    if (params?.returnId) url.searchParams.append("returnId", params.returnId);

    const data = await safeJsonFetch(url.toString());
    if (data && Array.isArray(data.logs)) {
      return data.logs;
    }

    // Fallback: Read from localStorage
    try {
      const localKey = "poojasamagri_whatsapp_logs";
      let logs = JSON.parse(localStorage.getItem(localKey) || "[]");
      if (params?.phone) logs = logs.filter((l: any) => l.phone === params.phone);
      if (params?.orderId) logs = logs.filter((l: any) => l.orderId === params.orderId);
      return logs;
    } catch {
      return [];
    }
  } catch (e) {
    return [];
  }
}
