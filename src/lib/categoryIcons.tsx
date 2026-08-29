import React from "react";
import {
  Flower2,
  Sparkles,
  Flame,
  CircleDot,
  Gem,
  Landmark,
  Image as ImageIcon,
  Diamond,
  Crown,
  BookOpen,
  Bell,
  Shirt,
  SunMedium,
  PartyPopper,
  Gift,
  Calendar,
  ShieldCheck,
  Smile,
  Compass,
  Layers,
} from "lucide-react";

export interface CategoryMeta {
  name: string;
  image: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
  bgClass: string;
  badge?: string;
  isLowStock?: boolean;
}

export const CATEGORY_META_MAP: Record<string, CategoryMeta> = {
  "Garlands": {
    name: "Garlands",
    image: "https://images.unsplash.com/photo-1597848212624-a19eb35e2651?auto=format&fit=crop&w=600&q=80",
    icon: Flower2,
    colorClass: "text-rose-500",
    bgClass: "bg-rose-50 hover:bg-rose-100/70",
    badge: "Trending",
  },
  "German Silver": {
    name: "German Silver",
    image: "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=600&q=80",
    icon: Sparkles,
    colorClass: "text-slate-600",
    bgClass: "bg-slate-100 hover:bg-slate-200/70",
    badge: "Low Stock",
    isLowStock: true,
  },
  "Homam & Vratham": {
    name: "Homam & Vratham",
    image: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80",
    icon: Flame,
    colorClass: "text-orange-500",
    bgClass: "bg-orange-50 hover:bg-orange-100/70",
    badge: "54 Samagri",
  },
  "Mala & Beads": {
    name: "Mala & Beads",
    image: "https://images.unsplash.com/photo-1599707367072-cd6ada2bc375?auto=format&fit=crop&w=600&q=80",
    icon: CircleDot,
    colorClass: "text-amber-700",
    bgClass: "bg-amber-50 hover:bg-amber-100/70",
    badge: "Certified",
  },
  "One Gram Gold & Silver": {
    name: "One Gram Gold & Silver",
    image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=600&q=80",
    icon: Gem,
    colorClass: "text-amber-500",
    bgClass: "bg-amber-50 hover:bg-amber-100/70",
    badge: "Festive",
  },
  "Peetam & Mandir": {
    name: "Peetam & Mandir",
    image: "https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=600&q=80",
    icon: Landmark,
    colorClass: "text-amber-800",
    bgClass: "bg-amber-50 hover:bg-amber-100/70",
  },
  "Photos Frames & Yantras": {
    name: "Photos Frames & Yantras",
    image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=600&q=80",
    icon: ImageIcon,
    colorClass: "text-yellow-600",
    bgClass: "bg-yellow-50 hover:bg-yellow-100/70",
    badge: "24K Gold",
  },
  "Sphatika & Maragaj Items": {
    name: "Sphatika & Maragaj Items",
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80",
    icon: Diamond,
    colorClass: "text-cyan-600",
    bgClass: "bg-cyan-50 hover:bg-cyan-100/70",
    badge: "Rare",
    isLowStock: true,
  },
  "Varalaxmi Vratham": {
    name: "Varalaxmi Vratham",
    image: "https://images.unsplash.com/photo-1610484826967-09c5720778c7?auto=format&fit=crop&w=600&q=80",
    icon: Crown,
    colorClass: "text-pink-600",
    bgClass: "bg-pink-50 hover:bg-pink-100/70",
    badge: "Hot Demand",
    isLowStock: true,
  },
  "Books": {
    name: "Books",
    image: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80",
    icon: BookOpen,
    colorClass: "text-indigo-600",
    bgClass: "bg-indigo-50 hover:bg-indigo-100/70",
  },
  "Brass & Copper Items": {
    name: "Brass & Copper Items",
    image: "https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=600&q=80",
    icon: Bell,
    colorClass: "text-amber-600",
    bgClass: "bg-amber-50 hover:bg-amber-100/70",
    badge: "Pure Brass",
  },
  "Cloth Items": {
    name: "Cloth Items",
    image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80",
    icon: Shirt,
    colorClass: "text-fuchsia-600",
    bgClass: "bg-fuchsia-50 hover:bg-fuchsia-100/70",
  },
  "Daily Pooja Needs": {
    name: "Daily Pooja Needs",
    image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80",
    icon: SunMedium,
    colorClass: "text-orange-600",
    bgClass: "bg-orange-50 hover:bg-orange-100/70",
    badge: "Essential",
  },
  "Decorative & Marriage Items": {
    name: "Decorative & Marriage Items",
    image: "https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=600&q=80",
    icon: PartyPopper,
    colorClass: "text-purple-600",
    bgClass: "bg-purple-50 hover:bg-purple-100/70",
  },
  "Envelopes & Bags": {
    name: "Envelopes & Bags",
    image: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=600&q=80",
    icon: Gift,
    colorClass: "text-red-500",
    bgClass: "bg-red-50 hover:bg-red-100/70",
  },
  "Festival Needs": {
    name: "Festival Needs",
    image: "https://images.unsplash.com/photo-1605289982774-9a6fef564df8?auto=format&fit=crop&w=600&q=80",
    icon: Calendar,
    colorClass: "text-rose-600",
    bgClass: "bg-rose-50 hover:bg-rose-100/70",
    badge: "Festive",
  },
  "Fiber & Steel Items": {
    name: "Fiber & Steel Items",
    image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=600&q=80",
    icon: ShieldCheck,
    colorClass: "text-stone-600",
    bgClass: "bg-stone-100 hover:bg-stone-200/70",
  },
  "Others": {
    name: "Others",
    image: "https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=600&q=80",
    icon: Compass,
    colorClass: "text-teal-600",
    bgClass: "bg-teal-50 hover:bg-teal-100/70",
  },
};

export const getCategoryIcon = (catName: string) => {
  const meta = CATEGORY_META_MAP[catName.trim()];
  if (meta) {
    return meta.icon;
  }
  // Case-insensitive lookup fallback
  const found = Object.keys(CATEGORY_META_MAP).find(
    (k) => k.toLowerCase() === catName.toLowerCase().trim()
  );
  if (found) {
    return CATEGORY_META_MAP[found].icon;
  }
  return Layers;
};

export const getCategoryImage = (catName: string): string => {
  const meta = CATEGORY_META_MAP[catName.trim()];
  if (meta && meta.image) return meta.image;
  const found = Object.keys(CATEGORY_META_MAP).find(
    (k) => k.toLowerCase() === catName.toLowerCase().trim()
  );
  if (found && CATEGORY_META_MAP[found]?.image) return CATEGORY_META_MAP[found].image;
  return "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=600&q=80";
};

export const getCategoryMeta = (catName: string): CategoryMeta => {
  const meta = CATEGORY_META_MAP[catName.trim()];
  if (meta) return meta;
  const found = Object.keys(CATEGORY_META_MAP).find(
    (k) => k.toLowerCase() === catName.toLowerCase().trim()
  );
  if (found) return CATEGORY_META_MAP[found];
  return {
    name: catName,
    image: "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=600&q=80",
    icon: Layers,
    colorClass: "text-stone-600",
    bgClass: "bg-stone-100",
  };
};
