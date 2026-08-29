import React from "react";
import { Heart, ShoppingBag, X, ArrowRight, Sparkles, Star, Tag } from "lucide-react";
import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { Product } from "../types";

interface WishlistPageProps {
  onContinueShopping: () => void;
  onSelectProduct: (product: Product) => void;
}

export const WishlistPage: React.FC<WishlistPageProps> = ({
  onContinueShopping,
  onSelectProduct,
}) => {
  const { wishlist, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { user, openAuthModal } = useAuth();
  const [movedId, setMovedId] = React.useState<string | null>(null);

  const handleMoveToBag = (product: Product) => {
    if (!user) {
      openAuthModal(`Please sign in or create an account to move "${product.name}" to your shopping bag.`);
      return;
    }
    const defaultVariants: Record<string, string> = {};
    product.variants.forEach((v) => {
      if (v.options.length > 0) {
        defaultVariants[v.name] = v.options[0];
      }
    });

    const success = addToCart(product, defaultVariants, 1);
    if (success) {
      removeFromWishlist(product.id);
      setMovedId(product.id);
      setTimeout(() => setMovedId(null), 2000);
    }
  };

  if (wishlist.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 sm:py-24 text-center">
        <div className="w-24 h-24 rounded-full bg-pink-50 border border-pink-200 flex items-center justify-center mx-auto text-[#EC4899] mb-6 animate-pulse">
          <Heart className="w-12 h-12 stroke-1" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 uppercase tracking-tight">
          YOUR WISHLIST IS EMPTY
        </h2>
        <p className="mt-2 text-sm text-stone-500 max-w-md mx-auto leading-relaxed">
          Save your favourite German Silver thalis, Brass diyas, Garlands, and sacred Vratham essentials here to review them anytime and easily move them to your bag.
        </p>
        <div className="mt-8">
          <button
            onClick={onContinueShopping}
            className="px-8 py-3.5 bg-gradient-to-r from-[#EC4899] to-[#F43F5E] text-white font-bold text-sm uppercase tracking-wider rounded-lg shadow-md hover:shadow-lg hover:opacity-95 transition inline-flex items-center gap-2 cursor-pointer"
          >
            EXPLORE SACRED COLLECTIONS <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 font-sans">
      {/* Header bar */}
      <div className="flex items-baseline justify-between border-b border-stone-200 pb-4 mb-8">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight flex items-center gap-2">
            <span>MY SACRED WISHLIST</span>
            <span className="text-sm font-semibold text-stone-400">
              ({wishlist.length} {wishlist.length === 1 ? "Item" : "Items"})
            </span>
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Click 'Move to Bag' to proceed to checkout with instant discounts
          </p>
        </div>
        <button
          onClick={onContinueShopping}
          className="text-xs font-bold text-[#EC4899] hover:underline"
        >
          Continue Shopping &rarr;
        </button>
      </div>

      {/* Grid of Wishlist Items (Myntra Product Tile) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
        {wishlist.map((product) => {
          const discount = product.discountPercent || (product.originalPrice ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0);

          return (
            <div
              key={product.id}
              className="group bg-white rounded-xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              {/* Product Image & Remove button */}
              <div
                className="relative aspect-square bg-stone-100 cursor-pointer overflow-hidden"
                onClick={() => onSelectProduct(product)}
              >
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  referrerPolicy="no-referrer"
                />

                {/* Remove button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFromWishlist(product.id);
                  }}
                  title="Remove from wishlist"
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-stone-600 hover:text-rose-600 shadow-sm flex items-center justify-center transition"
                >
                  <X className="w-4 h-4" />
                </button>

                {/* Rating pill */}
                {product.rating && (
                  <div className="absolute bottom-2 left-2 px-1.5 py-0.5 bg-white/90 backdrop-blur-xs rounded text-[10px] font-bold text-stone-900 flex items-center gap-1 shadow-xs">
                    <span>{product.rating}</span>
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  </div>
                )}
              </div>

              {/* Product Info */}
              <div className="p-3 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-[11px] font-bold text-stone-500 uppercase tracking-wider truncate">
                    {product.brand || product.category}
                  </div>
                  <h3
                    onClick={() => onSelectProduct(product)}
                    className="text-xs font-semibold text-stone-800 line-clamp-1 hover:text-[#EC4899] cursor-pointer mt-0.5"
                    title={product.name}
                  >
                    {product.name}
                  </h3>

                  {/* Price Row */}
                  <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-sm font-extrabold text-stone-950">
                      ₹{product.price.toLocaleString("en-IN")}
                    </span>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <span className="text-[11px] text-stone-400 line-through">
                        ₹{product.originalPrice.toLocaleString("en-IN")}
                      </span>
                    )}
                    {discount > 0 && (
                      <span className="text-[10px] font-extrabold text-orange-600">
                        ({discount}% OFF)
                      </span>
                    )}
                  </div>
                </div>

                {/* Move to Bag Action Button (Myntra Standard) */}
                <div className="mt-3 pt-2 border-t border-stone-100">
                  <button
                    onClick={() => handleMoveToBag(product)}
                    className="w-full py-2 bg-white hover:bg-pink-50 text-[#EC4899] border border-[#EC4899] font-bold text-xs rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer uppercase tracking-wider"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    MOVE TO BAG
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
