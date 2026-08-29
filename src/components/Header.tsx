import React, { useState, useEffect } from "react";
import {
  ShoppingBag,
  Heart,
  User as UserIcon,
  ChevronDown,
  Menu,
  X,
  Package,
  ShieldCheck,
  MessageSquare,
  Sparkles,
  LogIn,
  LogOut,
  ChevronRight,
  Truck,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useAuth } from "../context/AuthContext";
import { PageView } from "../types";
import { CATEGORY_LIST } from "../data/seedProducts";
import { getCategoryMeta } from "../lib/categoryIcons";

interface HeaderProps {
  currentView: PageView;
  setCurrentView: (view: PageView) => void;
  openAuthModal: () => void;
  openWhatsAppDrawer: () => void;
  unreadWhatsAppCount: number;
  onSelectCategory?: (category: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  setCurrentView,
  openAuthModal,
  openWhatsAppDrawer,
  unreadWhatsAppCount,
  onSelectCategory,
}) => {
  const { totalItems, cartTotal } = useCart();
  const { totalWishlistItems } = useWishlist();
  const { user, logout, isAdmin, toggleAdminMode } = useAuth();
  
  const [sideMenuOpen, setSideMenuOpen] = useState(false);
  const [activeMegaMenu, setActiveMegaMenu] = useState<string | null>(null);

  // Close side menu on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSideMenuOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleCategoryClick = (cat: string) => {
    if (onSelectCategory) {
      onSelectCategory(cat);
    }
    setCurrentView("browse");
    setActiveMegaMenu(null);
    setSideMenuOpen(false);
  };

  const handleNavigate = (view: PageView) => {
    setCurrentView(view);
    setSideMenuOpen(false);
  };

  const megaMenuGroups = [
    {
      title: "METALS & IDOLS",
      categories: ["German Silver", "Brass & Copper Items", "One Gram Gold & Silver", "Fiber & Steel Items"],
    },
    {
      title: "FESTIVALS & VRATHAMS",
      categories: ["Varalaxmi Vratham", "Festival Needs", "Homam & Vratham"],
    },
    {
      title: "POOJA & MANDIR",
      categories: ["Daily Pooja Needs", "Peetam & Mandir", "Photos Frames & Yantras", "Books"],
    },
    {
      title: "DECOR & DEVOTION",
      categories: ["Garlands", "Cloth Items", "Decorative & Marriage Items", "Envelopes & Bags", "Sphatika & Maragaj Items", "Mala & Beads", "Others"],
    },
  ];

  const totalBadges = totalItems + totalWishlistItems + unreadWhatsAppCount;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200 shadow-xs font-sans">
        {/* MAIN HEADER BAR */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20 gap-3 sm:gap-6">
            {/* Brand Logo & Tagline */}
            <div className="flex items-center gap-6 shrink-0">
              <button
                id="brand-logo-btn"
                onClick={() => {
                  if (onSelectCategory) onSelectCategory("All");
                  setCurrentView("browse");
                  setSideMenuOpen(false);
                }}
                className="text-left group flex flex-col focus:outline-hidden select-none cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#EC4899] via-[#F43F5E] to-[#FB923C] flex items-center justify-center text-white font-black shadow-xs">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span className="text-xl sm:text-2xl font-black tracking-tighter text-stone-900 uppercase">
                    POOJA SAMAGRI
                  </span>
                </div>
                <span className="text-[9px] font-bold tracking-widest text-[#EC4899] uppercase -mt-0.5 ml-9.5 hidden sm:block">
                  VEDIC LIFESTYLE & POOJA
                </span>
              </button>

              {/* Desktop Categories Navigation Links */}
              <nav className="hidden lg:flex items-center gap-1 font-bold text-[13px] tracking-wide text-stone-800">
                {megaMenuGroups.map((group, idx) => (
                  <div
                    key={idx}
                    className="relative group"
                    onMouseEnter={() => setActiveMegaMenu(group.title)}
                    onMouseLeave={() => setActiveMegaMenu(null)}
                  >
                    <button
                      className={`px-3 py-6 flex items-center gap-1 hover:text-[#EC4899] transition border-b-2 cursor-pointer ${
                        activeMegaMenu === group.title
                          ? "border-[#EC4899] text-[#EC4899]"
                          : "border-transparent"
                      }`}
                    >
                      <span>{group.title}</span>
                      <ChevronDown className="w-3 h-3 opacity-60 group-hover:rotate-180 transition-transform" />
                    </button>

                    {/* Mega Menu Dropdown */}
                    {activeMegaMenu === group.title && (
                      <div className="absolute top-full left-0 w-80 bg-white rounded-b-2xl shadow-2xl border border-stone-200 p-3.5 animate-in fade-in duration-150 z-50">
                        <div className="flex items-center justify-between px-2.5 py-1 border-b border-stone-100 mb-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-stone-400">
                            {group.title}
                          </span>
                          <span className="text-[10px] text-stone-400 font-medium">
                            {group.categories.length} Categories
                          </span>
                        </div>
                        <div className="space-y-1">
                          {group.categories.map((cat) => {
                            const meta = getCategoryMeta(cat);
                            return (
                              <button
                                key={cat}
                                onClick={() => handleCategoryClick(cat)}
                                className="w-full text-left px-2.5 py-2 text-xs font-semibold text-stone-700 hover:text-[#EC4899] hover:bg-pink-50/70 rounded-xl transition flex items-center justify-between group/item cursor-pointer"
                              >
                                <div className="flex items-center gap-2.5 truncate">
                                  <img
                                    src={meta.image}
                                    alt={cat}
                                    className="w-7 h-7 rounded-lg object-cover border border-stone-200 shrink-0 transition group-hover/item:scale-105"
                                    referrerPolicy="no-referrer"
                                    loading="lazy"
                                  />
                                  <span className="truncate">{cat}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                  {meta.isLowStock && (
                                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-rose-100 text-rose-700 animate-pulse">
                                      Low Stock
                                    </span>
                                  )}
                                  {meta.badge && !meta.isLowStock && (
                                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-stone-100 text-stone-600">
                                      {meta.badge}
                                    </span>
                                  )}
                                  <span className="text-[10px] text-stone-400 group-hover/item:text-[#EC4899] font-normal transition">&rarr;</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </nav>
            </div>

            {/* Right: Menu Trigger */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                id="header-side-menu-trigger"
                onClick={() => setSideMenuOpen(true)}
                className="group relative flex items-center gap-2.5 px-4 py-2.5 bg-stone-900 hover:bg-[#EC4899] text-white rounded-2xl transition-all duration-200 shadow-sm hover:shadow-md cursor-pointer select-none"
                aria-label="Open Side Menu"
              >
                <Menu className="w-5 h-5 transition-transform group-hover:scale-110" />
                <span className="text-xs font-bold tracking-wide">
                  Menu
                </span>

                {/* Combined Notification Badge */}
                {totalBadges > 0 && (
                  <span className="flex items-center justify-center min-w-[20px] h-5 px-1 bg-[#EC4899] group-hover:bg-white group-hover:text-[#EC4899] text-white text-[10px] font-black rounded-full border border-stone-900 group-hover:border-transparent transition-colors">
                    {totalBadges}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* =========================================================================
          5. SIDE MENU BAR DRAWER (CONTAINS PROFILE, CART, WISHLIST, WHATSAPP & CATEGORIES)
      ========================================================================= */}
      {sideMenuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end animate-in fade-in duration-200">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setSideMenuOpen(false)}
          />

          {/* Slide-in Drawer Container */}
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10 overflow-hidden animate-in slide-in-from-right duration-300">
            {/* Drawer Header */}
            <div className="p-4 sm:p-5 border-b border-stone-200 flex items-center justify-between bg-stone-50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#EC4899] to-[#F43F5E] flex items-center justify-center text-white font-black shadow-2xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-stone-900 tracking-tight">POOJA SAMAGRI MENU</h3>
                  <p className="text-[10px] text-stone-500 font-medium">Sacred Vedic Catalog & Services</p>
                </div>
              </div>

              <button
                id="btn-close-side-menu"
                onClick={() => setSideMenuOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-200/80 hover:bg-stone-300 text-stone-700 flex items-center justify-center transition cursor-pointer"
                aria-label="Close Menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
              {/* 1. USER PROFILE SECTION */}
              <div className="bg-gradient-to-br from-stone-900 to-stone-950 text-white rounded-2xl p-4 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-pink-500/10 rounded-full blur-2xl pointer-events-none" />
                {user ? (
                  <div className="space-y-3 relative z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-[#EC4899] to-amber-500 flex items-center justify-center text-white font-black text-sm shadow-md">
                        {user.displayName ? user.displayName.charAt(0).toUpperCase() : <UserIcon className="w-5 h-5" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-white truncate">
                            {user.displayName || "Blessed Devotee"}
                          </span>
                          <span className="text-[9px] bg-pink-500/30 text-pink-300 px-1.5 py-0.2 rounded font-mono">
                            Verified
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-400 font-mono truncate">
                          {user.email || user.phoneNumber || "Vedic Member"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-stone-800">
                      <button
                        onClick={() => handleNavigate("order_history")}
                        className="flex-1 py-1.5 px-2.5 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <Package className="w-3.5 h-3.5 text-pink-400" />
                        <span>My Orders</span>
                      </button>
                      <button
                        onClick={() => {
                          logout();
                          setSideMenuOpen(false);
                        }}
                        className="py-1.5 px-2.5 bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/40 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 relative z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center text-stone-300">
                        <UserIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white">Welcome, Blessed Devotee</h4>
                        <p className="text-[11px] text-stone-400">Sign in for orders, instant receipts & wishlist</p>
                      </div>
                    </div>
                    <button
                      id="side-menu-login-btn"
                      onClick={() => {
                        openAuthModal();
                        setSideMenuOpen(false);
                      }}
                      className="w-full py-2.5 bg-gradient-to-r from-[#EC4899] to-[#F43F5E] hover:from-[#db2777] hover:to-[#e11d48] text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>LOGIN / SIGN UP</span>
                    </button>
                  </div>
                )}
              </div>

              {/* 2. PRIMARY ACTION TILES (WISHLIST, CART, WHATSAPP, ORDERS) */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-black uppercase tracking-wider text-stone-400 px-1">
                  Quick Access
                </div>

                {/* Shopping Bag / Cart Button */}
                <button
                  id="side-menu-cart-btn"
                  onClick={() => handleNavigate("cart")}
                  className={`w-full p-3 rounded-2xl border transition-all duration-200 flex items-center justify-between cursor-pointer ${
                    currentView === "cart"
                      ? "bg-pink-50 border-[#EC4899] ring-1 ring-[#EC4899]/30"
                      : "bg-stone-50/80 hover:bg-white border-stone-200 hover:border-pink-200 hover:shadow-sm"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-pink-100 text-[#EC4899] flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <div className="text-xs font-bold text-stone-900">Shopping Bag</div>
                      <div className="text-[11px] text-stone-500">
                        {totalItems > 0 ? `${totalItems} item(s) • ₹${cartTotal.toLocaleString("en-IN")}` : "Your bag is empty"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {totalItems > 0 ? (
                      <span className="px-2 py-0.5 bg-[#EC4899] text-white text-[10px] font-black rounded-full shadow-2xs">
                        {totalItems}
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-stone-400" />
                    )}
                  </div>
                </button>

                {/* Wishlist Button */}
                <button
                  id="side-menu-wishlist-btn"
                  onClick={() => handleNavigate("wishlist")}
                  className={`w-full p-3 rounded-2xl border transition-all duration-200 flex items-center justify-between cursor-pointer ${
                    currentView === "wishlist"
                      ? "bg-pink-50 border-[#EC4899] ring-1 ring-[#EC4899]/30"
                      : "bg-stone-50/80 hover:bg-white border-stone-200 hover:border-pink-200 hover:shadow-sm"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                      <Heart className={`w-5 h-5 ${totalWishlistItems > 0 ? "fill-rose-500" : ""}`} />
                    </div>
                    <div className="text-left">
                      <div className="text-xs font-bold text-stone-900">My Sacred Wishlist</div>
                      <div className="text-[11px] text-stone-500">
                        {totalWishlistItems > 0 ? `${totalWishlistItems} saved favorite(s)` : "Save items you love"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {totalWishlistItems > 0 ? (
                      <span className="px-2 py-0.5 bg-rose-500 text-white text-[10px] font-black rounded-full shadow-2xs">
                        {totalWishlistItems}
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-stone-400" />
                    )}
                  </div>
                </button>

                {/* WhatsApp Live Receipts & Updates */}
                <button
                  id="side-menu-whatsapp-btn"
                  onClick={() => {
                    openWhatsAppDrawer();
                    setSideMenuOpen(false);
                  }}
                  className="w-full p-3 rounded-2xl border bg-emerald-50/60 hover:bg-emerald-50 border-emerald-200/80 hover:border-emerald-300 transition-all duration-200 flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <MessageSquare className="w-5 h-5 fill-white" />
                    </div>
                    <div className="text-left">
                      <div className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                        <span>WhatsApp Live Feed</span>
                        <span className="text-[9px] bg-emerald-200 text-emerald-900 font-extrabold px-1.5 py-0.2 rounded">
                          Digital Tax Invoices
                        </span>
                      </div>
                      <div className="text-[11px] text-emerald-800/80">
                        Instant PDF dispatch & delivery tracking
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {unreadWhatsAppCount > 0 ? (
                      <span className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-black rounded-full animate-pulse">
                        {unreadWhatsAppCount}
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-emerald-600" />
                    )}
                  </div>
                </button>

                {/* Orders & Live Tracking */}
                <button
                  id="side-menu-orders-btn"
                  onClick={() => handleNavigate("order_history")}
                  className={`w-full p-3 rounded-2xl border transition-all duration-200 flex items-center justify-between cursor-pointer ${
                    currentView === "order_history"
                      ? "bg-pink-50 border-[#EC4899] ring-1 ring-[#EC4899]/30"
                      : "bg-stone-50/80 hover:bg-white border-stone-200 hover:border-pink-200 hover:shadow-sm"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                      <Package className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <div className="text-xs font-bold text-stone-900">Orders & Tracking</div>
                      <div className="text-[11px] text-stone-500">View past purchases and real-time status</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-stone-400" />
                </button>

                {/* Admin Switch / Panel Link */}
                {isAdmin && (
                  <button
                    id="side-menu-admin-panel-btn"
                    onClick={() => handleNavigate("admin")}
                    className={`w-full p-3 rounded-2xl border transition-all duration-200 flex items-center justify-between cursor-pointer ${
                      currentView === "admin"
                        ? "bg-amber-100 border-amber-400 text-amber-900"
                        : "bg-amber-50/90 hover:bg-amber-100 border-amber-200 text-amber-900"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center shrink-0 font-bold">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div className="text-left">
                        <div className="text-xs font-bold text-amber-950">Store Admin Portal</div>
                        <div className="text-[11px] text-amber-800">Inventory, price editor & order dispatcher</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold bg-amber-200 px-2 py-0.5 rounded text-amber-900">
                      Active
                    </span>
                  </button>
                )}
              </div>

              {/* 3. BROWSE SACRED CATEGORIES (ALL 18) */}
              <div className="space-y-2 pt-2 border-t border-stone-200">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-stone-400">
                    All 18 Sacred Categories
                  </span>
                  <button
                    onClick={() => handleCategoryClick("All Categories")}
                    className="text-[11px] font-bold text-[#EC4899] hover:underline cursor-pointer"
                  >
                    View All Products
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-1.5 max-h-72 overflow-y-auto pr-1">
                  {CATEGORY_LIST.map((cat) => {
                    const meta = getCategoryMeta(cat);
                    return (
                      <button
                        key={cat}
                        onClick={() => handleCategoryClick(cat)}
                        className="w-full text-left p-2 hover:bg-pink-50 hover:border-pink-200 border border-transparent rounded-xl text-xs font-medium transition flex items-center justify-between group cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <img
                            src={meta.image}
                            alt={cat}
                            className="w-7 h-7 rounded-lg object-cover border border-stone-200 shrink-0 group-hover:scale-105 transition-transform"
                            referrerPolicy="no-referrer"
                            loading="lazy"
                          />
                          <span className="font-semibold text-stone-800 group-hover:text-[#EC4899] truncate">
                            {cat}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          {meta.isLowStock && (
                            <span className="text-[9px] font-black px-1.5 py-0.2 rounded-full bg-rose-100 text-rose-700 animate-pulse">
                              Low Stock
                            </span>
                          )}
                          <ChevronRight className="w-3.5 h-3.5 text-stone-300 group-hover:text-[#EC4899] transition-colors" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. FOOTER ASSURANCES */}
              <div className="bg-stone-100/80 rounded-2xl p-3.5 text-stone-600 text-xs space-y-2 border border-stone-200/60">
                <div className="flex items-center gap-2 text-stone-800 font-bold text-[11px]">
                  <Truck className="w-4 h-4 text-[#EC4899]" />
                  <span>Free Express Pan-India Delivery &gt; ₹999</span>
                </div>
                <div className="flex items-center gap-2 text-stone-800 font-bold text-[11px]">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>100% Certified Temple Sanctified Items</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
