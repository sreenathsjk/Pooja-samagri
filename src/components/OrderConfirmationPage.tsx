import React, { useEffect, useState } from "react";
import {
  CheckCircle,
  Truck,
  Package,
  MessageSquare,
  ArrowRight,
  Home,
  Copy,
  Check,
  Receipt,
  ExternalLink,
  Send,
  FileText,
  CreditCard,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import confetti from "canvas-confetti";
import { Order } from "../types";
import { sendWhatsAppReceiptAPI } from "../lib/api";

interface OrderConfirmationPageProps {
  order: Order;
  onTrackOrder: (orderId: string) => void;
  onContinueShopping: () => void;
  onOpenWhatsAppDrawer: () => void;
}

export const OrderConfirmationPage: React.FC<OrderConfirmationPageProps> = ({
  order,
  onTrackOrder,
  onContinueShopping,
  onOpenWhatsAppDrawer,
}) => {
  const [copied, setCopied] = useState(false);
  const [isSendingReceipt, setIsSendingReceipt] = useState(false);
  const [receiptSentSuccess, setReceiptSentSuccess] = useState(false);
  const [showReceiptDetails, setShowReceiptDetails] = useState(true);

  useEffect(() => {
    // Fire celebratory confetti on mount
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });
  }, []);

  const copyTrackingId = () => {
    navigator.clipboard.writeText(order.deliveryPartnerTrackingId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleResendWhatsAppReceipt = async () => {
    setIsSendingReceipt(true);
    setReceiptSentSuccess(false);
    try {
      await sendWhatsAppReceiptAPI(order);
      setReceiptSentSuccess(true);
      setTimeout(() => setReceiptSentSuccess(false), 4000);
    } catch (e) {
      console.warn("Failed to resend WhatsApp receipt:", e);
    } finally {
      setIsSendingReceipt(false);
    }
  };

  // Generate WhatsApp Web direct send link
  const formattedItemsText = order.items
    .map((it) => `• ${it.name} (x${it.quantity}) - Rs. ${(it.price * it.quantity).toLocaleString("en-IN")}`)
    .join("%0A");

  const cleanPhone = order.customer.phone.replace(/[^0-9]/g, "");
  const waReceiptMessage = `🧾 *POOJA SAMAGRI — TAX INVOICE %26 RECEIPT*%0A━━━━━━━━━━━━━━━━━━━━━━%0A*Order ID:* %23${order.id}%0A*Customer:* ${encodeURIComponent(order.customer.name)}%0A*Phone:* ${order.customer.phone}%0A━━━━━━━━━━━━━━━━━━━━━━%0A*ITEMS ORDERED:*%0A${formattedItemsText}%0A━━━━━━━━━━━━━━━━━━━━━━%0A*TOTAL PAID:* *Rs. ${order.totalAmount.toLocaleString("en-IN")}*%0A*Razorpay ID:* ${order.paymentDetails?.razorpayPaymentId || "pay_verified"}%0A*Courier Partner:* ${encodeURIComponent(order.courierName)}%0A*Tracking AWB:* ${order.deliveryPartnerTrackingId}%0A━━━━━━━━━━━━━━━━━━━━━━%0A✨ Thank you for shopping with POOJA SAMAGRI!`;
  const waDirectUrl = `https://wa.me/${cleanPhone}?text=${waReceiptMessage}`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Top Banner */}
      <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-12 text-center shadow-xs">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-5 shadow-xs">
          <CheckCircle className="w-9 h-9" />
        </div>

        <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
          Payment Confirmed via Razorpay
        </span>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 mt-4 tracking-tight">
          Thank you, {order.customer.name}!
        </h1>
        <p className="text-sm sm:text-base text-stone-600 mt-2 max-w-lg mx-auto">
          Your order <span className="font-mono font-bold text-stone-900">#{order.id}</span> has been confirmed and transferred to our delivery partner.
        </p>

        {/* WhatsApp Digital Receipt Alert Card */}
        <div className="mt-8 bg-emerald-50/90 border border-emerald-200 rounded-2xl p-5 text-left space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 bg-emerald-600 text-white rounded-xl shrink-0 mt-0.5 shadow-xs">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-emerald-950">
                    WhatsApp Digital Receipt Enabled & Dispatched!
                  </h4>
                  <span className="text-[10px] bg-emerald-700 text-white font-bold px-2 py-0.5 rounded-full">
                    Active
                  </span>
                </div>
                <p className="text-xs text-emerald-800 mt-0.5">
                  An itemized tax invoice receipt was automatically sent to{" "}
                  <span className="font-mono font-bold text-emerald-950">{order.customer.phone}</span>.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto">
              <button
                id="confirmation-view-whatsapp-btn"
                onClick={onOpenWhatsAppDrawer}
                className="flex-1 sm:flex-initial px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl transition whitespace-nowrap flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                View WhatsApp Feed
              </button>

              <a
                id="confirmation-open-whatsapp-web"
                href={waDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-initial px-3.5 py-2 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-semibold rounded-xl transition whitespace-nowrap flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open WhatsApp
              </a>
            </div>
          </div>

          {/* Resend button bar */}
          <div className="pt-3 border-t border-emerald-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-emerald-800 text-[11px]">
              Need the invoice sent again to this number?
            </span>
            <button
              id="confirmation-resend-receipt-btn"
              onClick={handleResendWhatsAppReceipt}
              disabled={isSendingReceipt}
              className="inline-flex items-center gap-1.5 font-bold text-emerald-900 hover:text-emerald-950 bg-emerald-100/70 hover:bg-emerald-200/70 px-3 py-1.5 rounded-lg transition disabled:opacity-50 self-start sm:self-auto cursor-pointer"
            >
              {isSendingReceipt ? (
                <>
                  <span className="w-3 h-3 border-2 border-emerald-800 border-t-transparent rounded-full animate-spin" />
                  Sending Receipt...
                </>
              ) : receiptSentSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  Receipt Resent Successfully!
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Resend WhatsApp Receipt
                </>
              )}
            </button>
          </div>
        </div>

        {/* Tax Invoice & Digital Receipt Preview Card */}
        <div className="mt-6 bg-stone-50 border border-stone-200 rounded-2xl text-left overflow-hidden">
          <div
            onClick={() => setShowReceiptDetails(!showReceiptDetails)}
            className="p-4 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-stone-100 transition select-none"
          >
            <div className="flex items-center gap-2.5">
              <FileText className="w-5 h-5 text-stone-700" />
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Itemized Order Receipt Preview
                </h3>
                <p className="text-[11px] text-stone-500">
                  Invoice #{order.id} • Razorpay Verified Payment
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-600">
              <span>{showReceiptDetails ? "Hide" : "Show"} Receipt</span>
              {showReceiptDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </div>

          {showReceiptDetails && (
            <div className="p-5 border-t border-stone-200 space-y-4 bg-white text-xs">
              {/* Receipt Header Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-stone-100">
                <div>
                  <span className="text-stone-400 block text-[10px] uppercase font-bold">Billed To</span>
                  <p className="font-bold text-stone-800 mt-0.5">{order.customer.name}</p>
                  <p className="text-stone-500 font-mono text-[11px]">{order.customer.phone}</p>
                  <p className="text-stone-500 text-[11px] truncate">
                    {order.customer.address}, {order.customer.city}
                  </p>
                </div>
                <div>
                  <span className="text-stone-400 block text-[10px] uppercase font-bold">Payment Method</span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <CreditCard className="w-3.5 h-3.5 text-stone-600" />
                    <p className="font-bold text-stone-800">
                      {order.paymentDetails?.method || "Razorpay Gateway"}
                    </p>
                  </div>
                  <p className="font-mono text-stone-500 text-[10px]">
                    ID: {order.paymentDetails?.razorpayPaymentId || `pay_${order.id}`}
                  </p>
                </div>
                <div>
                  <span className="text-stone-400 block text-[10px] uppercase font-bold">Courier & AWB</span>
                  <p className="font-bold text-stone-800 mt-0.5">{order.courierName}</p>
                  <p className="font-mono text-emerald-700 font-semibold text-[11px]">
                    AWB: {order.deliveryPartnerTrackingId}
                  </p>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <span className="text-stone-400 block text-[10px] uppercase font-bold">Order Items</span>
                <div className="divide-y divide-stone-100">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="py-2 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-9 h-9 rounded-md object-cover border border-stone-200"
                        />
                        <div>
                          <p className="font-bold text-stone-900">{item.name}</p>
                          <p className="text-stone-500 text-[10px]">
                            Qty: {item.quantity} × ₹{item.price.toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>
                      <span className="font-extrabold text-stone-900">
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Calculation */}
              <div className="border-t border-stone-200 pt-3 flex flex-col items-end space-y-1">
                <div className="w-full sm:w-64 space-y-1">
                  <div className="flex justify-between text-stone-600 text-xs">
                    <span>Subtotal:</span>
                    <span>₹{order.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-stone-600 text-xs">
                    <span>Express Logistics:</span>
                    <span className="text-emerald-700 font-semibold">FREE</span>
                  </div>
                  <div className="flex justify-between font-extrabold text-stone-900 text-sm border-t border-stone-200 pt-1.5">
                    <span>Total Paid:</span>
                    <span className="text-base font-black">₹{order.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Delivery Partner Details Card */}
        <div className="mt-6 bg-stone-50 border border-stone-200 rounded-2xl p-6 text-left space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 pb-3">
            <div className="flex items-center gap-2">
              <Truck className="w-5 h-5 text-stone-900" />
              <h3 className="text-sm font-bold text-stone-900">
                Delivery Partner Handover
              </h3>
            </div>
            <span className="text-xs text-stone-500 font-mono">
              AWB Created via Generic Logistics API
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="text-stone-500 block mb-0.5">Assigned Courier:</span>
              <span className="font-bold text-stone-900 text-sm">
                {order.courierName || "Bluedart Express"}
              </span>
            </div>

            <div>
              <span className="text-stone-500 block mb-0.5">Tracking ID (AWB):</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-stone-900 text-sm">
                  {order.deliveryPartnerTrackingId}
                </span>
                <button
                  onClick={copyTrackingId}
                  className="text-stone-500 hover:text-stone-900 p-1 cursor-pointer"
                  title="Copy Tracking ID"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <span className="text-stone-500 block mb-0.5">Delivery Status:</span>
              <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 uppercase text-[11px]">
                {order.currentStatus.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            id="confirmation-track-btn"
            onClick={() => onTrackOrder(order.id)}
            className="w-full sm:w-auto px-8 py-3.5 bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <Package className="w-4 h-4" /> Live Delivery Tracker <ArrowRight className="w-4 h-4" />
          </button>
          <button
            id="confirmation-continue-btn"
            onClick={onContinueShopping}
            className="w-full sm:w-auto px-6 py-3.5 bg-white hover:bg-stone-100 text-stone-800 font-bold text-sm rounded-xl border border-stone-300 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" /> Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
};
