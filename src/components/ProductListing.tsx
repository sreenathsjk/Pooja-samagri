import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  Check,
  Star,
  Heart,
  ShoppingBag,
  Sparkles,
  Zap,
  RotateCcw,
  Tag,
  ChevronDown,
  X,
  Flame,
  ArrowRight,
  Filter,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import { Product } from "../types";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useAuth } from "../context/AuthContext";
import { CATEGORY_LIST } from "../data/seedProducts";
import { deduplicateProductsList } from "../lib/api";
import { getCategoryMeta, getCategoryIcon } from "../lib/categoryIcons";

interface ProductListingProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  selectedCategoryProp?: string;
  onCategoryChange?: (category: string) => void;
  searchQueryProp?: string;
}

export const ProductListing: React.FC<ProductListingProps> = ({
  products,
  onSelectProduct,
  selectedCategoryProp = "All",
  onCategoryChange,
  searchQueryProp = "",
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(selectedCategoryProp);
  const [searchQuery, setSearchQuery] = useState<string>(searchQueryProp);
  const [sortBy, setSortBy] = useState<
    "recommended" | "price_asc" | "price_desc" | "rating" | "discount"
  >("recommended");

  // Advanced Filters (Myntra sidebar)
  const [selectedPriceRanges, setSelectedPriceRanges] = useState<string[]>([]);
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [minRating, setMinRating] = useState<number>(0);
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [lowStockOnly, setLowStockOnly] = useState<boolean>(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState<boolean>(false);
  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null);
  const catalogSectionRef = useRef<HTMLDivElement>(null);

  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { user, openAuthModal } = useAuth();
  const [quickAddedId, setQuickAddedId] = useState<string | null>(null);

  // Sync props when header alters category or search
  useEffect(() => {
    if (selectedCategoryProp) {
      setSelectedCategory(selectedCategoryProp);
    }
  }, [selectedCategoryProp]);

  useEffect(() => {
    setSearchQuery(searchQueryProp);
  }, [searchQueryProp]);

  // Deduplicate products
  const uniqueProducts = useMemo(() => deduplicateProductsList(products), [products]);

  // Unique Materials
  const materials = useMemo(() => {
    const mats = new Set<string>();
    uniqueProducts.forEach((p) => {
      if (p.material) {
        // Extract main material keywords
        if (p.material.toLowerCase().includes("brass")) mats.add("Brass");
        if (p.material.toLowerCase().includes("copper")) mats.add("Pure Copper");
        if (p.material.toLowerCase().includes("german silver")) mats.add("German Silver");
        if (p.material.toLowerCase().includes("crystal") || p.material.toLowerCase().includes("sphatika")) mats.add("Sphatika / Crystal");
        if (p.material.toLowerCase().includes("wood") || p.material.toLowerCase().includes("teak")) mats.add("Teak / Wood");
        if (p.material.toLowerCase().includes("silk") || p.material.toLowerCase().includes("velvet")) mats.add("Silk & Velvet");
        if (p.material.toLowerCase().includes("clay")) mats.add("Clay");
      }
    });
    return Array.from(mats);
  }, [uniqueProducts]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    return uniqueProducts
      .filter((product) => {
        // Category filter
        if (
          selectedCategory !== "All" &&
          selectedCategory !== "All Categories" &&
          product.category.toLowerCase().trim() !== selectedCategory.toLowerCase().trim()
        ) {
          return false;
        }

        // Search query filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = product.name.toLowerCase().includes(q);
          const matchDesc = product.description.toLowerCase().includes(q);
          const matchCat = product.category.toLowerCase().includes(q);
          const matchBrand = (product.brand || "").toLowerCase().includes(q);
          if (!matchName && !matchDesc && !matchCat && !matchBrand) {
            return false;
          }
        }

        // Price range filter
        if (selectedPriceRanges.length > 0) {
          const matchPrice = selectedPriceRanges.some((range) => {
            if (range === "under_500") return product.price < 500;
            if (range === "500_1000") return product.price >= 500 && product.price <= 1000;
            if (range === "1000_2000") return product.price > 1000 && product.price <= 2000;
            if (range === "above_2000") return product.price > 2000;
            return true;
          });
          if (!matchPrice) return false;
        }

        // Discount filter
        const discount = product.discountPercent || (product.originalPrice ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0);
        if (minDiscount > 0 && discount < minDiscount) {
          return false;
        }

        // Rating filter
        if (minRating > 0 && (product.rating || 0) < minRating) {
          return false;
        }

        // In Stock filter
        if (inStockOnly && product.stock <= 0) {
          return false;
        }

        // Low stock urgency filter
        if (lowStockOnly && (product.stock > 10 || product.stock <= 0)) {
          return false;
        }

        // Material filter
        if (selectedMaterials.length > 0) {
          const prodMat = (product.material || "").toLowerCase();
          const matchMat = selectedMaterials.some((m) => {
            if (m === "Brass") return prodMat.includes("brass");
            if (m === "Pure Copper") return prodMat.includes("copper");
            if (m === "German Silver") return prodMat.includes("german silver");
            if (m === "Sphatika / Crystal") return prodMat.includes("crystal") || prodMat.includes("sphatika");
            if (m === "Teak / Wood") return prodMat.includes("wood") || prodMat.includes("teak");
            if (m === "Silk & Velvet") return prodMat.includes("silk") || prodMat.includes("velvet");
            if (m === "Clay") return prodMat.includes("clay");
            return false;
          });
          if (!matchMat) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price_asc") return a.price - b.price;
        if (sortBy === "price_desc") return b.price - a.price;
        if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
        if (sortBy === "discount") {
          const discA = a.discountPercent || 0;
          const discB = b.discountPercent || 0;
          return discB - discA;
        }
        // Recommended
        return (b.isFeatured ? 2 : 0) + (b.isBestseller ? 1 : 0) - ((a.isFeatured ? 2 : 0) + (a.isBestseller ? 1 : 0));
      });
  }, [
    products,
    selectedCategory,
    searchQuery,
    selectedPriceRanges,
    minDiscount,
    minRating,
    selectedMaterials,
    inStockOnly,
    sortBy,
  ]);

  const handleQuickAdd = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    if (!user) {
      openAuthModal(`Please sign in or create an account to add "${product.name}" to your shopping bag.`);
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
      setQuickAddedId(product.id);
      setTimeout(() => setQuickAddedId(null), 1800);
    }
  };

  const isHomeView = selectedCategory === "All" && searchQuery.trim() === "";

  const handleCategorySelect = (cat: string, scroll = false) => {
    setSelectedCategory(cat);
    if (onCategoryChange) onCategoryChange(cat);
    if (scroll && catalogSectionRef.current) {
      catalogSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleBackToHome = () => {
    setSelectedCategory("All");
    setSearchQuery("");
    if (onCategoryChange) onCategoryChange("All");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleResetFilters = () => {
    setSelectedCategory("All");
    setSelectedPriceRanges([]);
    setMinDiscount(0);
    setMinRating(0);
    setSelectedMaterials([]);
    setInStockOnly(false);
    setSearchQuery("");
    if (onCategoryChange) onCategoryChange("All");
  };

  const hasActiveFilters =
    selectedCategory !== "All" ||
    selectedPriceRanges.length > 0 ||
    minDiscount > 0 ||
    minRating > 0 ||
    selectedMaterials.length > 0 ||
    inStockOnly ||
    searchQuery !== "";

  return (
    <div className="bg-[#FAF9F6] min-h-screen font-sans">
      {/* =========================================================================
          CASE A: HOMEPAGE VIEW (When no category is selected / Home state)
          Displays Hero Banner, 19 Category Showcase Cards with Photos,
          Festive Highlights, and Quality Guarantees. Product grid is hidden.
      ========================================================================= */}
      {isHomeView ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-6">
          {/* 1. HERO PROMO BANNER */}
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-rose-950 via-stone-900 to-amber-950 text-white p-6 sm:p-10 shadow-xl border border-amber-900/30">
            <div className="relative z-10 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30 text-xs font-bold uppercase tracking-wider mb-3">
                <Sparkles className="w-3.5 h-3.5" /> Grand Festive & Vratham Season
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight text-amber-100">
                Sacred Essentials, German Silver & Pure Brass
              </h1>
              <p className="mt-2 text-xs sm:text-base text-stone-300 max-w-xl leading-relaxed">
                Discover 18 certified devotional categories from Varalaxmi Ammavari sets to 108 Rudraksha Malas, Daily Pooja items, and hand-carved Mandir Peetams.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs text-amber-200 bg-amber-950/70 border border-amber-500/30 px-3 py-2 rounded-xl">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>Use Coupon <strong>FESTIVE15</strong> for 15% Instant Off</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-300 bg-emerald-950/70 border border-emerald-500/30 px-3 py-2 rounded-xl">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Free Express Delivery above ₹999</span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. EXPLORE BY SACRED CATEGORY (HOMEPAGE MAIN FEATURE) */}
          <section id="homepage-category-showcase" className="bg-white rounded-3xl border border-stone-200 shadow-sm p-5 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-5 border-b border-stone-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-pink-100 text-[#EC4899] text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    Browse Catalog
                  </span>
                  <span className="text-xs text-stone-500 font-medium hidden sm:inline">
                    Select a category to view items
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-stone-900 mt-1.5 tracking-tight">
                  Shop by Sacred Category
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
                  Click any category below with its authentic photo to open products in that collection
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  id="btn-category-show-all"
                  onClick={() => handleCategorySelect("All Categories")}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 bg-stone-900 text-white hover:bg-stone-800 shadow-xs cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-pink-400" />
                  <span>Browse All Products ({uniqueProducts.length})</span>
                </button>
              </div>
            </div>

            {/* Grid of 19 Categories with Authentic Images */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-3 sm:gap-4">
              {CATEGORY_LIST.map((cat) => {
                const count = uniqueProducts.filter(
                  (p) => p.category.toLowerCase().trim() === cat.toLowerCase().trim()
                ).length;
                const meta = getCategoryMeta(cat);

                return (
                  <button
                    key={cat}
                    id={`cat-card-${cat.replace(/\s+/g, '-').toLowerCase()}`}
                    onClick={() => handleCategorySelect(cat)}
                    className="group relative text-left p-2.5 sm:p-3 rounded-2xl border border-stone-200/90 bg-stone-50/70 hover:bg-white hover:border-[#EC4899] hover:shadow-lg transition-all duration-200 flex flex-col justify-between cursor-pointer overflow-hidden"
                  >
                    {/* Category Image */}
                    <div className="relative w-full aspect-4/3 rounded-xl overflow-hidden mb-2.5 bg-stone-100 shadow-2xs">
                      <img
                        src={meta.image}
                        alt={cat}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-stone-950/50 via-transparent to-transparent opacity-60 group-hover:opacity-30 transition-opacity" />

                      {meta.isLowStock ? (
                        <span className="absolute top-1.5 right-1.5 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-rose-600 text-white shadow-xs animate-pulse">
                          Low Stock
                        </span>
                      ) : meta.badge ? (
                        <span className="absolute top-1.5 right-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-white/90 backdrop-blur-xs text-stone-800 shadow-xs">
                          {meta.badge}
                        </span>
                      ) : null}
                    </div>

                    <div>
                      <h3 className="text-xs font-bold tracking-tight line-clamp-2 leading-tight text-stone-800 group-hover:text-[#EC4899] transition-colors">
                        {cat}
                      </h3>
                      <div className="flex items-center justify-between mt-1.5 text-[10px] text-stone-500 font-medium">
                        <span>{count} {count === 1 ? "item" : "items"}</span>
                        <span className="text-[11px] font-bold text-stone-400 group-hover:text-[#EC4899] group-hover:translate-x-0.5 transition-all">
                          &rarr;
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. CURATED FESTIVE SPOTLIGHTS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div
              onClick={() => handleCategorySelect("Varalaxmi Vratham")}
              className="group cursor-pointer rounded-2xl overflow-hidden bg-gradient-to-br from-pink-900 to-rose-950 text-white p-6 border border-pink-500/20 shadow-sm relative flex flex-col justify-between min-h-[160px] hover:shadow-md transition"
            >
              <div className="relative z-10">
                <span className="text-[10px] font-black uppercase tracking-widest text-pink-300 bg-pink-500/20 px-2 py-0.5 rounded">
                  Festive Special
                </span>
                <h3 className="text-lg font-bold text-white mt-2">Varalaxmi Vratham Sets</h3>
                <p className="text-xs text-pink-100/80 mt-1">Ammavari faces, designer crowns, silk vastrams & puja kits</p>
              </div>
              <div className="relative z-10 flex items-center gap-1.5 text-xs font-bold text-pink-300 group-hover:text-white mt-4">
                <span>Explore Vratham Collection</span>
                <span>&rarr;</span>
              </div>
            </div>

            <div
              onClick={() => handleCategorySelect("German Silver")}
              className="group cursor-pointer rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 to-stone-950 text-white p-6 border border-slate-500/20 shadow-sm relative flex flex-col justify-between min-h-[160px] hover:shadow-md transition"
            >
              <div className="relative z-10">
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded">
                  Everlasting Shine
                </span>
                <h3 className="text-lg font-bold text-white mt-2">German Silver Collection</h3>
                <p className="text-xs text-stone-300 mt-1">Pooja thalis, diya stands, kalash sets & return gift bowls</p>
              </div>
              <div className="relative z-10 flex items-center gap-1.5 text-xs font-bold text-amber-300 group-hover:text-white mt-4">
                <span>Shop German Silver</span>
                <span>&rarr;</span>
              </div>
            </div>

            <div
              onClick={() => handleCategorySelect("Brass & Copper Items")}
              className="group cursor-pointer rounded-2xl overflow-hidden bg-gradient-to-br from-amber-950 to-orange-950 text-white p-6 border border-amber-500/20 shadow-sm relative flex flex-col justify-between min-h-[160px] hover:shadow-md transition"
            >
              <div className="relative z-10">
                <span className="text-[10px] font-black uppercase tracking-widest text-yellow-300 bg-yellow-500/20 px-2 py-0.5 rounded">
                  Temple Grade
                </span>
                <h3 className="text-lg font-bold text-white mt-2">Brass & Copper Idols</h3>
                <p className="text-xs text-amber-100/80 mt-1">Kamakshi deepams, Gomatha statues, bells & panchapatra</p>
              </div>
              <div className="relative z-10 flex items-center gap-1.5 text-xs font-bold text-yellow-300 group-hover:text-white mt-4">
                <span>View Pure Brass</span>
                <span>&rarr;</span>
              </div>
            </div>
          </div>

          {/* 4. SACRED ASSURANCE / TRUST BADGES */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="flex flex-col items-center p-2">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-2">
                <Sparkles className="w-5 h-5" />
              </div>
              <h4 className="text-xs font-bold text-stone-900">100% Authentic</h4>
              <p className="text-[11px] text-stone-500 mt-0.5">Pure brass, silver & certified items</p>
            </div>
            <div className="flex flex-col items-center p-2">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#EC4899] flex items-center justify-center mb-2">
                <Heart className="w-5 h-5" />
              </div>
              <h4 className="text-xs font-bold text-stone-900">Temple Sanctified</h4>
              <p className="text-[11px] text-stone-500 mt-0.5">Handcrafted with traditional rituals</p>
            </div>
            <div className="flex flex-col items-center p-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h4 className="text-xs font-bold text-stone-900">Secure Dispatch</h4>
              <p className="text-[11px] text-stone-500 mt-0.5">Custom bubble & temple safe packaging</p>
            </div>
            <div className="flex flex-col items-center p-2">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2">
                <Zap className="w-5 h-5" />
              </div>
              <h4 className="text-xs font-bold text-stone-900">Express Delivery</h4>
              <p className="text-[11px] text-stone-500 mt-0.5">Free pan-India shipping &gt; ₹999</p>
            </div>
          </div>
        </div>
      ) : (
        /* =========================================================================
            CASE B: CATEGORY PRODUCT LISTING VIEW (When a category is selected or searched)
            Shows breadcrumbs, category banner, filters sidebar, and product grid.
        ========================================================================= */
        <div ref={catalogSectionRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          {/* Top Breadcrumb & Return to Categories Button */}
          <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-stone-200">
            <div className="flex items-center gap-2 text-xs text-stone-500">
              <button
                onClick={handleBackToHome}
                className="hover:text-[#EC4899] font-medium transition cursor-pointer"
              >
                Home
              </button>
              <span>/</span>
              <button
                onClick={handleBackToHome}
                className="hover:text-[#EC4899] font-medium transition cursor-pointer"
              >
                Categories
              </button>
              <span>/</span>
              <span className="font-bold text-stone-900 truncate max-w-[200px] sm:max-w-none">
                {selectedCategory === "All Categories" ? "All Products" : selectedCategory}
              </span>
            </div>

            <button
              onClick={handleBackToHome}
              className="px-3 py-1.5 bg-white border border-stone-200 text-stone-700 hover:border-[#EC4899] hover:text-[#EC4899] rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-2xs shrink-0"
            >
              <span>&larr; Back to All Categories</span>
            </button>
          </div>

          {/* Active Category Header Banner */}
          {selectedCategory !== "All Categories" && selectedCategory !== "All" && (
            <div className="mb-5 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 flex items-center justify-between flex-wrap gap-4 shadow-xs">
              <div className="flex items-center gap-3.5">
                {(() => {
                  const meta = getCategoryMeta(selectedCategory);
                  return (
                    <img
                      src={meta.image}
                      alt={selectedCategory}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-stone-200 shadow-2xs shrink-0"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  );
                })()}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="bg-pink-100 text-[#EC4899] text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Sacred Collection
                    </span>
                    {getCategoryMeta(selectedCategory).isLowStock && (
                      <span className="bg-rose-100 text-rose-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        High Demand
                      </span>
                    )}
                  </div>
                  <h1 className="text-lg sm:text-2xl font-black text-stone-900 mt-1 tracking-tight">
                    {selectedCategory}
                  </h1>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Showing {filteredProducts.length} handcrafted {filteredProducts.length === 1 ? "product" : "products"} ready for immediate dispatch
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleBackToHome}
                  className="px-3.5 py-2 bg-pink-50 text-[#EC4899] hover:bg-[#EC4899] hover:text-white border border-pink-200 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Explore Other Categories</span>
                </button>
              </div>
            </div>
          )}

          {/* Quick-Switch Horizontal Category Strip */}
          <div className="mb-4 overflow-x-auto pb-2 scrollbar-none flex items-center gap-2">
            <button
              onClick={() => handleCategorySelect("All Categories")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
                selectedCategory === "All Categories"
                  ? "bg-[#EC4899] text-white shadow-xs"
                  : "bg-white text-stone-700 hover:bg-pink-50 border border-stone-200"
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>All Products ({uniqueProducts.length})</span>
            </button>
            {CATEGORY_LIST.map((cat) => {
              const count = uniqueProducts.filter(
                (p) => p.category.toLowerCase().trim() === cat.toLowerCase().trim()
              ).length;
              const isSelected = selectedCategory.toLowerCase().trim() === cat.toLowerCase().trim();
              const meta = getCategoryMeta(cat);
              return (
                <button
                  key={cat}
                  onClick={() => handleCategorySelect(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition flex items-center gap-2 cursor-pointer shrink-0 ${
                    isSelected
                      ? "bg-[#EC4899] text-white shadow-sm font-bold"
                      : "bg-white text-stone-700 hover:bg-pink-50 hover:text-[#EC4899] border border-stone-200"
                  }`}
                >
                  <img
                    src={meta.image}
                    alt={cat}
                    className={`w-4 h-4 rounded-full object-cover shrink-0 ${
                      isSelected ? "border border-white" : "border border-stone-200"
                    }`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                  <span>{cat}</span>
                  {count > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-stone-100 text-stone-500"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

        {/* Header Breadcrumb & Sort Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200 mb-6">
          <div>
            <div className="text-xs text-stone-500 flex items-center gap-1.5">
              <span>Home</span>
              <span>/</span>
              <span>Sacred Essentials</span>
              <span>/</span>
              <span className="font-bold text-stone-800">{selectedCategory}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-stone-900 mt-1 uppercase tracking-tight flex items-center gap-2">
              <span>{selectedCategory === "All" ? "Devotional & Pooja Collection" : selectedCategory}</span>
              <span className="text-xs font-semibold text-stone-500 lowercase">
                - {filteredProducts.length} {filteredProducts.length === 1 ? "item" : "items"}
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            {/* Mobile Filter Toggle Button */}
            <button
              onClick={() => setIsMobileFilterOpen(true)}
              className="lg:hidden px-3.5 py-2 bg-white border border-stone-300 rounded-lg text-xs font-bold text-stone-800 flex items-center gap-2 shadow-xs"
            >
              <Filter className="w-4 h-4 text-[#EC4899]" />
              Filters
              {hasActiveFilters && (
                <span className="w-2 h-2 rounded-full bg-[#EC4899]" />
              )}
            </button>

            {/* Sort Dropdown (Myntra Style) */}
            <div className="flex items-center gap-2 bg-white border border-stone-300 rounded-lg px-3 py-1.5 shadow-xs">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wider hidden sm:inline">
                Sort By:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="text-xs font-bold text-stone-800 bg-transparent focus:outline-hidden cursor-pointer"
              >
                <option value="recommended">Recommended (Bestsellers)</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="discount">Better Discount</option>
                <option value="rating">Customer Rating</option>
              </select>
            </div>
          </div>
        </div>

        {/* Layout: Left Filter Sidebar (Desktop) + Right Grid */}
        <div className="flex gap-8 items-start">
          {/* ==========================================
              LEFT SIDEBAR FILTERS (MYNTRA WORKFLOW)
          ========================================== */}
          <aside className="hidden lg:block w-64 shrink-0 bg-white rounded-xl border border-stone-200 p-5 shadow-xs sticky top-28 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <span className="font-extrabold text-xs tracking-wider uppercase text-stone-900">
                FILTERS
              </span>
              {hasActiveFilters && (
                <button
                  onClick={handleResetFilters}
                  className="text-xs font-bold text-[#EC4899] hover:underline cursor-pointer"
                >
                  CLEAR ALL
                </button>
              )}
            </div>

            {/* 1. Category Filter List with authentic category images */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-stone-900 uppercase tracking-wider block">
                Categories
              </span>
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-2 scrollbar-thin">
                <label className="flex items-center gap-2 text-xs text-stone-700 hover:text-stone-950 cursor-pointer p-1 rounded hover:bg-stone-50">
                  <input
                    type="radio"
                    name="cat_radio"
                    checked={selectedCategory === "All" || selectedCategory === "All Categories"}
                    onChange={() => handleCategorySelect("All Categories")}
                    className="accent-[#EC4899]"
                  />
                  <span className="font-semibold">All Categories ({uniqueProducts.length})</span>
                </label>
                {CATEGORY_LIST.map((c) => {
                  const count = uniqueProducts.filter(
                    (p) => p.category.toLowerCase().trim() === c.toLowerCase().trim()
                  ).length;
                  const isChecked = selectedCategory.toLowerCase().trim() === c.toLowerCase().trim();
                  const meta = getCategoryMeta(c);
                  return (
                    <label
                      key={c}
                      className="flex items-center justify-between text-xs text-stone-700 hover:text-stone-950 cursor-pointer p-1 rounded hover:bg-pink-50/50"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <input
                          type="radio"
                          name="cat_radio"
                          checked={isChecked}
                          onChange={() => handleCategorySelect(c)}
                          className="accent-[#EC4899]"
                        />
                        <img
                          src={meta.image}
                          alt={c}
                          className="w-5 h-5 rounded-md object-cover border border-stone-200 shrink-0"
                          referrerPolicy="no-referrer"
                          loading="lazy"
                        />
                        <span className="truncate">{c}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 ml-1">
                        {meta.isLowStock && (
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
                        )}
                        <span className="text-[10px] text-stone-400">({count})</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* 2. Stock Alerts & Urgency Filters */}
            <div className="pt-4 border-t border-stone-100 space-y-2">
              <span className="text-xs font-bold text-stone-900 uppercase tracking-wider block flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-orange-500" /> Stock & Deals
              </span>
              <div className="space-y-2 text-xs">
                <label className="flex items-center justify-between cursor-pointer p-1 rounded hover:bg-stone-50">
                  <span className="text-stone-700">In Stock Only</span>
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="accent-[#EC4899] w-4 h-4 rounded"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer p-1 rounded hover:bg-rose-50 bg-rose-50/40 border border-rose-100">
                  <div className="flex items-center gap-1 text-rose-700 font-bold">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                    <span>⚡ Low Stock Alerts (&lt;10 left)</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={lowStockOnly}
                    onChange={(e) => setLowStockOnly(e.target.checked)}
                    className="accent-rose-600 w-4 h-4 rounded"
                  />
                </label>
              </div>
            </div>

            {/* 3. Price Brackets */}
            <div className="pt-4 border-t border-stone-100 space-y-2">
              <span className="text-xs font-bold text-stone-900 uppercase tracking-wider block">
                Price Range
              </span>
              <div className="space-y-1.5 text-xs text-stone-700">
                {[
                  { id: "under_500", label: "Under ₹500" },
                  { id: "500_1000", label: "₹500 - ₹1,000" },
                  { id: "1000_2000", label: "₹1,000 - ₹2,000" },
                  { id: "above_2000", label: "Above ₹2,000" },
                ].map((pr) => (
                  <label key={pr.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedPriceRanges.includes(pr.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedPriceRanges([...selectedPriceRanges, pr.id]);
                        } else {
                          setSelectedPriceRanges(selectedPriceRanges.filter((x) => x !== pr.id));
                        }
                      }}
                      className="accent-[#EC4899] rounded"
                    />
                    <span>{pr.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 4. Discount % */}
            <div className="pt-4 border-t border-stone-100 space-y-2">
              <span className="text-xs font-bold text-stone-900 uppercase tracking-wider block">
                Discount Range
              </span>
              <div className="space-y-1.5 text-xs text-stone-700">
                {[10, 20, 30, 40, 50].map((d) => (
                  <label key={d} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="disc_radio"
                      checked={minDiscount === d}
                      onChange={() => setMinDiscount(minDiscount === d ? 0 : d)}
                      className="accent-[#EC4899]"
                    />
                    <span>{d}% and above</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 5. Customer Rating */}
            <div className="pt-4 border-t border-stone-100 space-y-2">
              <span className="text-xs font-bold text-stone-900 uppercase tracking-wider block">
                Customer Rating
              </span>
              <div className="space-y-1.5 text-xs text-stone-700">
                {[4.5, 4.0, 3.5].map((r) => (
                  <label key={r} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="rating_radio"
                      checked={minRating === r}
                      onChange={() => setMinRating(minRating === r ? 0 : r)}
                      className="accent-[#EC4899]"
                    />
                    <span className="flex items-center gap-1">
                      {r}★ & above
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </aside>

          {/* ==========================================
              PRODUCT TILES GRID (MYNTRA CARD DESIGN WITH STOCK ALERTS)
          ========================================== */}
          <div className="flex-1">
            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center shadow-xs">
                <div className="w-16 h-16 rounded-full bg-pink-50 text-[#EC4899] flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-stone-900">No matching products found</h3>
                <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
                  Try adjusting your category, price, or discount filters to discover our sacred essentials.
                </p>
                <button
                  onClick={handleResetFilters}
                  className="mt-6 px-6 py-2.5 bg-[#EC4899] text-white font-bold text-xs rounded-lg shadow-sm hover:opacity-95 transition cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                {filteredProducts.map((product) => {
                  const isWish = isInWishlist(product.id);
                  const discount = product.discountPercent || (product.originalPrice ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0);
                  const displayImg =
                    hoveredProductId === product.id && product.images.length > 1
                      ? product.images[1]
                      : product.images[0];

                  const isCriticalStock = product.stock <= 5;
                  const isLowStock = product.stock > 5 && product.stock <= 10;

                  return (
                    <div
                      key={product.id}
                      onMouseEnter={() => setHoveredProductId(product.id)}
                      onMouseLeave={() => setHoveredProductId(null)}
                      onClick={() => onSelectProduct(product)}
                      className="group bg-white rounded-xl border border-stone-200/80 overflow-hidden shadow-xs hover:shadow-xl hover:border-pink-200 transition-all duration-200 flex flex-col justify-between cursor-pointer relative"
                    >
                      {/* Product Image Stage */}
                      <div className="relative aspect-square bg-stone-100 overflow-hidden">
                        <img
                          src={displayImg}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          referrerPolicy="no-referrer"
                        />

                        {/* Top Badges (Bestseller / Featured / Stock Alert) */}
                        <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
                          {isCriticalStock && (
                            <span className="px-2 py-0.5 bg-rose-600 text-white text-[9px] font-black uppercase tracking-wider rounded shadow-xs flex items-center gap-1 animate-pulse">
                              <Flame className="w-2.5 h-2.5 fill-white" /> ONLY {product.stock} LEFT
                            </span>
                          )}
                          {!isCriticalStock && product.isBestseller && (
                            <span className="px-2 py-0.5 bg-[#EC4899] text-white text-[9px] font-black uppercase tracking-wider rounded shadow-xs">
                              BESTSELLER
                            </span>
                          )}
                          {!isCriticalStock && product.isFeatured && !product.isBestseller && (
                            <span className="px-2 py-0.5 bg-amber-500 text-white text-[9px] font-black uppercase tracking-wider rounded shadow-xs">
                              FEATURED
                            </span>
                          )}
                        </div>

                        {/* Wishlist Heart Button (Myntra Style floating top right) */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWishlist(product);
                          }}
                          title={isWish ? "Remove from wishlist" : "Add to wishlist"}
                          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-stone-700 shadow-sm flex items-center justify-center transition hover:scale-110 z-10 cursor-pointer"
                        >
                          <Heart
                            className={`w-4 h-4 transition-colors ${
                              isWish ? "fill-[#EC4899] text-[#EC4899]" : "text-stone-600 hover:text-[#EC4899]"
                            }`}
                          />
                        </button>

                        {/* Rating Pill (Floating bottom left) */}
                        {product.rating && (
                          <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-white/90 backdrop-blur-xs rounded text-[11px] font-extrabold text-stone-900 flex items-center gap-1 shadow-xs z-10">
                            <span>{product.rating.toFixed(1)}</span>
                            <Star className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                            {product.ratingsCount && (
                              <span className="text-stone-400 font-normal text-[10px] pl-1 border-l border-stone-200">
                                {product.ratingsCount > 999 ? `${(product.ratingsCount / 1000).toFixed(1)}k` : product.ratingsCount}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Product Content Details */}
                      <div className="p-3.5 flex-1 flex flex-col justify-between">
                        <div>
                          {/* Brand Name */}
                          <div className="text-[11px] font-black text-stone-500 uppercase tracking-wider truncate">
                            {product.brand || product.category}
                          </div>

                          {/* Product Title */}
                          <h3 className="text-xs sm:text-sm font-semibold text-stone-800 line-clamp-1 mt-0.5 group-hover:text-[#EC4899] transition">
                            {product.name}
                          </h3>

                          {/* Material / Highlight tagline */}
                          <p className="text-[11px] text-stone-400 truncate mt-0.5">
                            {product.material || product.description.slice(0, 35)}
                          </p>

                          {/* Stock Urgency Line */}
                          {isLowStock && (
                            <div className="mt-1 flex items-center gap-1 text-[10px] text-amber-700 font-semibold bg-amber-50 px-1.5 py-0.5 rounded w-fit">
                              <Zap className="w-3 h-3 text-amber-500" /> Fast Selling • {product.stock} units left
                            </div>
                          )}

                          {/* Pricing Row (Myntra standard: ₹1,899  ₹3,299  (42% OFF)) */}
                          <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-sm sm:text-base font-extrabold text-stone-950">
                              ₹{product.price.toLocaleString("en-IN")}
                            </span>
                            {product.originalPrice && product.originalPrice > product.price && (
                              <span className="text-xs text-stone-400 line-through">
                                ₹{product.originalPrice.toLocaleString("en-IN")}
                              </span>
                            )}
                            {discount > 0 && (
                              <span className="text-[11px] font-extrabold text-orange-600">
                                ({discount}% OFF)
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Quick Add To Bag Action */}
                        <div className="mt-3 pt-2 border-t border-stone-100">
                          <button
                            onClick={(e) => handleQuickAdd(e, product)}
                            className="w-full py-1.5 bg-stone-50 hover:bg-[#EC4899] text-stone-700 hover:text-white border border-stone-200 hover:border-[#EC4899] text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer uppercase tracking-wider"
                          >
                            {quickAddedId === product.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-300" /> ADDED TO BAG
                              </>
                            ) : (
                              <>
                                <ShoppingBag className="w-3.5 h-3.5" /> ADD TO BAG
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Mobile Filters Drawer Modal */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
          <div className="w-full max-w-xs bg-white h-full p-5 overflow-y-auto flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                <span className="font-extrabold text-sm uppercase text-stone-900">
                  FILTERS
                </span>
                <button
                  onClick={() => setIsMobileFilterOpen(false)}
                  className="p-1 text-stone-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Category selector */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-stone-900 uppercase">Categories</span>
                <select
                  value={selectedCategory}
                  onChange={(e) => handleCategorySelect(e.target.value)}
                  className="w-full text-xs p-2 border border-stone-300 rounded-lg bg-stone-50"
                >
                  <option value="All Categories">All Categories ({uniqueProducts.length})</option>
                  {CATEGORY_LIST.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Stock Alerts toggle for mobile */}
              <div className="space-y-2 pt-2 border-t border-stone-100">
                <span className="text-xs font-bold text-stone-900 uppercase">Stock & Availability</span>
                <div className="space-y-2 text-xs">
                  <label className="flex items-center justify-between cursor-pointer p-2 rounded bg-stone-50">
                    <span className="text-stone-700">In Stock Only</span>
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                      className="accent-[#EC4899] w-4 h-4 rounded"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer p-2 rounded bg-rose-50 border border-rose-100 text-rose-700 font-bold">
                    <span>⚡ Low Stock Alerts (&lt;10 left)</span>
                    <input
                      type="checkbox"
                      checked={lowStockOnly}
                      onChange={(e) => setLowStockOnly(e.target.checked)}
                      className="accent-rose-600 w-4 h-4 rounded"
                    />
                  </label>
                </div>
              </div>

              {/* Price filter */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-stone-900 uppercase">Price</span>
                <div className="space-y-1.5 text-xs">
                  {[
                    { id: "under_500", label: "Under ₹500" },
                    { id: "500_1000", label: "₹500 - ₹1,000" },
                    { id: "1000_2000", label: "₹1,000 - ₹2,000" },
                    { id: "above_2000", label: "Above ₹2,000" },
                  ].map((pr) => (
                    <label key={pr.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedPriceRanges.includes(pr.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPriceRanges([...selectedPriceRanges, pr.id]);
                          } else {
                            setSelectedPriceRanges(selectedPriceRanges.filter((x) => x !== pr.id));
                          }
                        }}
                        className="accent-[#EC4899]"
                      />
                      <span>{pr.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-stone-200 flex gap-2">
              <button
                onClick={handleResetFilters}
                className="flex-1 py-2.5 border border-stone-300 text-stone-700 text-xs font-bold rounded-lg"
              >
                Clear All
              </button>
              <button
                onClick={() => setIsMobileFilterOpen(false)}
                className="flex-1 py-2.5 bg-[#EC4899] text-white text-xs font-bold rounded-lg"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
