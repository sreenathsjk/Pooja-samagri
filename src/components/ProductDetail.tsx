import React, { useState } from "react";
import {
  ArrowLeft,
  ShoppingBag,
  Heart,
  Star,
  Truck,
  ShieldCheck,
  RotateCcw,
  Check,
  Share2,
  Tag,
  Copy,
  Sparkles,
  Info,
  ChevronRight,
  MapPin,
  Flame,
  Zap,
  AlertTriangle,
} from "lucide-react";
import { Product } from "../types";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useAuth } from "../context/AuthContext";
import { INITIAL_PRODUCTS } from "../data/seedProducts";

interface ProductDetailProps {
  product: Product;
  onBack: () => void;
  onProceedToCheckout: () => void;
  onSelectSimilarProduct?: (product: Product) => void;
}

export const ProductDetail: React.FC<ProductDetailProps> = ({
  product,
  onBack,
  onProceedToCheckout,
  onSelectSimilarProduct,
}) => {
  const [selectedImage, setSelectedImage] = useState<string>(product.images[0] || "");
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    product.variants.forEach((v) => {
      if (v.options.length > 0) {
        initial[v.name] = v.options[0];
      }
    });
    return initial;
  });
  const [quantity, setQuantity] = useState<number>(1);
  const [pincode, setPincode] = useState<string>("");
  const [pincodeChecked, setPincodeChecked] = useState<boolean>(false);
  const [pincodeMessage, setPincodeMessage] = useState<string>("");
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);
  const [addedToCartNotification, setAddedToCartNotification] = useState<boolean>(false);

  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { user, openAuthModal } = useAuth();

  const isWish = isInWishlist(product.id);
  const discount =
    product.discountPercent ||
    (product.originalPrice
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0);

  const handleVariantChange = (variantName: string, option: string) => {
    setSelectedVariants((prev) => ({
      ...prev,
      [variantName]: option,
    }));
  };

  const handleAddToCart = () => {
    if (!user) {
      openAuthModal(`Please sign in or create an account to add "${product.name}" to your shopping bag.`);
      return;
    }
    const success = addToCart(product, selectedVariants, quantity);
    if (success) {
      setAddedToCartNotification(true);
      setTimeout(() => setAddedToCartNotification(false), 2500);
    }
  };

  const handleBuyNow = () => {
    if (!user) {
      openAuthModal(`Please sign in or create an account to proceed with your order.`);
      return;
    }
    const success = addToCart(product, selectedVariants, quantity);
    if (success) {
      onProceedToCheckout();
    }
  };

  const handlePincodeCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode.trim())) {
      setPincodeMessage("Please enter a valid 6-digit Indian PIN code.");
      setPincodeChecked(true);
      return;
    }
    const days = 3;
    const estDate = new Date();
    estDate.setDate(estDate.getDate() + days);
    const dateStr = estDate.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
    setPincodeMessage(`Express Delivery by ${dateStr} • Cash on Delivery available`);
    setPincodeChecked(true);
  };

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCoupon(code);
    setTimeout(() => setCopiedCoupon(null), 2000);
  };

  // Similar Products from same category
  const similarProducts = INITIAL_PRODUCTS.filter(
    (p) => p.category === product.category && p.id !== product.id
  ).slice(0, 4);

  return (
    <div className="bg-[#FAF9F6] min-h-screen font-sans pb-16">
      {/* 1. BREADCRUMBS BAR (MYNTRA STYLE) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center gap-2 text-xs text-stone-500 overflow-x-auto whitespace-nowrap">
          <button onClick={onBack} className="hover:text-stone-900 cursor-pointer">
            Home
          </button>
          <span>/</span>
          <button onClick={onBack} className="hover:text-stone-900 cursor-pointer">
            {product.category}
          </button>
          <span>/</span>
          <span className="font-bold text-stone-900 truncate max-w-xs">{product.name}</span>
        </div>
      </div>

      {/* 2. MAIN PDP LAYOUT (LEFT GALLERY + RIGHT SPECIFICATIONS) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* ==========================================
              LEFT COLUMN: MULTI-IMAGE GALLERY (MYNTRA GRID)
          ========================================== */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-4/3 sm:aspect-square bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm">
              <img
                src={selectedImage || product.images[0]}
                alt={product.name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />

              {/* Floating Wishlist Button */}
              <button
                onClick={() => toggleWishlist(product)}
                title={isWish ? "Remove from wishlist" : "Add to wishlist"}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-stone-700 shadow-md flex items-center justify-center transition hover:scale-110 cursor-pointer z-10"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isWish ? "fill-[#EC4899] text-[#EC4899]" : "text-stone-700 hover:text-[#EC4899]"
                  }`}
                />
              </button>

              {/* Badges */}
              {product.isBestseller && (
                <div className="absolute top-4 left-4 px-3 py-1 bg-[#EC4899] text-white text-[10px] font-black uppercase tracking-widest rounded-md shadow-xs">
                  BESTSELLER
                </div>
              )}
            </div>

            {/* Thumbnails Row */}
            {product.images.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-2">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(img)}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition cursor-pointer shrink-0 ${
                      selectedImage === img ? "border-[#EC4899] ring-2 ring-pink-500/20" : "border-stone-200 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ==========================================
              RIGHT COLUMN: MYNTRA BUYING ENGINE & DETAILS
          ========================================== */}
          <div className="lg:col-span-5 space-y-6">
            {/* Brand & Title */}
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-stone-500">
                  {product.brand || product.category}
                </span>
                <span className="text-[11px] font-mono text-stone-400">SKU: {product.sku || "SACRED-VEDIC"}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-stone-900 mt-1 tracking-tight">
                {product.name}
              </h1>
              <p className="text-xs text-stone-500 mt-1">
                {product.material ? `Handcrafted from ${product.material}` : product.description}
              </p>
            </div>

            {/* Rating Pill & Reviews Summary */}
            {product.rating && (
              <div className="flex items-center gap-3 py-2 border-y border-stone-200">
                <div className="px-2.5 py-1 bg-white border border-stone-300 rounded-md text-xs font-black text-stone-900 flex items-center gap-1 shadow-xs">
                  <span>{product.rating.toFixed(1)}</span>
                  <Star className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
                </div>
                <span className="text-xs text-stone-500 font-medium">
                  {product.ratingsCount ? `${product.ratingsCount} Ratings` : "450 Ratings"} & {product.reviewsCount ? `${product.reviewsCount} Reviews` : "120 Reviews"}
                </span>
              </div>
            )}

            {/* Price Box (Myntra Standard Format) */}
            <div className="space-y-1">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-2xl sm:text-3xl font-black text-stone-950">
                  ₹{product.price.toLocaleString("en-IN")}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-base text-stone-400 line-through">
                    ₹{product.originalPrice.toLocaleString("en-IN")}
                  </span>
                )}
                {discount > 0 && (
                  <span className="text-base font-black text-orange-600">
                    ({discount}% OFF)
                  </span>
                )}
              </div>
              <p className="text-[11px] text-emerald-700 font-semibold">
                inclusive of all taxes • Ready for immediate courier dispatch
              </p>
            </div>

            {/* Variant Selectors (Size, Length, Finish, Sets) */}
            {product.variants.map((variant) => (
              <div key={variant.id} className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-stone-900 uppercase">
                  <span>Select {variant.name}</span>
                  <span className="text-stone-500 font-normal">
                    Selected: <strong>{selectedVariants[variant.name]}</strong>
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {variant.options.map((opt) => (
                    <button
                      key={opt}
                      onClick={() => handleVariantChange(variant.name, opt)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                        selectedVariants[variant.name] === opt
                          ? "bg-pink-50 border-[#EC4899] text-[#EC4899] font-bold ring-1 ring-[#EC4899]"
                          : "bg-white border-stone-300 text-stone-700 hover:border-stone-400"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {/* Stock Alert & Live Demand Indicator Widget */}
            <div className={`p-3.5 rounded-xl border ${
              product.stock <= 5
                ? "bg-rose-50/80 border-rose-200 text-rose-900"
                : product.stock <= 10
                ? "bg-amber-50/80 border-amber-200 text-amber-900"
                : "bg-emerald-50/60 border-emerald-200 text-emerald-900"
            }`}>
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <div className="flex items-center gap-1.5">
                  {product.stock <= 5 ? (
                    <>
                      <Flame className="w-4 h-4 text-rose-600 fill-rose-600 animate-pulse" />
                      <span className="text-rose-700 font-extrabold uppercase tracking-wide">
                        ⚡ Urgent Stock Alert: Only {product.stock} Units Left!
                      </span>
                    </>
                  ) : product.stock <= 10 ? (
                    <>
                      <Zap className="w-4 h-4 text-amber-600" />
                      <span className="text-amber-800 font-bold">
                        Fast Selling: {product.stock} items remaining
                      </span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span className="text-emerald-800 font-bold">
                        In Stock & Ready to Ship ({product.stock} units available)
                      </span>
                    </>
                  )}
                </div>
                <span className="text-[10px] opacity-75 font-mono">
                  {product.stock <= 5 ? "Almost Sold Out" : "Fast Dispatch"}
                </span>
              </div>

              {/* Visual Stock Meter Bar */}
              <div className="w-full h-1.5 bg-black/10 rounded-full overflow-hidden mb-1.5">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    product.stock <= 5 ? "bg-rose-600 w-1/4 animate-pulse" : product.stock <= 10 ? "bg-amber-500 w-1/2" : "bg-emerald-500 w-4/5"
                  }`}
                />
              </div>

              <div className="text-[11px] opacity-80 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-pink-500" />
                <span>12 devotees viewed this sacred item in the last 1 hour</span>
              </div>
            </div>

            {/* Quantity Selector */}
            <div className="flex items-center gap-3 text-xs">
              <span className="font-bold text-stone-900 uppercase">Quantity:</span>
              <div className="flex items-center border border-stone-300 rounded-lg bg-white overflow-hidden">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-1.5 hover:bg-stone-100 font-bold text-stone-700 cursor-pointer"
                >
                  -
                </button>
                <span className="px-3 py-1.5 font-bold font-mono text-stone-900">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(product.stock || 10, quantity + 1))}
                  className="px-3 py-1.5 hover:bg-stone-100 font-bold text-stone-700 cursor-pointer"
                >
                  +
                </button>
              </div>
              <span className="text-stone-500 text-[11px] font-medium">
                Max {product.stock || 10} per order
              </span>
            </div>

            {/* Action Buttons: ADD TO BAG + WISHLIST */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={handleAddToCart}
                className="py-3.5 bg-gradient-to-r from-[#EC4899] to-[#F43F5E] text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-md hover:opacity-95 transition flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
              >
                <ShoppingBag className="w-4 h-4" />
                {addedToCartNotification ? "ADDED TO BAG!" : "ADD TO BAG"}
              </button>

              <button
                onClick={() => toggleWishlist(product)}
                className={`py-3.5 border font-extrabold text-xs sm:text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider ${
                  isWish
                    ? "bg-pink-50 border-[#EC4899] text-[#EC4899]"
                    : "bg-white border-stone-300 text-stone-800 hover:border-stone-400 hover:bg-stone-50"
                }`}
              >
                <Heart className={`w-4 h-4 ${isWish ? "fill-[#EC4899] text-[#EC4899]" : ""}`} />
                {isWish ? "WISHLISTED" : "WISHLIST"}
              </button>
            </div>

            {/* Instant Buy Now CTA */}
            <button
              onClick={handleBuyNow}
              className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
            >
              PROCEED TO RAZORPAY CHECKOUT &rarr;
            </button>

            {/* 3. COUPONS & BEST OFFERS SECTION (MYNTRA WORKFLOW) */}
            <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-950 uppercase tracking-wider">
                <Tag className="w-4 h-4 text-amber-700" />
                <span>BEST OFFERS & COUPONS</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="bg-white p-2.5 rounded-lg border border-amber-200 flex items-center justify-between">
                  <div>
                    <span className="font-extrabold text-stone-900">FESTIVE15</span>
                    <p className="text-[11px] text-stone-500">Get 15% Instant Off on all Sacred Vratham Collections</p>
                  </div>
                  <button
                    onClick={() => handleCopyCoupon("FESTIVE15")}
                    className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[11px] rounded transition flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCoupon === "FESTIVE15" ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    {copiedCoupon === "FESTIVE15" ? "Copied" : "Copy"}
                  </button>
                </div>

                <div className="bg-white p-2.5 rounded-lg border border-amber-200 flex items-center justify-between">
                  <div>
                    <span className="font-extrabold text-stone-900">PUJA150</span>
                    <p className="text-[11px] text-stone-500">Flat ₹150 OFF on orders above ₹999</p>
                  </div>
                  <button
                    onClick={() => handleCopyCoupon("PUJA150")}
                    className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[11px] rounded transition flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCoupon === "PUJA150" ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    {copiedCoupon === "PUJA150" ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>
            </div>

            {/* 4. PINCODE DELIVERY ESTIMATOR */}
            <div className="border border-stone-200 rounded-xl p-4 bg-white space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-stone-900 uppercase">
                <MapPin className="w-4 h-4 text-[#EC4899]" />
                <span>DELIVERY OPTIONS & PINCODE CHECK</span>
              </div>

              <form onSubmit={handlePincodeCheck} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter 6 digit pincode (e.g. 500081)"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  maxLength={6}
                  className="flex-1 px-3 py-2 text-xs border border-stone-300 rounded-lg focus:outline-hidden focus:border-[#EC4899]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs rounded-lg transition"
                >
                  Check
                </button>
              </form>

              {pincodeChecked && (
                <div className="text-xs text-stone-700 bg-stone-50 p-2.5 rounded-lg border border-stone-200 animate-in fade-in">
                  <p className="font-semibold text-emerald-700 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> {pincodeMessage}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-[11px] text-stone-500 pt-2 border-t border-stone-100">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> 100% Genuine Sacred Items
                </div>
                <div className="flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5 text-emerald-600" /> Easy 7-Day Hassle Free Returns
                </div>
              </div>
            </div>

            {/* 5. PRODUCT SPECIFICATIONS TABLE */}
            <div className="border border-stone-200 rounded-xl p-4 bg-white space-y-3">
              <span className="text-xs font-extrabold uppercase text-stone-900 tracking-wider block">
                PRODUCT SPECIFICATIONS
              </span>
              <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                {product.material && (
                  <div>
                    <span className="text-stone-400 block text-[10px] uppercase">Material</span>
                    <span className="font-semibold text-stone-800">{product.material}</span>
                  </div>
                )}
                {product.dimensions && (
                  <div>
                    <span className="text-stone-400 block text-[10px] uppercase">Dimensions</span>
                    <span className="font-semibold text-stone-800">{product.dimensions}</span>
                  </div>
                )}
                <div>
                  <span className="text-stone-400 block text-[10px] uppercase">Category</span>
                  <span className="font-semibold text-stone-800">{product.category}</span>
                </div>
                <div>
                  <span className="text-stone-400 block text-[10px] uppercase">Care Guide</span>
                  <span className="font-semibold text-stone-800">Clean with soft dry cloth / Pitambari</span>
                </div>
              </div>

              {product.highlights && product.highlights.length > 0 && (
                <div className="pt-3 border-t border-stone-100 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-stone-400">Key Highlights</span>
                  <ul className="text-xs text-stone-700 space-y-1">
                    {product.highlights.map((h, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-[#EC4899]" /> {h}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 6. SIMILAR SACRED PRODUCTS SECTION */}
        {similarProducts.length > 0 && (
          <div className="mt-16 pt-8 border-t border-stone-200">
            <h2 className="text-lg sm:text-xl font-extrabold text-stone-900 uppercase tracking-tight mb-6">
              SIMILAR SACRED PRODUCTS IN {product.category}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {similarProducts.map((p) => (
                <div
                  key={p.id}
                  onClick={() => {
                    if (onSelectSimilarProduct) {
                      onSelectSimilarProduct(p);
                    } else {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition cursor-pointer p-3 group"
                >
                  <div className="aspect-square bg-stone-100 rounded-lg overflow-hidden mb-2">
                    <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition" referrerPolicy="no-referrer" />
                  </div>
                  <div className="text-[10px] font-bold text-stone-400 uppercase">{p.brand || p.category}</div>
                  <h4 className="text-xs font-semibold text-stone-800 line-clamp-1">{p.name}</h4>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-xs font-extrabold text-stone-950">₹{p.price.toLocaleString("en-IN")}</span>
                    {p.originalPrice && <span className="text-[10px] text-stone-400 line-through">₹{p.originalPrice}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
