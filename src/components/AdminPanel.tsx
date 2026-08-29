import React, { useState, useEffect, useMemo } from "react";
import {
  ShieldCheck,
  Package,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  Clock,
  RotateCcw,
  Truck,
  MessageSquare,
  RefreshCw,
  Search,
  ExternalLink,
  DollarSign,
  Receipt,
  Check,
  LogOut,
  ArrowLeft,
  AlertTriangle,
  ArrowUpDown,
  Filter,
  Sparkles,
  Layers,
  Minus,
  PlusCircle,
  X,
  ShieldAlert,
  Boxes,
  Eye,
} from "lucide-react";
import { Product, Order, ReturnRequest, WhatsAppNotification, ProductVariant } from "../types";
import { useAuth } from "../context/AuthContext";
import {
  fetchProductsFromStore,
  saveProductToStore,
  deleteProductFromStore,
  updateProductStockInStore,
  resetCatalogToDefault,
  deduplicateProductsList,
  fetchAllOrdersFromStore,
  updateOrderStatusInStore,
  fetchAllReturnsFromStore,
  updateReturnStatusInStore,
  updateDeliveryStatusAPI,
  updateReturnStatusAPI,
  sendWhatsAppNotificationAPI,
  sendWhatsAppReceiptAPI,
  fetchWhatsAppLogsAPI,
  seedInitialProducts,
} from "../lib/api";
import { CATEGORY_META_MAP, getCategoryIcon } from "../lib/categoryIcons";

interface AdminPanelProps {
  onExit?: () => void;
  onProductsUpdated?: () => void;
}

const ALL_SACRED_CATEGORIES = Object.keys(CATEGORY_META_MAP);

