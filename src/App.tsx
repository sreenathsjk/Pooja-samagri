import React, { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { WishlistProvider } from "./context/WishlistContext";
import { Header } from "./components/Header";
import { ProductListing } from "./components/ProductListing";
import { ProductDetail } from "./components/ProductDetail";
import { WishlistPage } from "./components/WishlistPage";
import { CartPage } from "./components/CartPage";
import { CheckoutPage } from "./components/CheckoutPage";
import { OrderConfirmationPage } from "./components/OrderConfirmationPage";
import { OrderTrackingPage } from "./components/OrderTrackingPage";
import { ReturnRequestPage } from "./components/ReturnRequestPage";
import { AuthModal } from "./components/AuthModal";
import { AdminAuthModal } from "./components/AdminAuthModal";
import { AdminPanel } from "./components/AdminPanel";
import { WhatsAppDrawer } from "./components/WhatsAppDrawer";
import { Product, Order, PageView } from "./types";
import { fetchProductsFromStore, fetchWhatsAppLogsAPI, deduplicateProductsList } from "./lib/api";
import { INITIAL_PRODUCTS } from "./data/seedProducts";

function MainApp() {
  const { isAuthModalOpen, openAuthModal, closeAuthModal, isAdmin } = useAuth();
  const [currentView, setCurrentView] = useState<PageView>("browse");
  const [products, setProducts] = useState<Product[]>(() => deduplicateProductsList(INITIAL_PRODUCTS));
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [trackingOrderId, setTrackingOrderId] = useState<string | undefined>(undefined);
  const [returnOrder, setReturnOrder] = useState<Order | null>(null);
  const [whatsAppDrawerOpen, setWhatsAppDrawerOpen] = useState(false);
  const [unreadWhatsAppCount, setUnreadWhatsAppCount] = useState(0);
  const [adminAuthModalOpen, setAdminAuthModalOpen] = useState(false);

  const loadProducts = async () => {
    const prods = await fetchProductsFromStore();
    if (prods && prods.length > 0) {
      setProducts(deduplicateProductsList(prods));
    }
  };

  // Load products on start
  useEffect(() => {
    loadProducts();
  }, []);

  // Poll WhatsApp logs count for notification badge
  useEffect(() => {
    async function checkWhatsApp() {
      const logs = await fetchWhatsAppLogsAPI();
      setUnreadWhatsAppCount(logs.length);
    }
    checkWhatsApp();
    const interval = setInterval(checkWhatsApp, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setCurrentView("product_detail");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleProceedToCheckout = () => {
    setCurrentView("checkout");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOrderSuccess = (order: Order) => {
    setConfirmedOrder(order);
    setCurrentView("order_confirmation");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleTrackOrder = (orderId: string) => {
    setTrackingOrderId(orderId);
    setCurrentView("order_history");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRequestReturn = (order: Order) => {
    setReturnOrder(order);
    setCurrentView("return_page");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category);
    setCurrentView("browse");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentView("browse");
  };

  const handleAdminSecretTrigger = () => {
    if (isAdmin) {
      setCurrentView("admin");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setAdminAuthModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-stone-900 flex flex-col font-sans antialiased selection:bg-[#EC4899] selection:text-white">
      {/* Header Bar (Myntra Style with Mega Menus & Wishlist) */}
      <Header
        currentView={currentView}
        setCurrentView={(view) => {
          setCurrentView(view);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        openAuthModal={() => openAuthModal()}
        openWhatsAppDrawer={() => setWhatsAppDrawerOpen(true)}
        unreadWhatsAppCount={unreadWhatsAppCount}
        onSelectCategory={handleCategorySelect}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {/* 1. BROWSE CATALOG (MYNTRA PLP) */}
        {currentView === "browse" && (
          <ProductListing
            products={products}
            onSelectProduct={handleSelectProduct}
            selectedCategoryProp={selectedCategory}
            onCategoryChange={(c) => setSelectedCategory(c)}
            searchQueryProp={searchQuery}
          />
        )}

        {/* 2. PRODUCT DETAIL PAGE (MYNTRA PDP) */}
        {currentView === "product_detail" && selectedProduct && (
          <ProductDetail
            product={selectedProduct}
            onBack={() => setCurrentView("browse")}
            onProceedToCheckout={handleProceedToCheckout}
            onSelectSimilarProduct={handleSelectProduct}
          />
        )}

        {/* 3. WISHLIST PAGE (MYNTRA WISHLIST) */}
        {currentView === "wishlist" && (
          <WishlistPage
            onContinueShopping={() => setCurrentView("browse")}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {/* 4. CART / BAG PAGE (MYNTRA 3-STEP BAG) */}
        {currentView === "cart" && (
          <CartPage
            onContinueShopping={() => setCurrentView("browse")}
            onProceedToCheckout={handleProceedToCheckout}
          />
        )}

        {/* 5. CHECKOUT PAGE (ADDRESS + RAZORPAY GATEWAY) */}
        {currentView === "checkout" && (
          <CheckoutPage
            onBack={() => setCurrentView("cart")}
            onOrderSuccess={handleOrderSuccess}
          />
        )}

        {/* 6. ORDER CONFIRMATION PAGE (DISPATCH & WHATSAPP TAX INVOICE) */}
        {currentView === "order_confirmation" && confirmedOrder && (
          <OrderConfirmationPage
            order={confirmedOrder}
            onTrackOrder={handleTrackOrder}
            onContinueShopping={() => setCurrentView("browse")}
            onOpenWhatsAppDrawer={() => setWhatsAppDrawerOpen(true)}
          />
        )}

        {/* 7. ORDER TRACKING & HISTORY PAGE */}
        {currentView === "order_history" && (
          <OrderTrackingPage
            initialOrderId={trackingOrderId}
            onRequestReturn={handleRequestReturn}
            onOpenWhatsAppDrawer={() => setWhatsAppDrawerOpen(true)}
          />
        )}

        {/* 8. RETURN REQUEST & RETURN TRACKING PAGE */}
        {currentView === "return_page" && returnOrder && (
          <ReturnRequestPage
            order={returnOrder}
            onBackToOrders={() => setCurrentView("order_history")}
            onOpenWhatsAppDrawer={() => setWhatsAppDrawerOpen(true)}
          />
        )}

        {/* 9. STORE ADMIN PANEL (GUARDED WITH LOGIN) */}
        {currentView === "admin" && (
          isAdmin ? (
            <AdminPanel
              onExit={() => {
                setCurrentView("browse");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onProductsUpdated={loadProducts}
            />
          ) : (
            <div className="max-w-md mx-auto my-24 p-8 bg-white rounded-3xl border border-stone-200 text-center shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-4 text-xl">
                🔒
              </div>
              <h2 className="text-lg font-bold text-stone-900 mb-2">Restricted Admin Area</h2>
              <p className="text-xs text-stone-500 mb-6 leading-relaxed">
                Administrator authentication is required to access the inventory console, orders dispatcher, and WhatsApp logs.
              </p>
              <div className="flex justify-center gap-3">
                <button
                  onClick={() => setCurrentView("browse")}
                  className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-xl transition cursor-pointer"
                >
                  Return to Store
                </button>
                <button
                  onClick={() => setAdminAuthModalOpen(true)}
                  className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl transition shadow-sm cursor-pointer"
                >
                  Admin Login
                </button>
              </div>
            </div>
          )
        )}
      </main>

      {/* Footer (Myntra style) */}
      <footer className="bg-[#18181B] text-stone-400 text-xs py-10 border-t border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-stone-400">
            <div>
              <h4 className="text-stone-100 font-extrabold uppercase tracking-wider text-xs mb-3">
                SACRED COLLECTIONS
              </h4>
              <ul className="space-y-1.5 text-xs">
                <li><button onClick={() => handleCategorySelect("German Silver")} className="hover:text-[#EC4899]">German Silver Thalis</button></li>
                <li><button onClick={() => handleCategorySelect("Brass & Copper Items")} className="hover:text-[#EC4899]">Pure Brass Deepam</button></li>
                <li><button onClick={() => handleCategorySelect("Varalaxmi Vratham")} className="hover:text-[#EC4899]">Varalaxmi Ammavari Sets</button></li>
                <li><button onClick={() => handleCategorySelect("Sphatika & Maragaj Items")} className="hover:text-[#EC4899]">Natural Sphatika Shivling</button></li>
                <li><button onClick={() => handleCategorySelect("Mala & Beads")} className="hover:text-[#EC4899]">108 Rudraksha & Tulsi Malas</button></li>
              </ul>
            </div>

            <div>
              <h4 className="text-stone-100 font-extrabold uppercase tracking-wider text-xs mb-3">
                POOJA & FESTIVALS
              </h4>
              <ul className="space-y-1.5 text-xs">
                <li><button onClick={() => handleCategorySelect("Daily Pooja Needs")} className="hover:text-[#EC4899]">Desi Ghee Diya Wicks</button></li>
                <li><button onClick={() => handleCategorySelect("Festival Needs")} className="hover:text-[#EC4899]">Festive Samagri & Puja Kits</button></li>
                <li><button onClick={() => handleCategorySelect("Homam & Vratham")} className="hover:text-[#EC4899]">Hawan Kunda & 54 Samagri</button></li>
                <li><button onClick={() => handleCategorySelect("Peetam & Mandir")} className="hover:text-[#EC4899]">Carved Teakwood Chowki</button></li>
                <li><button onClick={() => handleCategorySelect("Cloth Items")} className="hover:text-[#EC4899]">Pure Silk Pitambari Dhoti</button></li>
              </ul>
            </div>

            <div>
              <h4 className="text-stone-100 font-extrabold uppercase tracking-wider text-xs mb-3">
                CUSTOMER POLICIES
              </h4>
              <ul className="space-y-1.5 text-xs">
                <li><button onClick={() => setCurrentView("order_history")} className="hover:text-[#EC4899]">Track Orders & AWB</button></li>
                <li><button onClick={() => setCurrentView("order_history")} className="hover:text-[#EC4899]">7-Day Return Policy</button></li>
                <li><button onClick={() => setWhatsAppDrawerOpen(true)} className="hover:text-[#EC4899]">WhatsApp Digital Invoices</button></li>
                <li><span className="text-stone-500">Razorpay Verified Secure</span></li>
              </ul>
            </div>

            <div>
              <h4 className="text-stone-100 font-extrabold uppercase tracking-wider text-xs mb-3">
                EXPERIENCE POOJA SAMAGRI
              </h4>
              <p className="text-xs text-stone-400 leading-relaxed">
                100% certified authentic spiritual articles, brassware, German silver, and festive essentials dispatched with care across India.
              </p>
              <div className="mt-3 flex items-center gap-2 text-stone-300 font-mono text-[11px]">
                <span>⚡ Express Courier Service</span>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-stone-500">
            <div className="flex items-center gap-2">
              <span className="font-bold text-stone-200 tracking-tight text-sm uppercase">POOJA SAMAGRI</span>
              <span>— Myntra-Style Devotional E-Commerce</span>
            </div>
            <div className="flex items-center gap-4 text-stone-400 text-xs">
              <span>All 18 Sacred Categories</span>
              <span>•</span>
              <span>Razorpay Payments</span>
              <span>•</span>
              <span>WhatsApp Alerts</span>
              {/* Stealth hidden trigger: visually inconspicuous dot */}
              <button
                id="stealth-admin-footer-trigger"
                type="button"
                onClick={handleAdminSecretTrigger}
                className="text-stone-700 hover:text-stone-500 transition-colors p-0.5 cursor-default select-none focus:outline-hidden"
                title=""
                aria-label="Secure System Reference"
              >
                •
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
      />

      {/* Admin Auth Modal (Protected Login) */}
      <AdminAuthModal
        isOpen={adminAuthModalOpen}
        onClose={() => setAdminAuthModalOpen(false)}
        onSuccess={() => {
          setCurrentView("admin");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      {/* WhatsApp Live Feed Drawer */}
      <WhatsAppDrawer
        isOpen={whatsAppDrawerOpen}
        onClose={() => setWhatsAppDrawerOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <WishlistProvider>
        <CartProvider>
          <MainApp />
        </CartProvider>
      </WishlistProvider>
    </AuthProvider>
  );
}
