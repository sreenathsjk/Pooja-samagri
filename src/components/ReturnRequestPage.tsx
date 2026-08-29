import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  RotateCcw,
  Truck,
  CheckCircle,
  Clock,
  MapPin,
  RefreshCw,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { Order, ReturnRequest, ReturnStatus, StatusHistoryEvent } from "../types";
import {
  createReturnShipmentAPI,
  createReturnInStore,
  getReturnFromStore,
  getReturnTrackingAPI,
  sendWhatsAppNotificationAPI,
} from "../lib/api";

interface ReturnRequestPageProps {
  order: Order;
  onBackToOrders: () => void;
  onOpenWhatsAppDrawer: () => void;
}

export const ReturnRequestPage: React.FC<ReturnRequestPageProps> = ({
  order,
  onBackToOrders,
  onOpenWhatsAppDrawer,
}) => {
  const [existingReturn, setExistingReturn] = useState<ReturnRequest | null>(null);
  const [loadingReturn, setLoadingReturn] = useState(true);
  const [reason, setReason] = useState("Defective or damaged item received");
  const [comments, setComments] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [syncingTracking, setSyncingTracking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Check if a return already exists for this order in Firestore
  const loadExistingReturn = async () => {
    setLoadingReturn(true);
    const returnId = `RET-${order.id.replace("ORD-", "")}`;
    const ret = await getReturnFromStore(returnId);
    if (ret) {
      setExistingReturn(ret);
      // Fetch latest tracking from Delivery Partner API
      try {
        const liveTracking = await getReturnTrackingAPI(ret.id);
        if (liveTracking.success) {
          setExistingReturn({
            ...ret,
            currentStatus: liveTracking.currentStatus || ret.currentStatus,
            events: liveTracking.events || ret.events,
            returnShipmentTrackingId: liveTracking.trackingId || ret.returnShipmentTrackingId,
          });
        }
      } catch (e) {
        console.warn("Could not sync return tracking:", e);
      }
    }
    setLoadingReturn(false);
  };

  useEffect(() => {
    loadExistingReturn();
  }, [order.id]);

  const handleCreateReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const returnId = `RET-${order.id.replace("ORD-", "")}`;

      // Step 1: Hand off return shipment creation to Delivery Partner API
      const partnerRes = await createReturnShipmentAPI({
        returnId,
        orderId: order.id,
        customer: order.customer,
        reason,
      });

      const returnRecord: ReturnRequest = {
        id: returnId,
        orderId: order.id,
        userId: order.userId,
        customer: order.customer,
        items: order.items,
        reason,
        comments,
        returnShipmentTrackingId: partnerRes.returnTrackingId || `RET-AWB${Math.floor(10000000 + Math.random() * 90000000)}IN`,
        courierName: partnerRes.courierName || "Bluedart Reverse Logistics",
        currentStatus: "return_requested",
        refundAmount: order.totalAmount,
        refundMethod: "Original Razorpay Payment Method",
        events: [
          {
            status: "return_requested",
            location: order.customer.city,
            timestamp: new Date().toISOString(),
            activity: `Return initiated by customer. Reason: ${reason}`,
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Step 2: Save to Firestore
      await createReturnInStore(returnRecord);

      // Step 3: Dispatch WhatsApp notification to customer for return_requested
      await sendWhatsAppNotificationAPI({
        phone: order.customer.phone,
        customerName: order.customer.name,
        eventType: "return_requested",
        orderId: order.id,
        returnId: returnRecord.id,
        trackingId: returnRecord.returnShipmentTrackingId,
        courierName: returnRecord.courierName,
        amount: returnRecord.refundAmount,
      });

      setExistingReturn(returnRecord);
      setIsSubmitting(false);
    } catch (err: any) {
      console.error("Error creating return:", err);
      setIsSubmitting(false);
      setErrorMsg(err.message || "Failed to create return request.");
    }
  };

  const handleSyncReturnTracking = async () => {
    if (!existingReturn) return;
    setSyncingTracking(true);
    try {
      const res = await getReturnTrackingAPI(existingReturn.id);
      if (res.success) {
        setExistingReturn((prev) =>
          prev
            ? {
                ...prev,
                currentStatus: res.currentStatus || prev.currentStatus,
                events: res.events || prev.events,
              }
            : null
        );
      }
    } catch (e) {
      console.warn("Sync failed:", e);
    } finally {
      setSyncingTracking(false);
    }
  };

  const returnStages = [
    { key: "return_requested", label: "Return Requested", desc: "Reverse AWB Created" },
    { key: "pickup_scheduled", label: "Pickup Scheduled", desc: "Courier Slot Booked" },
    { key: "picked_up", label: "Item Picked Up", desc: "Collected from Doorstep" },
    { key: "received", label: "Received at Warehouse", desc: "Quality Inspection" },
    { key: "refund_processed", label: "Refund Processed", desc: "Credited via Razorpay" },
  ];

  const getReturnStageIndex = (status: string) => {
    const idx = returnStages.findIndex((s) => s.key === status);
    return idx >= 0 ? idx : 0;
  };

  const currentStageIndex = existingReturn ? getReturnStageIndex(existingReturn.currentStatus) : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <button
        id="return-back-btn"
        onClick={onBackToOrders}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-stone-600 hover:text-stone-900 mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Orders
      </button>

      <div className="mb-8 pb-4 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
              Order Return & Replacement
            </h1>
            <span className="text-xs bg-stone-100 text-stone-800 px-2.5 py-0.5 rounded-full font-mono font-bold">
              Order #{order.id}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Track reverse logistics pickup, warehouse receipt, and Razorpay refund lifecycle.
          </p>
        </div>

        <button
          onClick={onOpenWhatsAppDrawer}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 hover:bg-emerald-100 transition self-start sm:self-auto"
        >
          <MessageSquare className="w-4 h-4 fill-emerald-600 text-emerald-600" />
          WhatsApp Updates
        </button>
      </div>

      {loadingReturn ? (
        <div className="text-center py-16 text-stone-500">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-stone-400" />
          <p className="text-xs font-semibold">Checking return status...</p>
        </div>
      ) : existingReturn ? (
        /* RETURN TRACKING STATUS SCREEN (on the same page) */
        <div className="space-y-6">
          {/* Status Header Card */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-stone-900 text-white flex items-center justify-center">
                    <RotateCcw className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-stone-900 font-mono">
                      Return #{existingReturn.id}
                    </h2>
                    <p className="text-xs text-stone-500">
                      Reason: <span className="font-medium text-stone-800">{existingReturn.reason}</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  id="return-sync-btn"
                  onClick={handleSyncReturnTracking}
                  disabled={syncingTracking}
                  className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-lg transition flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingTracking ? "animate-spin" : ""}`} />
                  Sync Reverse Logistics
                </button>
              </div>
            </div>

            {/* Logistics details */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-stone-400 block text-[10px] uppercase font-bold">
                  Reverse Courier
                </span>
                <span className="font-bold text-stone-800 mt-0.5 block">
                  {existingReturn.courierName}
                </span>
              </div>

              <div>
                <span className="text-stone-400 block text-[10px] uppercase font-bold">
                  Return AWB Tracking
                </span>
                <span className="font-mono font-bold text-stone-900 mt-0.5 block truncate">
                  {existingReturn.returnShipmentTrackingId}
                </span>
              </div>

              <div>
                <span className="text-stone-400 block text-[10px] uppercase font-bold">
                  Refund Amount
                </span>
                <span className="font-black text-emerald-700 mt-0.5 block text-sm">
                  ₹{existingReturn.refundAmount.toLocaleString("en-IN")}
                </span>
              </div>

              <div>
                <span className="text-stone-400 block text-[10px] uppercase font-bold">
                  Current Status
                </span>
                <span className="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mt-0.5 inline-block uppercase text-[11px]">
                  {existingReturn.currentStatus.replace(/_/g, " ")}
                </span>
              </div>
            </div>
          </div>

          {/* Return Progress Timeline */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-2xs">
            <h3 className="text-sm font-bold text-stone-900 mb-6 flex items-center gap-2">
              <Truck className="w-4 h-4 text-stone-800" />
              Reverse Logistics & Refund Stage
            </h3>

            <div className="relative">
              {/* Desktop Progress Line */}
              <div className="absolute top-4 left-6 right-6 h-0.5 bg-stone-200 -z-0 hidden md:block">
                <div
                  className="h-full bg-stone-900 transition-all duration-500"
                  style={{
                    width: `${(currentStageIndex / (returnStages.length - 1)) * 100}%`,
                  }}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 relative z-10">
                {returnStages.map((stg, idx) => {
                  const isCompleted = idx <= currentStageIndex;
                  const isCurrent = idx === currentStageIndex;

                  return (
                    <div key={stg.key} className="flex md:flex-col items-center md:text-center gap-3 md:gap-2">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition shrink-0 ${
                          isCompleted
                            ? "bg-stone-900 text-white"
                            : "bg-stone-100 text-stone-400 border border-stone-300"
                        }`}
                      >
                        {isCompleted ? <CheckCircle className="w-4 h-4" /> : idx + 1}
                      </div>
                      <div>
                        <p
                          className={`text-xs font-bold ${
                            isCurrent
                              ? "text-stone-900"
                              : isCompleted
                              ? "text-stone-700"
                              : "text-stone-400"
                          }`}
                        >
                          {stg.label}
                        </p>
                        <p className="text-[10px] text-stone-400 mt-0.5">{stg.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Activity Log Feed */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-2xs">
            <h3 className="text-sm font-bold text-stone-900 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-stone-800" />
              Reverse Courier Activity Feed
            </h3>

            <div className="space-y-4">
              {existingReturn.events && existingReturn.events.length > 0 ? (
                existingReturn.events.map((evt, i) => (
                  <div key={i} className="flex items-start gap-3 text-xs">
                    <div className="w-2 h-2 rounded-full bg-stone-900 mt-1.5 shrink-0" />
                    <div className="flex-1">
                      <p className="font-bold text-stone-900">{evt.activity}</p>
                      <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-0.5">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {evt.location}
                        </span>
                        <span>•</span>
                        <span>
                          {new Date(evt.timestamp).toLocaleString("en-IN", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-stone-500">
                  Return request logged with reverse courier.
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* RETURN REQUEST FORM */
        <form onSubmit={handleCreateReturn} className="space-y-6">
          {errorMsg && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-2xs space-y-6">
            <h2 className="text-base font-bold text-stone-900">
              Select Return Details
            </h2>

            {/* Reason selection */}
            <div>
              <label className="text-xs font-bold text-stone-800 uppercase tracking-wide block mb-2">
                Primary Reason for Return *
              </label>
              <select
                id="return-reason-select"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl text-stone-800 focus:outline-none focus:ring-1 focus:ring-stone-900"
              >
                <option value="Defective or damaged item received">Defective or damaged item received</option>
                <option value="Size does not fit (too small / too large)">Size does not fit (too small / too large)</option>
                <option value="Item does not match website description">Item does not match website description</option>
                <option value="Quality not as expected">Quality not as expected</option>
                <option value="Received wrong product / variant">Received wrong product / variant</option>
                <option value="Changed my mind">Changed my mind</option>
              </select>
            </div>

            {/* Comments */}
            <div>
              <label className="text-xs font-bold text-stone-800 uppercase tracking-wide block mb-2">
                Additional Comments / Defect Details (Optional)
              </label>
              <textarea
                id="return-comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                rows={3}
                placeholder="Please describe the issue or mention required replacement size..."
                className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-xl text-stone-800 focus:outline-none focus:ring-1 focus:ring-stone-900"
              />
            </div>

            {/* Doorstep Pickup Confirmation */}
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 text-xs space-y-2">
              <span className="font-bold text-stone-900 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-stone-700" /> Doorstep Reverse Pickup Address:
              </span>
              <p className="text-stone-600 font-medium">
                {order.customer.name}, {order.customer.address}, {order.customer.city} - {order.customer.pincode}
              </p>
              <p className="text-stone-500 text-[11px]">
                Phone: <span className="font-mono">{order.customer.phone}</span> (Courier agent will call prior to pickup)
              </p>
            </div>

            {/* Refund Info */}
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-950 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold">Full Refund of ₹{order.totalAmount.toLocaleString("en-IN")}</h4>
                <p className="text-[11px] text-emerald-800 mt-0.5">
                  Refund will be initiated to your original Razorpay payment account immediately upon warehouse receipt & quality inspection.
                </p>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              id="return-submit-btn"
              disabled={isSubmitting}
              className="w-full py-4 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition shadow-sm cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Generating Reverse AWB & Scheduling Courier...
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4" /> Confirm Return & Schedule Reverse Pickup
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
