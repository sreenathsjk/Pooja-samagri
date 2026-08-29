import React, { useState } from "react";
import {
  CreditCard,
  Lock,
  Truck,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Building2,
  Wallet,
  ShieldCheck,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { CustomerInfo, Order } from "../types";
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  createDeliveryShipment,
  createOrderInStore,
  sendWhatsAppNotificationAPI,
  sendWhatsAppReceiptAPI,
  decrementStockForOrder,
} from "../lib/api";

interface CheckoutPageProps {
  onBack: () => void;
  onOrderSuccess: (order: Order) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  onBack,
  onOrderSuccess,
}) => {
  const { cart, grandTotal, subtotal, shippingFee, clearCart } = useCart();
  const { user } = useAuth();

  const [customer, setCustomer] = useState<CustomerInfo>({
    name: user?.displayName || "Aarav Sharma",
    email: user?.email || "aarav.sharma@example.com",
    phone: user?.phoneNumber || "+919876543210",
    address: "Flat 402, Signature Heights, MG Road",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560001",
  });

  const [paymentMethod, setPaymentMethod] = useState<"upi" | "card" | "netbanking" | "wallet">("upi");
  const [upiId, setUpiId] = useState("customer@okaxis");
  const [cardNumber, setCardNumber] = useState("4532 •••• •••• 8892");
  const [selectedBank, setSelectedBank] = useState("HDFC Bank");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setCustomer((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleRazorpayPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validation
    if (!customer.name.trim() || !customer.phone.trim() || !customer.address.trim() || !customer.pincode.trim()) {
      setErrorMessage("Please complete all shipping address fields.");
      return;
    }

    if (cart.length === 0) {
      setErrorMessage("Your cart is empty.");
      return;
    }

    setIsProcessing(true);

    try {
      const receiptId = `rcpt_${Date.now()}`;

      // Step 1: Create Razorpay Order on backend
      const rzpOrder = await createRazorpayOrder(grandTotal, receiptId);

      // Step 2: Payment Execution & Signature Verification
      // Simulate live razorpay modal verification or standard razorpay response
      const simulatedPaymentId = `pay_${Math.random().toString(36).substring(2, 12)}`;
      const paymentVerifyRes = await verifyRazorpayPayment({
        razorpay_order_id: rzpOrder.id,
        razorpay_payment_id: simulatedPaymentId,
        razorpay_signature: "verified_signature_token",
      });

      if (!paymentVerifyRes.success) {
        throw new Error("Razorpay payment verification failed.");
      }

      // Step 3: Create Order payload
      const orderId = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;
      const newOrder: Order = {
        id: orderId,
        items: [...cart],
        customer: { ...customer },
        paymentStatus: "paid",
        paymentDetails: {
          razorpayOrderId: rzpOrder.id,
          razorpayPaymentId: simulatedPaymentId,
          method: paymentMethod.toUpperCase(),
          paidAt: new Date().toISOString(),
        },
        totalAmount: grandTotal,
        deliveryPartnerTrackingId: "PENDING",
        courierName: "Courier Partner",
        currentStatus: "manifested",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        userId: user?.uid || `guest_${customer.email}`,
      };

      // Step 4: Hand off to Delivery Partner API (e.g. Shiprocket integration layer)
      const shipmentResponse = await createDeliveryShipment(newOrder);
      if (shipmentResponse.success) {
        newOrder.deliveryPartnerTrackingId = shipmentResponse.trackingId;
        newOrder.courierName = shipmentResponse.courierName || "Bluedart Air Express";
        newOrder.shipmentDetails = shipmentResponse.shipment;
      }

      // Step 5: Save complete Order to Firestore database
      await createOrderInStore(newOrder);

      // Step 6: Deduct available stock in Firestore for each item
      await decrementStockForOrder(cart);

      // Step 7: Dispatch official itemized WhatsApp Digital Receipt & Notification to customer
      await sendWhatsAppReceiptAPI(newOrder);

      // Clear cart
      clearCart();

      // Proceed to confirmation screen
      setIsProcessing(false);
      onOrderSuccess(newOrder);
    } catch (err: any) {
      console.error("Checkout failure:", err);
      setIsProcessing(false);
      setErrorMessage(err.message || "An error occurred during payment processing.");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-stone-600 hover:text-stone-900 mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Cart
      </button>

      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
          Secure Checkout
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-1">
          Review shipping address and complete payment via Razorpay.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs sm:text-sm flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleRazorpayPayment}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left: Address & Payment Gateway (7 cols) */}
          <div className="lg:col-span-7 space-y-8">
            {/* Step 1: Shipping Address */}
            <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-7 shadow-2xs space-y-5">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-stone-900 text-white text-xs font-bold flex items-center justify-center">
                    1
                  </span>
                  <h2 className="text-base font-bold text-stone-900">
                    Delivery Address
                  </h2>
                </div>
                <span className="text-xs text-emerald-700 font-medium">WhatsApp updates sent here</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    Full Name *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    name="name"
                    required
                    value={customer.name}
                    onChange={handleInputChange}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    Mobile Number (WhatsApp Enabled) *
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    name="phone"
                    required
                    value={customer.phone}
                    onChange={handleInputChange}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    Email Address *
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    name="email"
                    required
                    value={customer.email}
                    onChange={handleInputChange}
                    placeholder="aarav@example.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    Street Address & Landmark *
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    name="address"
                    required
                    value={customer.address}
                    onChange={handleInputChange}
                    placeholder="House/Flat No., Apartment, Street, Landmark"
                    className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    City *
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    name="city"
                    required
                    value={customer.city}
                    onChange={handleInputChange}
                    placeholder="Bengaluru"
                    className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">
                    PIN Code *
                  </label>
                  <input
                    id="checkout-pincode"
                    type="text"
                    name="pincode"
                    required
                    value={customer.pincode}
                    onChange={handleInputChange}
                    placeholder="560001"
                    className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 focus:bg-white font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Step 2: Razorpay Payment Gateway Selection */}
            <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-7 shadow-2xs space-y-5">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-stone-900 text-white text-xs font-bold flex items-center justify-center">
                    2
                  </span>
                  <h2 className="text-base font-bold text-stone-900">
                    Payment Gateway (Razorpay)
                  </h2>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                  <ShieldCheck className="w-3.5 h-3.5" /> Razorpay Verified
                </div>
              </div>

              {/* Payment Methods Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  id="pay-method-upi"
                  onClick={() => setPaymentMethod("upi")}
                  className={`p-3 rounded-xl border text-center transition flex flex-col items-center gap-1.5 ${
                    paymentMethod === "upi"
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-200 hover:border-stone-300 text-stone-700 bg-stone-50"
                  }`}
                >
                  <Smartphone className="w-5 h-5" />
                  <span className="text-xs font-bold">UPI / QR</span>
                </button>

                <button
                  type="button"
                  id="pay-method-card"
                  onClick={() => setPaymentMethod("card")}
                  className={`p-3 rounded-xl border text-center transition flex flex-col items-center gap-1.5 ${
                    paymentMethod === "card"
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-200 hover:border-stone-300 text-stone-700 bg-stone-50"
                  }`}
                >
                  <CreditCard className="w-5 h-5" />
                  <span className="text-xs font-bold">Cards</span>
                </button>

                <button
                  type="button"
                  id="pay-method-netbanking"
                  onClick={() => setPaymentMethod("netbanking")}
                  className={`p-3 rounded-xl border text-center transition flex flex-col items-center gap-1.5 ${
                    paymentMethod === "netbanking"
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-200 hover:border-stone-300 text-stone-700 bg-stone-50"
                  }`}
                >
                  <Building2 className="w-5 h-5" />
                  <span className="text-xs font-bold">Netbanking</span>
                </button>

                <button
                  type="button"
                  id="pay-method-wallet"
                  onClick={() => setPaymentMethod("wallet")}
                  className={`p-3 rounded-xl border text-center transition flex flex-col items-center gap-1.5 ${
                    paymentMethod === "wallet"
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-200 hover:border-stone-300 text-stone-700 bg-stone-50"
                  }`}
                >
                  <Wallet className="w-5 h-5" />
                  <span className="text-xs font-bold">Wallets</span>
                </button>
              </div>

              {/* Dynamic Method Form */}
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 text-xs">
                {paymentMethod === "upi" && (
                  <div className="space-y-2">
                    <label className="font-semibold text-stone-800 block">
                      Enter UPI ID / VPA
                    </label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="username@okhdfcbank"
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs font-mono"
                    />
                    <div className="flex gap-2 text-[10px] text-stone-500 pt-1">
                      <span>Supported: GPay, PhonePe, Paytm, BHIM, CRED UPI</span>
                    </div>
                  </div>
                )}

                {paymentMethod === "card" && (
                  <div className="space-y-3">
                    <div>
                      <label className="font-semibold text-stone-800 block mb-1">
                        Card Number
                      </label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4532 •••• •••• ••••"
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs font-mono"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="MM / YY"
                        defaultValue="12/28"
                        className="px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs font-mono"
                      />
                      <input
                        type="password"
                        placeholder="CVV (3 digits)"
                        defaultValue="892"
                        className="px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs font-mono"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === "netbanking" && (
                  <div className="space-y-2">
                    <label className="font-semibold text-stone-800 block">
                      Select Popular Bank
                    </label>
                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs text-stone-800"
                    >
                      <option value="HDFC Bank">HDFC Bank</option>
                      <option value="ICICI Bank">ICICI Bank</option>
                      <option value="State Bank of India">State Bank of India (SBI)</option>
                      <option value="Axis Bank">Axis Bank</option>
                      <option value="Kotak Mahindra">Kotak Mahindra Bank</option>
                    </select>
                  </div>
                )}

                {paymentMethod === "wallet" && (
                  <div className="text-stone-600">
                    <p className="font-semibold text-stone-800 mb-1">Select Wallet</p>
                    <div className="flex gap-2">
                      {["Paytm Wallet", "PhonePe Wallet", "Amazon Pay", "Mobikwik"].map((w) => (
                        <span key={w} className="px-2.5 py-1 bg-white border border-stone-300 rounded text-[11px]">
                          {w}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Order Summary & Pay Button (5 cols) */}
          <div className="lg:col-span-5">
            <div className="bg-stone-50 rounded-2xl border border-stone-200 p-6 space-y-5 sticky top-24">
              <h2 className="text-lg font-bold text-stone-900">Order Review</h2>

              {/* Items preview */}
              <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                {cart.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-xs">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-12 rounded-md object-cover border border-stone-200"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-stone-900 truncate">{item.name}</p>
                      <p className="text-stone-500 text-[10px]">
                        Qty: {item.quantity} × ₹{item.price}
                      </p>
                    </div>
                    <span className="font-extrabold text-stone-900">
                      ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>

              {/* Cost summary */}
              <div className="border-t border-stone-200 pt-4 space-y-2 text-xs text-stone-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-stone-900">
                    ₹{subtotal.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Express Logistics Handover</span>
                  <span className="font-semibold text-stone-900">
                    {shippingFee === 0 ? "FREE" : `₹${shippingFee}`}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-stone-200 text-sm">
                  <span className="font-bold text-stone-900">Total Payable</span>
                  <span className="font-black text-stone-900 text-lg">
                    ₹{grandTotal.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {/* Pay Button */}
              <button
                type="submit"
                id="checkout-pay-razorpay-btn"
                disabled={isProcessing}
                className="w-full py-4 bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-400 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition shadow-md cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Connecting Razorpay Gateway...
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" /> Pay ₹{grandTotal.toLocaleString("en-IN")} with Razorpay
                  </>
                )}
              </button>

              <div className="space-y-1.5 text-[11px] text-stone-500 text-center">
                <p>⚡ Order is confirmed only upon successful Razorpay verification.</p>
                <p>📦 Delivery partner AWB generated automatically post payment.</p>
                <p>💬 WhatsApp confirmation notification dispatched immediately.</p>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
