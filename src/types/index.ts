export interface ProductVariant {
  id: string;
  name: string; // e.g. "Size", "Color"
  options: string[]; // e.g. ["S", "M", "L", "XL"] or ["Midnight Black", "Sage Green"]
}

export interface Product {
  id: string;
  name: string;
  brand?: string;
  description: string;
  category: string;
  price: number; // in INR ₹
  originalPrice?: number;
  discountPercent?: number;
  images: string[];
  stock: number;
  variants: ProductVariant[];
  sku?: string;
  rating?: number;
  ratingsCount?: number;
  reviewsCount?: number;
  material?: string;
  dimensions?: string;
  specifications?: Record<string, string>;
  highlights?: string[];
  isFeatured?: boolean;
  isBestseller?: boolean;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  selectedVariants: Record<string, string>; // e.g. { "Size": "M", "Color": "Black" }
  maxStock: number;
}

export interface CustomerInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

export type PaymentStatus = "pending" | "paid" | "failed";

export type DeliveryStatus =
  | "manifested"
  | "shipped"
  | "out_for_delivery"
  | "delivered";

export interface StatusHistoryEvent {
  status: string;
  location: string;
  timestamp: string;
  activity: string;
}

export interface DeliveryShipment {
  trackingId: string; // AWB Number
  courierName: string;
  currentStatus: DeliveryStatus;
  estimatedDelivery?: string;
  updatedAt: string;
  events: StatusHistoryEvent[];
}

export interface Order {
  id: string;
  items: CartItem[];
  customer: CustomerInfo;
  paymentStatus: PaymentStatus;
  paymentDetails: {
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    method?: string;
    paidAt?: string;
  };
  totalAmount: number;
  deliveryPartnerTrackingId: string;
  courierName: string;
  currentStatus: DeliveryStatus;
  shipmentDetails?: DeliveryShipment;
  createdAt: string;
  updatedAt: string;
  userId?: string;
}

export type ReturnStatus =
  | "return_requested"
  | "pickup_scheduled"
  | "picked_up"
  | "received"
  | "refund_processed";

export interface ReturnRequest {
  id: string;
  orderId: string;
  userId?: string;
  customer: CustomerInfo;
  items: CartItem[];
  reason: string;
  comments?: string;
  returnShipmentTrackingId: string;
  courierName: string;
  currentStatus: ReturnStatus;
  refundAmount: number;
  refundMethod?: string;
  events: StatusHistoryEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface WhatsAppNotification {
  id: string;
  phone: string;
  orderId?: string;
  returnId?: string;
  template: string;
  message: string;
  timestamp: string;
  status: "sent" | "delivered" | "read";
}

export interface UserProfile {
  uid: string;
  email?: string | null;
  phoneNumber?: string | null;
  displayName?: string | null;
  isAdmin?: boolean;
}

export type PageView =
  | "browse"
  | "product_detail"
  | "wishlist"
  | "cart"
  | "checkout"
  | "order_confirmation"
  | "order_history"
  | "return_page"
  | "admin";
