import React, { useState, useEffect } from "react";
import {
  Package,
  Truck,
  CheckCircle,
  Clock,
  MapPin,
  RefreshCw,
  RotateCcw,
  MessageSquare,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Receipt,
  Send,
  Check,
} from "lucide-react";
import { Order, DeliveryShipment, StatusHistoryEvent } from "../types";
import { getDeliveryTracking, fetchAllOrdersFromStore, sendWhatsAppReceiptAPI } from "../lib/api";
import { useAuth } from "../context/AuthContext";

interface OrderTrackingPageProps {
  initialOrderId?: string;
  onRequestReturn: (order: Order) => void;
  onOpenWhatsAppDrawer: () => void;
}

export const OrderTrackingPage: React.FC<OrderTrackingPageProps> = ({
  initialOrderId,
  onRequestReturn,
  onOpenWhatsAppDrawer,
}) => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(initialOrderId || null);
  const [shipmentData, setShipmentData] = useState<DeliveryShipment | null>(null);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingTracking, setLoadingTracking] = useState(false);
  const [sendingReceiptId, setSendingReceiptId] = useState<string | null>(null);
  const [receiptSentSuccess, setReceiptSentSuccess] = useState<string | null>(null);

  // Load orders
  const loadOrders = async () => {
    setLoadingOrders(true);
    const list = await fetchAllOrdersFromStore(user?.uid);
    setOrders(list);
    if (!selectedOrderId && list.length > 0) {
      setSelectedOrderId(list[0].id);
    }
    setLoadingOrders(false);
  };

  const handleSendWhatsAppReceipt = async (order: Order) => {
    setSendingReceiptId(order.id);
    setReceiptSentSuccess(null);
    try {
      await sendWhatsAppReceiptAPI(order);
      setReceiptSentSuccess(order.id);
      setTimeout(() => setReceiptSentSuccess(null), 4000);
    } catch (e) {
      console.warn("Failed to send receipt:", e);
    } finally {
      setSendingReceiptId(null);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [user]);

  // Load tracking details from Delivery Partner API
  const fetchTracking = async (trackingId: string, orderId: string) => {
    setLoadingTracking(true);
    try {
      const data = await getDeliveryTracking(trackingId || orderId);
      if (data.success) {
        setShipmentData({
          trackingId: data.trackingId,
          courierName: data.courierName,
          currentStatus: data.currentStatus,
          updatedAt: data.updatedAt,
          events: data.events || [],
        });
      }
    } catch (e) {
      console.warn("Could not fetch delivery partner tracking:", e);
    } finally {
      setLoadingTracking(false);
    }
  };

  const selectedOrder = orders.find((o) => o.id === selectedOrderId);

  useEffect(() => {
    if (selectedOrder) {
      fetchTracking(selectedOrder.deliveryPartnerTrackingId, selectedOrder.id);
    }
  }, [selectedOrderId, selectedOrder?.deliveryPartnerTrackingId]);

  const stages = [
    { key: "manifested", label: "Order Manifested", desc: "AWB Generated & Packed" },
    { key: "shipped", label: "Dispatched & In Transit", desc: "Courier Transit Hub" },
    { key: "out_for_delivery", label: "Out for Delivery", desc: "Courier Executive on Way" },
    { key: "delivered", label: "Delivered", desc: "Handed over to Customer" },
  ];

  const getStageIndex = (status: string) => {
    const idx = stages.findIndex((s) => s.key === status);
    return idx >= 0 ? idx : 0;
  };

  const currentStageIndex = getStageIndex(
    shipmentData?.currentStatus || selectedOrder?.currentStatus || "manifested"
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8 pb-4 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
            Order Tracking & History
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Real-time live status pulled directly from our Generic Delivery Partner Logistics API.
          </p>
        </div>
        <button
          onClick={onOpenWhatsAppDrawer}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 hover:bg-emerald-100 transition self-start sm:self-auto"
        >
          <MessageSquare className="w-4 h-4 fill-emerald-600 text-emerald-600" />
          View WhatsApp Status Logs
        </button>
      </div>

      {loadingOrders ? (
        <div className="text-center py-16 text-stone-500">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-stone-400" />
          <p className="text-xs font-semibold">Loading orders from Firestore...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 bg-stone-50 rounded-2xl border border-dashed border-stone-300">
          <Package className="w-10 h-10 text-stone-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-stone-800">No orders found</h3>
          <p className="text-xs text-stone-500 mt-1">
            You haven't placed any orders yet. Add items from the catalog to place an order.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Orders List (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <h2 className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">
              Your Orders ({orders.length})
            </h2>
            <div className="space-y-3 max-h-160 overflow-y-auto pr-1">
              {orders.map((ord) => {
                const isSelected = ord.id === selectedOrderId;
                return (
                  <div
                    key={ord.id}
                    id={`order-item-${ord.id}`}
                    onClick={() => setSelectedOrderId(ord.id)}
                    className={`p-4 rounded-xl border transition cursor-pointer ${
                      isSelected
                        ? "bg-stone-900 text-white border-stone-900 shadow-md"
                        : "bg-white text-stone-800 border-stone-200 hover:border-stone-400"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-mono font-bold">#{ord.id}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        }`}
                      >
                        {ord.currentStatus.replace(/_/g, " ")}
                      </span>
                    </div>

                    <div className="text-xs space-y-1">
                      <p className={isSelected ? "text-stone-300" : "text-stone-500"}>
                        {ord.items.length} items • ₹{ord.totalAmount.toLocaleString("en-IN")}
                      </p>
                      <p className={`font-mono text-[11px] truncate ${isSelected ? "text-stone-400" : "text-stone-400"}`}>
                        AWB: {ord.deliveryPartnerTrackingId}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-stone-200/30 flex items-center justify-between text-[11px]">
                      <span className={isSelected ? "text-stone-400" : "text-stone-400"}>
                        {new Date(ord.createdAt).toLocaleDateString("en-IN", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Detailed Live Tracking Visualizer (8 cols) */}
          <div className="lg:col-span-8">
            {selectedOrder && (
              <div className="space-y-6">
                {/* Header Card */}
                <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-2xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-extrabold text-stone-900 font-mono">
                          Order #{selectedOrder.id}
                        </h2>
                        <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
                          Razorpay Paid
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Placed on {new Date(selectedOrder.createdAt).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                      <button
                        id="tracking-send-receipt-btn"
                        onClick={() => handleSendWhatsAppReceipt(selectedOrder)}
                        disabled={sendingReceiptId === selectedOrder.id}
                        className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-semibold rounded-lg transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        title="Send official digital tax invoice to customer's WhatsApp"
                      >
                        {sendingReceiptId === selectedOrder.id ? (
                          <>
                            <span className="w-3 h-3 border-2 border-emerald-800 border-t-transparent rounded-full animate-spin" />
                            Sending Receipt...
                          </>
                        ) : receiptSentSuccess === selectedOrder.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                            Receipt Sent!
                          </>
                        ) : (
                          <>
                            <Receipt className="w-3.5 h-3.5 text-emerald-700" />
                            Send WhatsApp Receipt
                          </>
                        )}
                      </button>

                      <button
                        id="refresh-tracking-btn"
                        onClick={() =>
                          fetchTracking(selectedOrder.deliveryPartnerTrackingId, selectedOrder.id)
                        }
                        disabled={loadingTracking}
                        className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-lg transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${loadingTracking ? "animate-spin" : ""}`} />
                        Sync Tracking API
                      </button>
                    </div>
                  </div>

                  {/* Delivery Partner Meta */}
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div>
                      <span className="text-stone-400 block text-[10px] uppercase font-bold">
                        Delivery Partner
                      </span>
                      <span className="font-bold text-stone-800 mt-0.5 block">
                        {shipmentData?.courierName || selectedOrder.courierName}
                      </span>
                    </div>

                    <div>
                      <span className="text-stone-400 block text-[10px] uppercase font-bold">
                        Tracking AWB
                      </span>
                      <span className="font-mono font-bold text-stone-900 mt-0.5 block truncate">
                        {shipmentData?.trackingId || selectedOrder.deliveryPartnerTrackingId}
                      </span>
                    </div>

                    <div>
                      <span className="text-stone-400 block text-[10px] uppercase font-bold">
                        Destination
                      </span>
                      <span className="font-semibold text-stone-800 mt-0.5 block">
                        {selectedOrder.customer.city}, {selectedOrder.customer.pincode}
                      </span>
                    </div>

                    <div>
                      <span className="text-stone-400 block text-[10px] uppercase font-bold">
                        Current Status
                      </span>
                      <span className="font-bold text-emerald-700 mt-0.5 block uppercase">
                        {(shipmentData?.currentStatus || selectedOrder.currentStatus).replace(/_/g, " ")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Progress Bar Timeline */}
                <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-2xs">
                  <h3 className="text-sm font-bold text-stone-900 mb-6 flex items-center gap-2">
                    <Truck className="w-4 h-4 text-stone-800" />
                    Shipment Progress Timeline
                  </h3>

                  <div className="relative">
                    {/* Connecting line */}
                    <div className="absolute top-4 left-6 right-6 h-0.5 bg-stone-200 -z-0 hidden sm:block">
                      <div
                        className="h-full bg-stone-900 transition-all duration-500"
                        style={{
                          width: `${(currentStageIndex / (stages.length - 1)) * 100}%`,
                        }}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 relative z-10">
                      {stages.map((stage, idx) => {
                        const isCompleted = idx <= currentStageIndex;
                        const isCurrent = idx === currentStageIndex;

                        return (
                          <div key={stage.key} className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition shrink-0 ${
                                isCompleted
                                  ? "bg-stone-900 text-white"
                                  : "bg-stone-100 text-stone-400 border border-stone-300"
                              }`}
                            >
                              {isCompleted ? <CheckCircle className="w-4 h-4" /> : idx + 1}
                            </div>
                            <div>
                              <p
                                className={`text-xs font-bold ${
                                  isCurrent ? "text-stone-900" : isCompleted ? "text-stone-700" : "text-stone-400"
                                }`}
                              >
                                {stage.label}
                              </p>
                              <p className="text-[10px] text-stone-400 mt-0.5">{stage.desc}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Return Eligibility Banner if Delivered */}
                  {(shipmentData?.currentStatus === "delivered" || selectedOrder.currentStatus === "delivered") && (
                    <div className="mt-8 pt-5 border-t border-stone-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-amber-50/70 p-4 rounded-xl border border-amber-200">
                      <div className="flex items-start gap-3">
                        <RotateCcw className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-xs font-bold text-amber-950">
                            Delivered Order — Returns Available
                          </h4>
                          <p className="text-[11px] text-amber-800 mt-0.5">
                            Need a replacement or refund? You can request a hassle-free return with reverse courier pickup.
                          </p>
                        </div>
                      </div>
                      <button
                        id="order-request-return-btn"
                        onClick={() => onRequestReturn(selectedOrder)}
                        className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-lg transition whitespace-nowrap shadow-xs"
                      >
                        Request Return
                      </button>
                    </div>
                  )}
                </div>

                {/* Real-Time Logistics Event History */}
                <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-2xs">
                  <h3 className="text-sm font-bold text-stone-900 mb-4 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-stone-800" />
                    Delivery Partner Activity Feed
                  </h3>

                  <div className="space-y-4">
                    {shipmentData?.events && shipmentData.events.length > 0 ? (
                      shipmentData.events.map((evt, i) => (
                        <div key={i} className="flex items-start gap-3 text-xs">
                          <div className="w-2 h-2 rounded-full bg-stone-900 mt-1.5 shrink-0" />
                          <div className="flex-1">
                            <p className="font-bold text-stone-900">{evt.activity}</p>
                            <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-0.5">
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" /> {evt.location}
                              </span>
                              <span>•</span>
                              <span>
                                {new Date(evt.timestamp).toLocaleString("en-IN", {
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-stone-500">
                        Shipment manifest generated. Real-time courier telemetry updates will appear as the package moves across distribution hubs.
                      </p>
                    )}
                  </div>
                </div>

                {/* Items in this Order */}
                <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-2xs">
                  <h3 className="text-sm font-bold text-stone-900 mb-4">
                    Items in Shipment ({selectedOrder.items.length})
                  </h3>
                  <div className="divide-y divide-stone-100">
                    {selectedOrder.items.map((item, idx) => (
                      <div key={idx} className="py-3 flex items-center gap-3 text-xs">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-12 h-12 rounded-lg object-cover border border-stone-200"
                        />
                        <div className="flex-1">
                          <p className="font-bold text-stone-900">{item.name}</p>
                          <p className="text-stone-500 text-[10px]">
                            Qty: {item.quantity} • ₹{item.price} each
                          </p>
                        </div>
                        <span className="font-extrabold text-stone-900">
                          ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