export const AdminPanel: React.FC<AdminPanelProps> = ({ onExit, onProductsUpdated }) => {
  const { logoutAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<"orders" | "returns" | "products" | "whatsapp">("orders");

  // Orders State
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Returns State
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [loadingReturns, setLoadingReturns] = useState(false);

  // Products State
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [updatingStockId, setUpdatingStockId] = useState<string | null>(null);

  // Product Filters & Search
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockStatusFilter, setStockStatusFilter] = useState<"all" | "in_stock" | "low_stock" | "out_of_stock">("all");
  const [sortBy, setSortBy] = useState<"stock_asc" | "stock_desc" | "price_asc" | "price_desc" | "name">("name");

  // WhatsApp Logs
  const [waLogs, setWaLogs] = useState<WhatsAppNotification[]>([]);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [sendingReceiptId, setSendingReceiptId] = useState<string | null>(null);
  const [receiptSentId, setReceiptSentId] = useState<string | null>(null);

  const handleSendOrderReceipt = async (order: Order) => {
    setSendingReceiptId(order.id);
    setReceiptSentId(null);
    try {
      await sendWhatsAppReceiptAPI(order);
      setReceiptSentId(order.id);
      setActionSuccess(`Itemized WhatsApp Receipt dispatched for Order #${order.id}`);
      setTimeout(() => {
        setReceiptSentId(null);
        setActionSuccess(null);
      }, 4000);
      // reload logs
      const updatedLogs = await fetchWhatsAppLogsAPI();
      setWaLogs(updatedLogs);
    } catch (e) {
      console.warn("Failed to dispatch WhatsApp receipt:", e);
    } finally {
      setSendingReceiptId(null);
    }
  };

  const loadData = async () => {
    setLoadingOrders(true);
    setLoadingReturns(true);
    setLoadingProducts(true);

    try {
      const [ordList, retList, prodList, waList] = await Promise.all([
        fetchAllOrdersFromStore(),
        fetchAllReturnsFromStore(),
        fetchProductsFromStore(),
        fetchWhatsAppLogsAPI(),
      ]);

      setOrders(ordList);
      setReturns(retList);
      const canonicalProds = deduplicateProductsList(prodList);
      setProducts(canonicalProds);
      setWaLogs(waList);
      onProductsUpdated?.();
    } catch (e) {
      console.warn("Failed loading admin data:", e);
    } finally {
      setLoadingOrders(false);
      setLoadingReturns(false);
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showNotification = (msg: string) => {
    setActionSuccess(msg);
    setTimeout(() => setActionSuccess(null), 3500);
  };

  // Order status progression handler
  const handleUpdateOrderStatus = async (
    order: Order,
    newStatus: "manifested" | "shipped" | "out_for_delivery" | "delivered"
  ) => {
    try {
      // 1. Update delivery partner API
      const locationMap: Record<string, string> = {
        shipped: "Regional Courier Sort Center, Hub-04",
        out_for_delivery: `${order.customer.city} Local Courier Delivery Center`,
        delivered: `${order.customer.city} - Customer Doorstep`,
      };

      const activityMap: Record<string, string> = {
        shipped: `Shipment dispatched via ${order.courierName}. In transit to ${order.customer.city}.`,
        out_for_delivery: `Courier delivery executive assigned. Out for delivery to customer address today.`,
        delivered: `Package successfully delivered to ${order.customer.name}.`,
      };

      await updateDeliveryStatusAPI({
        orderId: order.id,
        trackingId: order.deliveryPartnerTrackingId,
        newStatus,
        location: locationMap[newStatus] || order.customer.city,
        activity: activityMap[newStatus] || `Status progressed to ${newStatus}`,
      });

      // 2. Update Firestore Order document
      await updateOrderStatusInStore(order.id, newStatus);

      // 3. Dispatch WhatsApp Notification on real status-change event
      await sendWhatsAppNotificationAPI({
        phone: order.customer.phone,
        customerName: order.customer.name,
        eventType: newStatus,
        orderId: order.id,
        trackingId: order.deliveryPartnerTrackingId,
        courierName: order.courierName,
        amount: order.totalAmount,
      });

      showNotification(`Order #${order.id} updated to ${newStatus.toUpperCase()} & WhatsApp alert dispatched!`);
      loadData();
    } catch (err: any) {
      alert("Status update failed: " + err.message);
    }
  };

  // Return status progression handler
  const handleUpdateReturnStatus = async (
    ret: ReturnRequest,
    newStatus: "return_requested" | "pickup_scheduled" | "picked_up" | "received" | "refund_processed"
  ) => {
    try {
      const locationMap: Record<string, string> = {
        pickup_scheduled: `${ret.customer.city} Reverse Logistics Hub`,
        picked_up: `${ret.customer.address}, ${ret.customer.city}`,
        received: "Central Warehouse Quality Inspection Center, Mumbai",
        refund_processed: "Razorpay Payment Gateway Server",
      };

      const activityMap: Record<string, string> = {
        pickup_scheduled: `Doorstep reverse pickup slot scheduled with ${ret.courierName}.`,
        picked_up: `Return item collected by courier executive from customer doorstep.`,
        received: `Return parcel received at central QA hub. Verification approved.`,
        refund_processed: `Refund of ₹${ret.refundAmount} issued back to original Razorpay payment method.`,
      };

      // 1. Update Delivery Partner Return API
      await updateReturnStatusAPI({
        returnId: ret.id,
        newStatus,
        location: locationMap[newStatus],
        activity: activityMap[newStatus],
      });

      // 2. Update Firestore Return document
      await updateReturnStatusInStore(ret.id, newStatus, {
        status: newStatus,
        location: locationMap[newStatus],
        timestamp: new Date().toISOString(),
        activity: activityMap[newStatus],
      });

      // 3. Dispatch WhatsApp notification on real return status event
      await sendWhatsAppNotificationAPI({
        phone: ret.customer.phone,
        customerName: ret.customer.name,
        eventType: newStatus,
        orderId: ret.orderId,
        returnId: ret.id,
        trackingId: ret.returnShipmentTrackingId,
        courierName: ret.courierName,
        amount: ret.refundAmount,
      });

      showNotification(`Return #${ret.id} transitioned to ${newStatus.toUpperCase()} & WhatsApp sent!`);
      loadData();
    } catch (err: any) {
      alert("Return update failed: " + err.message);
    }
  };

  // Quick Inline Stock Update Handler
  const handleQuickStockUpdate = async (productId: string, newStock: number) => {
    const validStock = Math.max(0, Math.floor(newStock));
    setUpdatingStockId(productId);
    try {
      // 1. Optimistic UI update
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, stock: validStock } : p))
      );

      // 2. Sync to Firestore
      await updateProductStockInStore(productId, validStock);
      showNotification(`Stock count updated to ${validStock} units.`);
      onProductsUpdated?.();
    } catch (err: any) {
      console.error("Failed to update stock:", err);
      showNotification("Failed to update stock quantity.");
      loadData();
    } finally {
      setUpdatingStockId(null);
    }
  };

  // Product Save Handler (Add & Edit)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    if (!editingProduct.name.trim()) {
      alert("Please enter a valid product name.");
      return;
    }

    try {
      const sanitizedProduct: Product = {
        ...editingProduct,
        name: editingProduct.name.trim(),
        category: editingProduct.category.trim() || "Daily Pooja Needs",
        stock: Math.max(0, Number(editingProduct.stock) || 0),
        price: Math.max(1, Number(editingProduct.price) || 1),
        originalPrice: editingProduct.originalPrice ? Math.max(editingProduct.price, Number(editingProduct.originalPrice)) : undefined,
        images: editingProduct.images.length > 0 && editingProduct.images[0].trim()
          ? editingProduct.images
          : ["https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=800&q=80"],
        sku: editingProduct.sku?.trim() || `SKU-${Date.now().toString().slice(-6)}`,
        rating: editingProduct.rating || 4.8,
        ratingsCount: editingProduct.ratingsCount || 124,
      };

      await saveProductToStore(sanitizedProduct);
      showNotification(
        isNewProduct
          ? `Product "${sanitizedProduct.name}" added with ${sanitizedProduct.stock} in stock!`
          : `Product "${sanitizedProduct.name}" & stock updated successfully!`
      );
      setEditingProduct(null);
      setIsNewProduct(false);
      await loadData();
    } catch (err: any) {
      alert("Failed to save product in Firestore: " + err.message);
    }
  };

  // Product Delete Handler with Custom Modal
  const handleConfirmDeleteProduct = async () => {
    if (!productToDelete) return;
    setIsDeleting(true);
    try {
      await deleteProductFromStore(productToDelete.id);
      showNotification(`"${productToDelete.name}" permanently deleted from catalog.`);
      setProductToDelete(null);
      await loadData();
    } catch (err: any) {
      alert("Failed to delete product: " + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  // Stock inventory metrics
  const totalProducts = products.length;
  const totalStockUnits = useMemo(() => products.reduce((acc, p) => acc + (p.stock || 0), 0), [products]);
  const lowStockProductsCount = useMemo(() => products.filter((p) => (p.stock || 0) > 0 && (p.stock || 0) <= 5).length, [products]);
  const outOfStockProductsCount = useMemo(() => products.filter((p) => (p.stock || 0) === 0).length, [products]);

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    let list = [...products];

    // Search query filter
    if (productSearchQuery.trim()) {
      const q = productSearchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q)
      );
    }

    // Category filter
    if (categoryFilter !== "all") {
      list = list.filter((p) => p.category.toLowerCase() === categoryFilter.toLowerCase());
    }

    // Stock Status filter
    if (stockStatusFilter === "in_stock") {
      list = list.filter((p) => (p.stock || 0) > 5);
    } else if (stockStatusFilter === "low_stock") {
      list = list.filter((p) => (p.stock || 0) > 0 && (p.stock || 0) <= 5);
    } else if (stockStatusFilter === "out_of_stock") {
      list = list.filter((p) => (p.stock || 0) === 0);
    }

    // Sort
    list.sort((a, b) => {
      if (sortBy === "stock_asc") return (a.stock || 0) - (b.stock || 0);
      if (sortBy === "stock_desc") return (b.stock || 0) - (a.stock || 0);
      if (sortBy === "price_asc") return a.price - b.price;
      if (sortBy === "price_desc") return b.price - a.price;
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [products, productSearchQuery, categoryFilter, stockStatusFilter, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header Banner */}
      <div className="bg-stone-900 text-white rounded-3xl p-6 sm:p-8 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-amber-400" />
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              E-Commerce Management Console
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-stone-300 mt-1">
            Manage product catalog, advance logistics lifecycle via Delivery Partner API, and monitor WhatsApp event dispatches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <button
            onClick={loadData}
            className="px-3.5 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Data
          </button>
          <button
            onClick={() => {
              logoutAdmin();
              if (onExit) onExit();
            }}
            className="px-3.5 py-2 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Lock & Exit Admin
          </button>
        </div>
      </div>

      {actionSuccess && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-950 text-xs sm:text-sm font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-5 h-5 text-emerald-700" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-stone-200 mb-8 overflow-x-auto scrollbar-none gap-2">
        <button
          id="admin-tab-orders"
          onClick={() => setActiveTab("orders")}
          className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition whitespace-nowrap flex items-center gap-2 ${
            activeTab === "orders"
              ? "border-stone-900 text-stone-900"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <Package className="w-4 h-4" />
          Customer Orders ({orders.length})
        </button>

        <button
          id="admin-tab-returns"
          onClick={() => setActiveTab("returns")}
          className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition whitespace-nowrap flex items-center gap-2 ${
            activeTab === "returns"
              ? "border-stone-900 text-stone-900"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <RotateCcw className="w-4 h-4" />
          Return Requests ({returns.length})
        </button>

        <button
          id="admin-tab-products"
          onClick={() => setActiveTab("products")}
          className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition whitespace-nowrap flex items-center gap-2 ${
            activeTab === "products"
              ? "border-stone-900 text-stone-900"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <Plus className="w-4 h-4" />
          Product Catalog ({products.length})
        </button>

        <button
          id="admin-tab-whatsapp"
          onClick={() => setActiveTab("whatsapp")}
          className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition whitespace-nowrap flex items-center gap-2 ${
            activeTab === "whatsapp"
              ? "border-emerald-600 text-emerald-800 font-bold"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          <MessageSquare className="w-4 h-4 text-emerald-600" />
          WhatsApp Dispatches ({waLogs.length})
        </button>
      </div>

      {/* 1. ORDERS TAB */}
      {activeTab === "orders" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-stone-900">
              Placed Orders & Delivery Partner Dispatch
            </h2>
            <span className="text-xs text-stone-500">
              Advance courier state to trigger real WhatsApp notifications to customers
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="text-center py-12 bg-stone-50 rounded-2xl border border-dashed border-stone-300 text-stone-500 text-xs">
              No customer orders placed yet. Place an order through checkout to test.
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="bg-white rounded-2xl border border-stone-200 p-6 shadow-2xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-stone-900 text-base">
                        #{ord.id}
                      </span>
                      <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
                        ₹{ord.totalAmount.toLocaleString("en-IN")} • Razorpay Paid
                      </span>
                    </div>
                    <span className="text-xs text-stone-500">
                      {new Date(ord.createdAt).toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <span className="text-stone-400 block uppercase font-bold text-[10px]">
                        Customer Details
                      </span>
                      <p className="font-bold text-stone-800 mt-0.5">{ord.customer.name}</p>
                      <p className="text-stone-500 font-mono">{ord.customer.phone}</p>
                      <p className="text-stone-500 truncate">{ord.customer.address}, {ord.customer.city}</p>
                    </div>

                    <div>
                      <span className="text-stone-400 block uppercase font-bold text-[10px]">
                        Delivery Partner Telemetry
                      </span>
                      <p className="font-bold text-stone-800 mt-0.5">{ord.courierName}</p>
                      <p className="font-mono text-stone-600">AWB: {ord.deliveryPartnerTrackingId}</p>
                    </div>

                    <div>
                      <span className="text-stone-400 block uppercase font-bold text-[10px]">
                        Current Logistics Status
                      </span>
                      <span className="font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 mt-1 inline-block uppercase text-[11px]">
                        {ord.currentStatus.replace(/_/g, " ")}
                      </span>
                    </div>
                  </div>

                  {/* Status Progression Controls (Triggers Partner API & WhatsApp notification) */}
                  <div className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleSendOrderReceipt(ord)}
                        disabled={sendingReceiptId === ord.id}
                        className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-semibold rounded-lg transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        title="Send / resend itemized digital tax receipt to customer WhatsApp"
                      >
                        {sendingReceiptId === ord.id ? (
                          <>
                            <span className="w-3 h-3 border-2 border-emerald-800 border-t-transparent rounded-full animate-spin" />
                            Sending Receipt...
                          </>
                        ) : receiptSentId === ord.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                            Receipt Sent!
                          </>
                        ) : (
                          <>
                            <Receipt className="w-3.5 h-3.5 text-emerald-700" />
                            🧾 Send WhatsApp Receipt
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-stone-700 mr-1">
                        Advance Status:
                      </span>
                      <button
                        onClick={() => handleUpdateOrderStatus(ord, "shipped")}
                        disabled={ord.currentStatus === "shipped" || ord.currentStatus === "out_for_delivery" || ord.currentStatus === "delivered"}
                        className="px-3 py-1.5 bg-stone-100 hover:bg-stone-900 hover:text-white disabled:opacity-40 text-stone-800 text-xs font-semibold rounded-lg transition cursor-pointer"
                      >
                        📦 Mark Shipped
                      </button>
                      <button
                        onClick={() => handleUpdateOrderStatus(ord, "out_for_delivery")}
                        disabled={ord.currentStatus === "out_for_delivery" || ord.currentStatus === "delivered"}
                        className="px-3 py-1.5 bg-stone-100 hover:bg-stone-900 hover:text-white disabled:opacity-40 text-stone-800 text-xs font-semibold rounded-lg transition cursor-pointer"
                      >
                        🚚 Out for Delivery
                      </button>
                      <button
                        onClick={() => handleUpdateOrderStatus(ord, "delivered")}
                        disabled={ord.currentStatus === "delivered"}
                        className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-700 hover:text-white disabled:opacity-40 text-emerald-800 text-xs font-semibold rounded-lg transition border border-emerald-200 cursor-pointer"
                      >
                        🎉 Mark Delivered
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. RETURNS TAB */}
      {activeTab === "returns" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-stone-900">
              Return Requests & Reverse Courier Management
            </h2>
            <span className="text-xs text-stone-500">
              Progress reverse pickup stages and process Razorpay refunds
            </span>
          </div>

          {returns.length === 0 ? (
            <div className="text-center py-12 bg-stone-50 rounded-2xl border border-dashed border-stone-300 text-stone-500 text-xs">
              No return requests submitted yet.
            </div>
          ) : (
            <div className="space-y-4">
              {returns.map((ret) => (
                <div
                  key={ret.id}
                  className="bg-white rounded-2xl border border-stone-200 p-6 shadow-2xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-stone-900 text-base">
                        #{ret.id}
                      </span>
                      <span className="text-xs bg-stone-100 text-stone-800 px-2 py-0.5 rounded font-mono">
                        Linked: Order #{ret.orderId}
                      </span>
                      <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
                        Refund: ₹{ret.refundAmount.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <span className="text-xs text-stone-500">
                      Requested on {new Date(ret.createdAt).toLocaleDateString("en-IN")}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <span className="text-stone-400 block uppercase font-bold text-[10px]">
                        Customer & Address
                      </span>
                      <p className="font-bold text-stone-800 mt-0.5">{ret.customer.name}</p>
                      <p className="text-stone-500 font-mono">{ret.customer.phone}</p>
                      <p className="text-stone-500">{ret.customer.address}, {ret.customer.city}</p>
                    </div>

                    <div>
                      <span className="text-stone-400 block uppercase font-bold text-[10px]">
                        Reason & Reverse Courier
                      </span>
                      <p className="font-semibold text-stone-800 mt-0.5">{ret.reason}</p>
                      <p className="font-mono text-stone-500">Reverse AWB: {ret.returnShipmentTrackingId}</p>
                      <p className="text-stone-500">{ret.courierName}</p>
                    </div>

                    <div>
                      <span className="text-stone-400 block uppercase font-bold text-[10px]">
                        Current Return Stage
                      </span>
                      <span className="font-bold text-amber-900 bg-amber-50 px-2.5 py-1 rounded border border-amber-200 mt-1 inline-block uppercase text-[11px]">
                        {ret.currentStatus.replace(/_/g, " ")}
                      </span>
                    </div>
                  </div>

                  {/* Return Stage Controls */}
                  <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-bold text-stone-700">
                      Advance Return Pipeline (Fires WhatsApp message):
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleUpdateReturnStatus(ret, "pickup_scheduled")}
                        disabled={ret.currentStatus !== "return_requested"}
                        className="px-3 py-1.5 bg-stone-100 hover:bg-stone-900 hover:text-white disabled:opacity-40 text-stone-800 text-xs font-semibold rounded-lg transition"
                      >
                        📅 Schedule Pickup
                      </button>
                      <button
                        onClick={() => handleUpdateReturnStatus(ret, "picked_up")}
                        disabled={ret.currentStatus !== "pickup_scheduled"}
                        className="px-3 py-1.5 bg-stone-100 hover:bg-stone-900 hover:text-white disabled:opacity-40 text-stone-800 text-xs font-semibold rounded-lg transition"
                      >
                        📦 Mark Picked Up
                      </button>
                      <button
                        onClick={() => handleUpdateReturnStatus(ret, "received")}
                        disabled={ret.currentStatus !== "picked_up"}
                        className="px-3 py-1.5 bg-stone-100 hover:bg-stone-900 hover:text-white disabled:opacity-40 text-stone-800 text-xs font-semibold rounded-lg transition"
                      >
                        🏢 Receive at Warehouse
                      </button>
                      <button
                        onClick={() => handleUpdateReturnStatus(ret, "refund_processed")}
                        disabled={ret.currentStatus !== "received"}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-40 text-xs font-bold rounded-lg transition shadow-xs"
                      >
                        💰 Process Refund
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. PRODUCT CATALOG & STOCK QUANTITY MANAGEMENT */}
      {activeTab === "products" && (
        <div className="space-y-6">
          {/* Header & Primary Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-stone-200 shadow-xs">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-stone-900 flex items-center gap-2">
                <Boxes className="w-5 h-5 text-amber-700" />
                Inventory & Stock Management
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Add new products, delete obsolete items, and manage live stock quantities across all 18 authentic Vedic categories in Firestore.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={async () => {
                  if (confirm("Reset catalog to canonical initial products? This cleans duplicates and restores canonical inventory.")) {
                    await resetCatalogToDefault();
                    await loadData();
                    showNotification("Canonical catalog and inventory restored successfully!");
                  }
                }}
                className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                title="Purge all repeated or duplicate documents and restore canonical products"
              >
                <RefreshCw className="w-3.5 h-3.5 text-stone-600" /> Reset & Deduplicate
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingProduct({
                    id: `prod_${Date.now()}`,
                    name: "",
                    description: "",
                    category: "Varalaxmi Vratham",
                    price: 999,
                    originalPrice: 1499,
                    stock: 25,
                    images: [
                      "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=800&q=80",
                    ],
                    variants: [
                      { id: "v_pack", name: "Package Size", options: ["Standard Pack", "Grand Puja Box"] },
                    ],
                    sku: `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
                    isFeatured: true,
                    isBestseller: false,
                    material: "Certified Sacred Puja Grade",
                    highlights: ["100% Vedic Authentic", "Sanctified & Pure", "Fast Dispatch"],
                  });
                  setIsNewProduct(true);
                }}
                className="px-4 py-2 bg-[#18181B] hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add New Product
              </button>
            </div>
          </div>

          {/* Real-time Inventory Health Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div
              onClick={() => setStockStatusFilter("all")}
              className={`p-4 rounded-2xl border transition cursor-pointer ${
                stockStatusFilter === "all"
                  ? "bg-stone-900 text-white border-stone-900 shadow-xs"
                  : "bg-white text-stone-900 border-stone-200 hover:border-stone-400"
              }`}
            >
              <span className={`text-[11px] font-bold uppercase tracking-wider block ${stockStatusFilter === "all" ? "text-stone-300" : "text-stone-400"}`}>
                Total Products
              </span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-black">{totalProducts}</span>
                <span className={`text-xs ${stockStatusFilter === "all" ? "text-stone-300" : "text-stone-500"}`}>
                  SKUs active
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl border bg-white border-stone-200 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block">
                Total Available Units
              </span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-black text-emerald-700">{totalStockUnits}</span>
                <span className="text-xs text-stone-500">Live units</span>
              </div>
            </div>

            <div
              onClick={() => setStockStatusFilter("low_stock")}
              className={`p-4 rounded-2xl border transition cursor-pointer ${
                stockStatusFilter === "low_stock"
                  ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                  : "bg-amber-50/70 border-amber-200 text-amber-950 hover:bg-amber-100"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider block ${stockStatusFilter === "low_stock" ? "text-amber-100" : "text-amber-800"}`}>
                  Low Stock (1-5)
                </span>
                {lowStockProductsCount > 0 && (
                  <span className={`w-2 h-2 rounded-full animate-ping ${stockStatusFilter === "low_stock" ? "bg-white" : "bg-amber-500"}`} />
                )}
              </div>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-black">{lowStockProductsCount}</span>
                <span className={`text-xs ${stockStatusFilter === "low_stock" ? "text-amber-100" : "text-amber-700"}`}>
                  Needs reorder
                </span>
              </div>
            </div>

            <div
              onClick={() => setStockStatusFilter("out_of_stock")}
              className={`p-4 rounded-2xl border transition cursor-pointer ${
                stockStatusFilter === "out_of_stock"
                  ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                  : "bg-rose-50/70 border-rose-200 text-rose-950 hover:bg-rose-100"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider block ${stockStatusFilter === "out_of_stock" ? "text-rose-100" : "text-rose-800"}`}>
                  Out of Stock (0)
                </span>
                {outOfStockProductsCount > 0 && (
                  <span className={`w-2 h-2 rounded-full animate-pulse ${stockStatusFilter === "out_of_stock" ? "bg-white" : "bg-rose-500"}`} />
                )}
              </div>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-black">{outOfStockProductsCount}</span>
                <span className={`text-xs ${stockStatusFilter === "out_of_stock" ? "text-rose-100" : "text-rose-700"}`}>
                  Restock required
                </span>
              </div>
            </div>
          </div>

          {/* Search, Category Filter, and Sorting Controls */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              {/* Search Field */}
              <div className="sm:col-span-5 relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by product name, SKU, or keyword..."
                  value={productSearchQuery}
                  onChange={(e) => setProductSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-900 placeholder:text-stone-400 focus:outline-hidden focus:border-stone-900 focus:bg-white transition"
                />
                {productSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setProductSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 text-xs p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Category Filter */}
              <div className="sm:col-span-4">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-800 font-medium focus:outline-hidden focus:border-stone-900 focus:bg-white transition"
                >
                  <option value="all">All Sacred Categories (18)</option>
                  {ALL_SACRED_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sort By */}
              <div className="sm:col-span-3">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-800 font-medium focus:outline-hidden focus:border-stone-900 focus:bg-white transition"
                >
                  <option value="name">Sort: Name (A to Z)</option>
                  <option value="stock_asc">Sort: Stock (Low to High)</option>
                  <option value="stock_desc">Sort: Stock (High to Low)</option>
                  <option value="price_asc">Sort: Price (Low to High)</option>
                  <option value="price_desc">Sort: Price (High to Low)</option>
                </select>
              </div>
            </div>

            {/* Quick stock pill filters */}
            <div className="flex items-center gap-2 pt-2 border-t border-stone-100 flex-wrap text-xs">
              <span className="text-stone-400 font-semibold text-[11px]">Stock Status:</span>
              <button
                type="button"
                onClick={() => setStockStatusFilter("all")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  stockStatusFilter === "all"
                    ? "bg-stone-900 text-white"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                }`}
              >
                All ({products.length})
              </button>
              <button
                type="button"
                onClick={() => setStockStatusFilter("in_stock")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  stockStatusFilter === "in_stock"
                    ? "bg-emerald-700 text-white"
                    : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                }`}
              >
                🟢 In Stock &gt;5 ({products.filter((p) => (p.stock || 0) > 5).length})
              </button>
              <button
                type="button"
                onClick={() => setStockStatusFilter("low_stock")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  stockStatusFilter === "low_stock"
                    ? "bg-amber-600 text-white"
                    : "bg-amber-50 text-amber-800 hover:bg-amber-100"
                }`}
              >
                🟡 Low Stock 1-5 ({lowStockProductsCount})
              </button>
              <button
                type="button"
                onClick={() => setStockStatusFilter("out_of_stock")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  stockStatusFilter === "out_of_stock"
                    ? "bg-rose-600 text-white"
                    : "bg-rose-50 text-rose-800 hover:bg-rose-100"
                }`}
              >
                🔴 Out of Stock 0 ({outOfStockProductsCount})
              </button>
            </div>
          </div>

          {/* Product Items List / Grid */}
          {loadingProducts ? (
            <div className="py-20 text-center bg-white rounded-2xl border border-stone-200">
              <RefreshCw className="w-6 h-6 text-stone-400 animate-spin mx-auto mb-2" />
              <p className="text-xs text-stone-500 font-medium">Syncing inventory with Firestore...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-2xl border border-dashed border-stone-300 p-8 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto text-xl">
                📦
              </div>
              <h3 className="text-sm font-bold text-stone-800">No products match your filter</h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Try clearing search terms, adjusting stock filter status, or click "Add New Product" to expand your catalog.
              </p>
              <button
                type="button"
                onClick={() => {
                  setProductSearchQuery("");
                  setCategoryFilter("all");
                  setStockStatusFilter("all");
                }}
                className="px-4 py-2 bg-stone-900 text-white text-xs font-bold rounded-xl hover:bg-stone-800 transition"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((p) => {
                const stock = p.stock || 0;
                const isOutOfStock = stock === 0;
                const isLowStock = stock > 0 && stock <= 5;
                const isUpdatingThis = updatingStockId === p.id;

                return (
                  <div
                    key={p.id}
                    className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col justify-between shadow-2xs hover:shadow-sm transition-all"
                  >
                    <div>
                      {/* Product Header Row: Category Badge & SKU */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="text-[10px] font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/60 uppercase tracking-wider truncate max-w-[65%]">
                          {p.category}
                        </span>
                        <span className="text-[10px] font-mono font-semibold text-stone-400 shrink-0">
                          {p.sku || `#${p.id.slice(-6)}`}
                        </span>
                      </div>

                      {/* Product Thumbnail & Details */}
                      <div className="flex gap-3.5 items-start">
                        <div className="w-20 h-20 rounded-xl overflow-hidden bg-stone-100 shrink-0 border border-stone-100 relative group">
                          <img
                            src={p.images[0] || "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=400&q=80"}
                            alt={p.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=400&q=80";
                            }}
                          />
                          {p.isFeatured && (
                            <span className="absolute bottom-1 left-1 bg-amber-500 text-white text-[8px] font-black px-1 rounded uppercase">
                              TOP
                            </span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-stone-900 text-sm line-clamp-2 leading-snug">
                            {p.name}
                          </h4>
                          <div className="mt-1 flex items-baseline gap-2">
                            <span className="font-bold text-stone-900 text-sm">
                              ₹{p.price.toLocaleString("en-IN")}
                            </span>
                            {p.originalPrice && p.originalPrice > p.price && (
                              <span className="text-[11px] text-stone-400 line-through">
                                ₹{p.originalPrice.toLocaleString("en-IN")}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Stock Status Health Badge */}
                      <div className="mt-3.5 pt-3 border-t border-stone-100">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[11px] font-bold text-stone-600">Available Stock:</span>
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                              isOutOfStock
                                ? "bg-rose-100 text-rose-800 border border-rose-200"
                                : isLowStock
                                ? "bg-amber-100 text-amber-800 border border-amber-200"
                                : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isOutOfStock ? "bg-rose-600" : isLowStock ? "bg-amber-600" : "bg-emerald-600"
                              }`}
                            />
                            {isOutOfStock
                              ? "Out of Stock (0)"
                              : isLowStock
                              ? `${stock} Units Left (Low)`
                              : `${stock} Units In Stock`}
                          </span>
                        </div>

                        {/* Inline Quick Stock Quantity Adjuster */}
                        <div className="bg-stone-50 rounded-xl p-2 border border-stone-200 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleQuickStockUpdate(p.id, stock - 1)}
                              disabled={stock <= 0 || isUpdatingThis}
                              className="w-7 h-7 bg-white hover:bg-stone-200 disabled:opacity-30 border border-stone-300 rounded-lg text-xs font-bold flex items-center justify-center transition cursor-pointer text-stone-800"
                              title="Decrease stock by 1"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>

                            <input
                              type="number"
                              min={0}
                              value={stock}
                              onChange={(e) => {
                                const val = parseInt(e.target.value);
                                if (!isNaN(val)) {
                                  handleQuickStockUpdate(p.id, val);
                                }
                              }}
                              className="w-14 text-center py-1 bg-white border border-stone-300 rounded-lg text-xs font-mono font-bold text-stone-900 focus:outline-hidden focus:border-stone-900"
                            />

                            <button
                              type="button"
                              onClick={() => handleQuickStockUpdate(p.id, stock + 1)}
                              disabled={isUpdatingThis}
                              className="w-7 h-7 bg-white hover:bg-stone-200 border border-stone-300 rounded-lg text-xs font-bold flex items-center justify-center transition cursor-pointer text-stone-800"
                              title="Increase stock by 1"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Quick restock shortcut buttons */}
                          <div className="flex items-center gap-1 text-[11px]">
                            <button
                              type="button"
                              onClick={() => handleQuickStockUpdate(p.id, stock + 5)}
                              disabled={isUpdatingThis}
                              className="px-2 py-1 bg-white hover:bg-stone-200 text-stone-700 font-bold rounded-lg border border-stone-300 transition text-[10px] cursor-pointer"
                              title="Quick Restock +5"
                            >
                              +5
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickStockUpdate(p.id, stock + 10)}
                              disabled={isUpdatingThis}
                              className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-lg border border-emerald-200 transition text-[10px] cursor-pointer"
                              title="Quick Restock +10"
                            >
                              +10
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Footer Actions: Edit & Delete */}
                    <div className="mt-3.5 pt-2.5 border-t border-stone-100 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(p);
                          setIsNewProduct(false);
                        }}
                        className="px-3 py-1.5 bg-stone-100 hover:bg-stone-900 hover:text-white text-stone-800 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Edit Product
                      </button>

                      <button
                        type="button"
                        onClick={() => setProductToDelete(p)}
                        className="px-3 py-1.5 text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer transition"
                        title="Delete product from catalog"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ADD / EDIT PRODUCT MODAL DIALOG */}
          {editingProduct && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center border-b border-stone-100 pb-4">
                  <div>
                    <h3 className="font-bold text-stone-900 text-base sm:text-lg flex items-center gap-2">
                      {isNewProduct ? (
                        <>
                          <PlusCircle className="w-5 h-5 text-amber-700" /> Add New Catalog Product
                        </>
                      ) : (
                        <>
                          <Edit2 className="w-5 h-5 text-amber-700" /> Edit Product & Manage Stock
                        </>
                      )}
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Configure details, pricing, and live inventory quantity in Firestore.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(null);
                      setIsNewProduct(false);
                    }}
                    className="p-1.5 text-stone-400 hover:text-stone-800 rounded-xl hover:bg-stone-100 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
                  {/* Title & SKU */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="font-bold text-stone-700 block mb-1">
                        Product Title <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Pure German Silver Astalakshmi Kalasam"
                        value={editingProduct.name}
                        onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-medium text-stone-900 focus:outline-hidden focus:border-stone-900 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-stone-700 block mb-1">SKU / Item Code</label>
                      <input
                        type="text"
                        placeholder="e.g. SKU-GS-402"
                        value={editingProduct.sku || ""}
                        onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-mono text-stone-800 focus:outline-hidden focus:border-stone-900 focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Category & Stock Management Block */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-stone-50 rounded-2xl border border-stone-200">
                    <div>
                      <label className="font-bold text-stone-800 block mb-1">
                        Sacred Category <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={editingProduct.category}
                        onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs font-semibold text-stone-900 focus:outline-hidden focus:border-stone-900"
                      >
                        {ALL_SACRED_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-stone-800 block mb-1">
                        Available Stock Quantity <span className="text-rose-500">*</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          required
                          min={0}
                          value={editingProduct.stock}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              stock: Math.max(0, parseInt(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs font-mono font-bold text-stone-900 focus:outline-hidden focus:border-stone-900"
                        />
                        <div className="flex gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingProduct({
                                ...editingProduct,
                                stock: (editingProduct.stock || 0) + 10,
                              })
                            }
                            className="px-2 py-2 bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold rounded-lg text-[10px]"
                          >
                            +10
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingProduct({
                                ...editingProduct,
                                stock: (editingProduct.stock || 0) + 25,
                              })
                            }
                            className="px-2 py-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold rounded-lg text-[10px]"
                          >
                            +25
                          </button>
                        </div>
                      </div>
                      <span className="text-[10px] text-stone-500 mt-1 block">
                        Customers cannot buy more units than this available quantity.
                      </span>
                    </div>
                  </div>

                  {/* Pricing (Selling Price & Original MRP) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-stone-700 block mb-1">
                        Selling Price (₹ INR) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={editingProduct.price}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            price: Math.max(1, parseInt(e.target.value) || 0),
                          })
                        }
                        className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-mono font-bold text-stone-900 focus:outline-hidden focus:border-stone-900 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-stone-700 block mb-1">
                        MRP / Original Price (₹) (Optional Discount)
                      </label>
                      <input
                        type="number"
                        min={editingProduct.price}
                        placeholder="e.g. 1999"
                        value={editingProduct.originalPrice || ""}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            originalPrice: parseInt(e.target.value) || undefined,
                          })
                        }
                        className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-mono text-stone-900 focus:outline-hidden focus:border-stone-900 focus:bg-white"
                      />
                      {editingProduct.originalPrice && editingProduct.originalPrice > editingProduct.price && (
                        <span className="text-[10px] text-emerald-600 font-bold mt-0.5 block">
                          Savings displayed: {Math.round(((editingProduct.originalPrice - editingProduct.price) / editingProduct.originalPrice) * 100)}% OFF
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Image URLs & Thumbnail Preview */}
                  <div className="space-y-2">
                    <label className="font-bold text-stone-700 block">
                      Primary Product Image URL <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex gap-3 items-center">
                      <input
                        type="url"
                        required
                        placeholder="https://images.unsplash.com/..."
                        value={editingProduct.images[0] || ""}
                        onChange={(e) => {
                          const newImages = [...editingProduct.images];
                          newImages[0] = e.target.value;
                          setEditingProduct({ ...editingProduct, images: newImages });
                        }}
                        className="flex-1 px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-mono text-stone-800 focus:outline-hidden focus:border-stone-900 focus:bg-white"
                      />
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-stone-100 border border-stone-200 shrink-0">
                        {editingProduct.images[0] && (
                          <img
                            src={editingProduct.images[0]}
                            alt="Preview"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=200&q=80";
                            }}
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="font-bold text-stone-700 block mb-1">Product Description</label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Detailed spiritual description, purpose, and significance..."
                      value={editingProduct.description}
                      onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-hidden focus:border-stone-900 focus:bg-white leading-relaxed"
                    />
                  </div>

                  {/* Material & Specifications */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-stone-700 block mb-1">Material / Sacred Origin</label>
                      <input
                        type="text"
                        placeholder="e.g. Pure German Silver / Certified Brass"
                        value={editingProduct.material || ""}
                        onChange={(e) => setEditingProduct({ ...editingProduct, material: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-800 focus:outline-hidden focus:border-stone-900 focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-stone-700 block mb-1">Dimensions / Weight</label>
                      <input
                        type="text"
                        placeholder="e.g. Height: 6 Inches, Weight: 350g"
                        value={editingProduct.dimensions || ""}
                        onChange={(e) => setEditingProduct({ ...editingProduct, dimensions: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-800 focus:outline-hidden focus:border-stone-900 focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Badges & Flags */}
                  <div className="flex items-center gap-6 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={!!editingProduct.isFeatured}
                        onChange={(e) => setEditingProduct({ ...editingProduct, isFeatured: e.target.checked })}
                        className="rounded border-stone-300 text-stone-900 focus:ring-0 w-4 h-4 cursor-pointer"
                      />
                      <span className="font-bold text-stone-800 text-xs">Featured in Festive Highlights</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={!!editingProduct.isBestseller}
                        onChange={(e) => setEditingProduct({ ...editingProduct, isBestseller: e.target.checked })}
                        className="rounded border-stone-300 text-stone-900 focus:ring-0 w-4 h-4 cursor-pointer"
                      />
                      <span className="font-bold text-stone-800 text-xs">Bestseller Badge</span>
                    </label>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-end gap-3 pt-4 border-t border-stone-100">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(null);
                        setIsNewProduct(false);
                      }}
                      className="px-5 py-2.5 border border-stone-300 rounded-xl font-bold text-stone-700 hover:bg-stone-100 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-[#18181B] hover:bg-stone-800 text-white rounded-xl font-bold shadow-xs transition cursor-pointer"
                    >
                      {isNewProduct ? "Create Product & Set Stock" : "Save Changes to Firestore"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* SAFE PRODUCT DELETE CONFIRMATION MODAL */}
          {productToDelete && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto text-xl">
                  <Trash2 className="w-6 h-6 text-rose-600" />
                </div>

                <div className="text-center">
                  <h3 className="text-base font-bold text-stone-900">Delete Product Permanently?</h3>
                  <p className="text-xs text-stone-500 mt-1">
                    This action will remove the product and its inventory from the Firestore database.
                  </p>
                </div>

                {/* Product Summary Preview */}
                <div className="bg-stone-50 rounded-2xl p-3.5 border border-stone-200 flex items-center gap-3">
                  <img
                    src={productToDelete.images[0] || "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=200&q=80"}
                    alt={productToDelete.name}
                    className="w-12 h-12 rounded-xl object-cover border border-stone-200 shrink-0"
                  />
                  <div className="min-w-0 text-left">
                    <p className="font-bold text-stone-900 text-xs truncate">{productToDelete.name}</p>
                    <p className="text-[11px] text-stone-500">
                      Category: <span className="font-semibold text-stone-700">{productToDelete.category}</span>
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Current Stock: <span className="font-mono font-bold text-stone-800">{productToDelete.stock} units</span>
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => setProductToDelete(null)}
                    className="flex-1 px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={handleConfirmDeleteProduct}
                    className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {isDeleting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Deleting...
                      </>
                    ) : (
                      "Delete Product"
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. WHATSAPP AUDIT LOGS TAB */}
      {activeTab === "whatsapp" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-emerald-600" />
                Dispatched WhatsApp Notifications Log
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Real status-change notifications dispatched to customers via WhatsApp Business API.
              </p>
            </div>
            <button
              onClick={async () => {
                const logs = await fetchWhatsAppLogsAPI();
                setWaLogs(logs);
              }}
              className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className="w-3 h-3" /> Refresh Logs
            </button>
          </div>

          {waLogs.length === 0 ? (
            <div className="text-center py-12 bg-stone-50 rounded-2xl border border-dashed border-stone-300 text-stone-500 text-xs">
              No WhatsApp messages logged yet. Place an order or advance status to see notifications.
            </div>
          ) : (
            <div className="space-y-3">
              {waLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 flex flex-col sm:flex-row items-start justify-between gap-4 shadow-2xs"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl mt-0.5 shrink-0 border border-emerald-200">
                      <MessageSquare className="w-4 h-4 fill-emerald-600" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-xs text-stone-900">
                          {log.phone}
                        </span>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold uppercase">
                          {log.template.replace(/_/g, " ")}
                        </span>
                        {log.orderId && (
                          <span className="text-[10px] bg-stone-100 text-stone-700 px-1.5 py-0.5 rounded font-mono">
                            Order: #{log.orderId}
                          </span>
                        )}
                        {log.returnId && (
                          <span className="text-[10px] bg-amber-50 text-amber-800 px-1.5 py-0.5 rounded font-mono">
                            Return: #{log.returnId}
                          </span>
                        )}
                      </div>
                      <pre className="text-xs text-stone-700 bg-stone-50 p-2.5 rounded-lg whitespace-pre-wrap font-sans border border-stone-100 leading-relaxed max-w-2xl">
                        {log.message}
                      </pre>
                    </div>
                  </div>

                  <div className="text-right text-[11px] text-stone-400 shrink-0 self-end sm:self-auto">
                    <span className="text-emerald-700 font-bold block mb-0.5">✓✓ Delivered</span>
                    <span>
                      {new Date(log.timestamp).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
