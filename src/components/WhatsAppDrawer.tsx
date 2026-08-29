import React, { useState, useEffect } from "react";
import {
  X,
  MessageSquare,
  CheckCheck,
  RefreshCw,
  Send,
  Phone,
  User,
  ShieldCheck,
  Receipt,
  Copy,
  Check,
  ExternalLink,
  Search,
} from "lucide-react";
import { WhatsAppNotification } from "../types";
import { fetchWhatsAppLogsAPI } from "../lib/api";
import { useAuth } from "../context/AuthContext";

interface WhatsAppDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WhatsAppDrawer: React.FC<WhatsAppDrawerProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [logs, setLogs] = useState<WhatsAppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState<"all" | "receipt" | "tracking" | "returns">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadLogs = async () => {
    setLoading(true);
    const data = await fetchWhatsAppLogsAPI();
    setLogs(data);
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      loadLogs();
      const interval = setInterval(loadLogs, 3000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  const handleCopyMessage = (log: WhatsAppNotification) => {
    navigator.clipboard.writeText(log.message);
    setCopiedId(log.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!isOpen) return null;

  const filteredLogs = logs.filter((log) => {
    if (filterType === "receipt" && log.template !== "order_receipt") return false;
    if (
      filterType === "tracking" &&
      !["payment_confirmed", "shipped", "out_for_delivery", "delivered"].includes(log.template)
    )
      return false;
    if (
      filterType === "returns" &&
      !["return_requested", "pickup_scheduled", "picked_up", "received", "refund_processed"].includes(log.template)
    )
      return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchPhone = log.phone?.toLowerCase().includes(q);
      const matchOrder = log.orderId?.toLowerCase().includes(q);
      const matchMsg = log.message.toLowerCase().includes(q);
      return matchPhone || matchOrder || matchMsg;
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-stone-900/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-stone-100 h-full flex flex-col shadow-2xl border-l border-stone-200">
        {/* WhatsApp Top Header Bar */}
        <div className="bg-[#075E54] text-white p-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-700 flex items-center justify-center font-bold text-white shadow-xs border border-white/20">
              PS
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-sm leading-tight">POOJA SAMAGRI Store</h3>
                <span className="w-3.5 h-3.5 rounded-full bg-emerald-400 text-stone-950 flex items-center justify-center text-[9px] font-black">
                  ✓
                </span>
              </div>
              <p className="text-[11px] text-emerald-100 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                Verified Business Account • Receipts Enabled
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadLogs}
              className="p-1.5 hover:bg-white/10 rounded-full transition text-emerald-100 cursor-pointer"
              title="Refresh messages"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/10 rounded-full transition text-emerald-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Navigation Bar */}
        <div className="bg-[#128C7E] px-3 py-2 text-emerald-50 text-xs flex items-center justify-between gap-1 overflow-x-auto">
          <button
            onClick={() => setFilterType("all")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
              filterType === "all" ? "bg-white text-emerald-900 shadow-xs" : "hover:bg-emerald-700/50"
            }`}
          >
            All Logs ({logs.length})
          </button>
          <button
            onClick={() => setFilterType("receipt")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 ${
              filterType === "receipt" ? "bg-white text-emerald-900 shadow-xs" : "hover:bg-emerald-700/50"
            }`}
          >
            <Receipt className="w-3 h-3" /> Receipts
          </button>
          <button
            onClick={() => setFilterType("tracking")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
              filterType === "tracking" ? "bg-white text-emerald-900 shadow-xs" : "hover:bg-emerald-700/50"
            }`}
          >
            Tracking
          </button>
          <button
            onClick={() => setFilterType("returns")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
              filterType === "returns" ? "bg-white text-emerald-900 shadow-xs" : "hover:bg-emerald-700/50"
            }`}
          >
            Returns
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-2.5 bg-stone-200/70 border-b border-stone-300">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
            <input
              type="text"
              placeholder="Search by phone, order ID, or text..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-white rounded-lg text-xs border border-stone-300 focus:outline-hidden focus:ring-1 focus:ring-emerald-600"
            />
          </div>
        </div>

        {/* Chat Feed Messages Area */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#EFEAE2] bg-opacity-95">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-16 text-stone-500 space-y-2">
              <div className="w-12 h-12 rounded-full bg-stone-200/80 flex items-center justify-center mx-auto text-stone-400">
                <MessageSquare className="w-6 h-6" />
              </div>
              <p className="text-xs font-semibold text-stone-700">No WhatsApp messages found</p>
              <p className="text-[11px] text-stone-500 max-w-xs mx-auto">
                Complete a Razorpay checkout or trigger status updates to observe live WhatsApp receipts.
              </p>
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isReceipt = log.template === "order_receipt";
              const cleanPhone = log.phone ? log.phone.replace(/[^0-9]/g, "") : "";
              const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(log.message)}`;

              return (
                <div
                  key={log.id}
                  className={`rounded-lg rounded-tl-xs p-3 shadow-xs max-w-[94%] border space-y-2 ${
                    isReceipt
                      ? "bg-emerald-50/90 border-emerald-300 ring-1 ring-emerald-400/20"
                      : "bg-white border-stone-200"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] text-emerald-900 font-bold border-b border-stone-200/60 pb-1.5">
                    <div className="flex items-center gap-1.5">
                      {isReceipt && <Receipt className="w-3.5 h-3.5 text-emerald-700" />}
                      <span className="uppercase tracking-wider">
                        {isReceipt ? "TAX INVOICE & RECEIPT" : log.template.replace(/_/g, " ")}
                      </span>
                    </div>
                    <span className="text-stone-500 font-mono font-normal">{log.phone}</span>
                  </div>

                  <p className="text-xs text-stone-900 font-sans whitespace-pre-wrap leading-relaxed">
                    {log.message}
                  </p>

                  <div className="flex items-center justify-between gap-1 text-[10px] text-stone-500 pt-1 border-t border-stone-100">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopyMessage(log)}
                        className="inline-flex items-center gap-1 text-stone-600 hover:text-stone-900 cursor-pointer font-medium"
                      >
                        {copiedId === log.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy
                          </>
                        )}
                      </button>

                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900 font-medium"
                      >
                        <ExternalLink className="w-3 h-3" /> Open
                      </a>
                    </div>

                    <div className="flex items-center gap-1 text-stone-400">
                      <span>
                        {new Date(log.timestamp).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      <CheckCheck className="w-3.5 h-3.5 text-blue-500 inline" />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer simulation bar */}
        <div className="p-3 bg-white border-t border-stone-200 flex items-center justify-between text-xs text-stone-500">
          <span className="text-[11px] flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            Live WhatsApp Notification Bot
          </span>
          <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded font-mono font-bold">
            RECEIPTS ENABLED
          </span>
        </div>
      </div>
    </div>
  );
};
