import React, { useState } from "react";
import {
  Trash2,
  ArrowRight,
  ShoppingBag,
  Truck,
  ArrowLeft,
  Heart,
  Tag,
  ShieldCheck,
  Check,
  Sparkles,
  MapPin,
  RotateCcw,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { INITIAL_PRODUCTS } from "../data/seedProducts";

interface CartPageProps {
  onContinueShopping: () => void;
  onProceedToCheckout: () => void;
}

export const CartPage: React.FC<CartPageProps> = ({
  onContinueShopping,
  onProceedToCheckout,
}) => {
  const { cart, updateQuantity, removeFromCart, subtotal, shippingFee, grandTotal } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const [couponCode, setCouponCode] = useState<string>("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [couponError, setCouponError] = useState<string>("");
  const [pincode, setPincode] = useState<string>("500081");
  const [pincodeChecked, setPincodeChecked] = useState<boolean>(true);

  // Calculate Total MRP and MRP discount
  const totalMRP = cart.reduce((sum, item) => {
    // Find original price if available
    const product = INITIAL_PRODUCTS.find((p) => p.id === item.productId);
    const itemMRP = product?.originalPrice || item.price * 1.4;
    return sum + itemMRP * item.quantity;
  }, 0);

  const discountOnMRP = totalMRP - subtotal;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError("");
    const code = couponCode.trim().toUpperCase();

    if (code === "FESTIVE15") {
      const discount = Math.round(subtotal * 0.15);
      setAppliedCoupon({ code, discountAmount: discount });
    } else if (code === "PUJA150") {
      if (subtotal >= 999) {
        setAppliedCoupon({ code, discountAmount: 150 });
      } else {
        setCouponError("PUJA150 requires minimum order value of ₹999");
      }
    } else if (code === "SWARNA500") {
      if (subtotal >= 2500) {
        setAppliedCoupon({ code, discountAmount: 500 });
      } else {
        setCouponError("SWARNA500 requires minimum order value of ₹2,500");
      }
    } else {
      setCouponError("Invalid coupon code. Try FESTIVE15 or PUJA150");
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponError("");
  };

  const handleMoveToWishlist = (productId: string) => {
    const product = INITIAL_PRODUCTS.find((p) => p.id === productId);
    if (product) {
      toggleWishlist(product);
    }
    removeFromCart(productId);
  };

  const finalPayable = Math.max(
    0,
    subtotal - (appliedCoupon ? appliedCoupon.discountAmount : 0) + (subtotal > 999 ? 0 : shippingFee)
  );

  if (cart.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 sm:py-24 text-center font-sans">
        <div className="w-20 h-20 bg-pink-50 rounded-full flex items-center justify-center mx-auto mb-6 text-[#EC4899]">
          <ShoppingBag className="w-10 h-10 stroke-1" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 uppercase tracking-tight">
          HEY, YOUR BAG FEELS SO LIGHT!
        </h2>
        <p className="text-xs sm:text-sm text-stone-500 mt-2 max-w-md mx-auto leading-relaxed">
          There is nothing in your bag. Let's add some sacred essentials, German Silver thalis, or hand-carved mandir peetams.
        </p>
        <div className="mt-8">
          <button
            id="cart-empty-continue-btn"
            onClick={onContinueShopping}
            className="px-8 py-3.5 bg-gradient-to-r from-[#EC4899] to-[#F43F5E] text-white text-xs sm:text-sm font-extrabold rounded-lg shadow-md hover:opacity-95 transition inline-flex items-center gap-2 cursor-pointer uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4" /> ADD SACRED ITEMS FROM WISHLIST
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF9F6] min-h-screen font-sans pb-16">
      {/* 1. MYNTRA 3-STEP CHECKOUT PROGRESS TRACKER */}
      <div className="bg-white border-b border-stone-200 py-4 shadow-2xs">
        <div className="max-w-3xl mx-auto px-4 flex items-center justify-between text-xs font-bold tracking-widest uppercase">
          <div className="flex items-center gap-2 text-[#EC4899]">
            <span className="w-6 h-6 rounded-full bg-[#EC4899] text-white flex items-center justify-center text-xs">
              1
            </span>
            <span className="border-b-2 border-[#EC4899] pb-0.5">BAG</span>
          </div>

          <div className="h-0.5 flex-1 mx-4 bg-stone-200" />

          <div className="flex items-center gap-2 text-stone-400">
            <span className="w-6 h-6 rounded-full bg-stone-100 text-stone-600 flex items-center justify-center text-xs">
              2
            </span>
            <span>ADDRESS</span>
          </div>

          <div className="h-0.5 flex-1 mx-4 bg-stone-200" />

          <div className="flex items-center gap-2 text-stone-400">
            <span className="w-6 h-6 rounded-full bg-stone-100 text-stone-600 flex items-center justify-center text-xs">
              3
            </span>
            <span>PAYMENT</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* ==========================================
              LEFT COLUMN: CART ITEMS & OFFERS (7 COLS)
          ========================================== */}
          <div className="lg:col-span-7 space-y-4">
            {/* Delivery Pincode Bar (Myntra Style) */}
            <div className="bg-white border border-stone-200 rounded-xl p-3.5 flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2 text-xs">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span className="text-stone-600">
                  Deliver to: <strong className="text-stone-900 font-mono">{pincode}</strong> (Hyderabad)
                </span>
              </div>
              <span className="text-[11px] text-[#EC4899] font-bold uppercase tracking-wider">
                Express 2-Day Delivery
              </span>
            </div>

            {/* Available Festive Offers Notification */}
            <div className="bg-pink-50/60 border border-pink-200 rounded-xl p-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#EC4899]" />
                <span className="text-stone-800">
                  Use coupon <strong>FESTIVE15</strong> for 15% instant off on this bag!
                </span>
              </div>
            </div>

            {/* Cart Items List */}
            <div className="space-y-3">
              {cart.map((item, idx) => {
                const variantSummary = Object.entries(item.selectedVariants)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(" | ");

                const product = INITIAL_PRODUCTS.find((p) => p.id === item.productId);
                const discount = product?.discountPercent || 40;
                const origPrice = product?.originalPrice || Math.round(item.price * 1.4);

                return (
                  <div
                    key={`${item.productId}-${idx}`}
                    className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs relative flex gap-4 items-start"
                  >
                    {/* Thumbnail */}
                    <div className="w-24 h-24 sm:w-28 sm:h-28 bg-stone-100 rounded-lg overflow-hidden shrink-0 border border-stone-200">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    {/* Details */}
                    <div className="flex-1 flex flex-col justify-between min-h-24">
                      <div>
                        <div className="text-[11px] font-black text-stone-500 uppercase tracking-wider">
                          {product?.brand || "Vedic Crafts"}
                        </div>
                        <h3 className="text-xs sm:text-sm font-bold text-stone-900 leading-snug">
                          {item.name}
                        </h3>

                        {variantSummary && (
                          <div className="mt-1 inline-block px-2 py-0.5 bg-stone-100 rounded text-[11px] font-semibold text-stone-600">
                            {variantSummary}
                          </div>
                        )}

                        {/* Price Row */}
                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="text-sm sm:text-base font-black text-stone-950">
                            ₹{item.price.toLocaleString("en-IN")}
                          </span>
                          <span className="text-xs text-stone-400 line-through">
                            ₹{origPrice.toLocaleString("en-IN")}
                          </span>
                          <span className="text-[11px] font-extrabold text-orange-600">
                            ({discount}% OFF)
                          </span>
                        </div>
                      </div>

                      {/* Quantity & Actions Bar */}
                      <div className="mt-4 pt-2 border-t border-stone-100 flex items-center justify-between flex-wrap gap-2 text-xs">
                        {/* Qty dropdown */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-stone-500 text-xs font-semibold">Qty:</span>
                          <select
                            value={item.quantity}
                            onChange={(e) => updateQuantity(item.productId, parseInt(e.target.value))}
                            className="bg-stone-100 border border-stone-300 rounded px-2 py-1 font-bold text-xs cursor-pointer focus:outline-hidden"
                          >
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((q) => (
                              <option key={q} value={q}>
                                {q}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Actions (Move to Wishlist & Remove) */}
                        <div className="flex items-center gap-4 text-xs font-bold">
                          <button
                            onClick={() => handleMoveToWishlist(item.productId)}
                            className="text-stone-600 hover:text-[#EC4899] flex items-center gap-1 cursor-pointer transition"
                          >
                            <Heart className="w-3.5 h-3.5" /> Move to Wishlist
                          </button>
                          <button
                            onClick={() => removeFromCart(item.productId)}
                            className="text-stone-400 hover:text-rose-600 flex items-center gap-1 cursor-pointer transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              <button
                onClick={onContinueShopping}
                className="text-xs font-bold text-[#EC4899] hover:underline flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Continue browsing sacred collections
              </button>
            </div>
          </div>

          {/* ==========================================
              RIGHT COLUMN: PRICE DETAILS (MYNTRA BREAKDOWN)
          ========================================== */}
          <div className="lg:col-span-5 space-y-4">
            {/* 1. APPLY COUPON BOX */}
            <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs space-y-3">
              <span className="text-xs font-extrabold uppercase text-stone-900 tracking-wider flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-[#EC4899]" /> APPLY COUPONS
              </span>

              {appliedCoupon ? (
                <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="flex items-center gap-1.5 text-emerald-800 font-extrabold">
                      <Check className="w-4 h-4" /> {appliedCoupon.code} Applied
                    </div>
                    <p className="text-[11px] text-emerald-700">
                      You saved ₹{appliedCoupon.discountAmount.toLocaleString("en-IN")} on this order!
                    </p>
                  </div>
                  <button
                    onClick={handleRemoveCoupon}
                    className="text-rose-600 font-bold text-xs hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter Coupon (e.g. FESTIVE15)"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs border border-stone-300 rounded-lg font-mono uppercase focus:outline-hidden focus:border-[#EC4899]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs rounded-lg transition uppercase tracking-wider"
                  >
                    APPLY
                  </button>
                </form>
              )}

              {couponError && (
                <p className="text-[11px] text-rose-600 font-medium">{couponError}</p>
              )}
            </div>

            {/* 2. PRICE DETAILS SUMMARY */}
            <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-4">
              <h2 className="text-xs font-black uppercase text-stone-900 tracking-wider pb-3 border-b border-stone-100">
                PRICE DETAILS ({cart.reduce((s, i) => s + i.quantity, 0)} Items)
              </h2>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>Total MRP</span>
                  <span className="font-mono">₹{Math.round(totalMRP).toLocaleString("en-IN")}</span>
                </div>

                <div className="flex justify-between text-stone-600">
                  <span>Discount on MRP</span>
                  <span className="font-mono text-emerald-700 font-bold">
                    -₹{Math.round(discountOnMRP).toLocaleString("en-IN")}
                  </span>
                </div>

                {appliedCoupon && (
                  <div className="flex justify-between text-stone-600">
                    <span>Coupon Discount ({appliedCoupon.code})</span>
                    <span className="font-mono text-emerald-700 font-bold">
                      -₹{appliedCoupon.discountAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-stone-600">
                  <span>Platform Fee</span>
                  <span className="font-bold text-emerald-700 uppercase">FREE</span>
                </div>

                <div className="flex justify-between text-stone-600">
                  <span>Shipping Fee</span>
                  <span className="font-bold text-emerald-700 uppercase">
                    {subtotal > 999 ? "FREE" : `₹${shippingFee}`}
                  </span>
                </div>
              </div>

              {/* Total Payable */}
              <div className="pt-3 border-t border-stone-200 flex justify-between items-baseline text-sm font-black text-stone-900">
                <span>Total Amount</span>
                <span className="text-lg font-black text-stone-950 font-mono">
                  ₹{Math.round(finalPayable).toLocaleString("en-IN")}
                </span>
              </div>

              {/* Savings callout */}
              <div className="bg-emerald-50 text-emerald-900 p-2.5 rounded-lg text-xs font-bold text-center border border-emerald-200">
                🎉 You will save ₹{Math.round(discountOnMRP + (appliedCoupon?.discountAmount || 0)).toLocaleString("en-IN")} on this order
              </div>

              {/* PLACE ORDER CTA */}
              <button
                id="cart-proceed-checkout-btn"
                onClick={onProceedToCheckout}
                className="w-full py-4 bg-gradient-to-r from-[#EC4899] to-[#F43F5E] hover:opacity-95 text-white font-black text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
              >
                PLACE ORDER <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Trust Assurance Strip */}
            <div className="grid grid-cols-2 gap-2 text-[11px] text-stone-500 text-center">
              <div className="bg-white p-2.5 rounded-lg border border-stone-200 flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>100% Genuine Sacred Items</span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-stone-200 flex items-center justify-center gap-1.5">
                <RotateCcw className="w-4 h-4 text-emerald-600" />
                <span>Easy 7-Day Returns</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
