import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Coins,
  Check,
  Sparkles,
  Zap,
  Crown,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useSelector, useDispatch } from "react-redux";
import { createOrder } from "../features/createOrder.js";
import { verifyPayment } from "../features/verifyPayment.js";
import { setUserData } from "../pages/redux/userSlice.js";
import getCurrentUser from "../features/getCurrentUser.js";

const RAZORPAY_KEY = import.meta.env.VITE_RAZORPAY_KEY_ID;

const PLAN_ORDER = ["free", "starter", "pro"];

const PLANS = [
  {
    id: "free",
    name: "Free",
    price: 0,
    credits: 1600,
    icon: Sparkles,
    tagline: "Get started",
    features: [
      "1600 tokens every 30 days",
      "Access to chat & search agents",
      "Standard response speed",
      "Community support",
    ],
  },
  {
    id: "starter",
    name: "Starter",
    price: 199,
    credits: 5000,
    icon: Zap,
    tagline: "For everyday use",
    features: [
      "5000 tokens every 30 days",
      "All agents including coding & PDF",
      "Faster response speed",
      "Priority email support",
    ],
    highlight: true,
  },
  {
    id: "pro",
    name: "Pro",
    price: 499,
    credits: 10000,
    icon: Crown,
    tagline: "For power users",
    features: [
      "10000 tokens every 30 days",
      "Highest rate limits",
      "Image generation included",
      "Priority support",
    ],
  },
];

const normalizePlan = (plan) => String(plan || "free").toLowerCase();

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

function BillingDrawer({ open, onClose }) {
  const dispatch = useDispatch();
  const { userData } = useSelector((state) => state.user);

  const [processingPlan, setProcessingPlan] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" && window.innerWidth < 768,
  );

  useEffect(() => {
    if (!open) return;
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [open]);

  const currentPlan = normalizePlan(userData?.plan);
  const currentIndex = Math.max(0, PLAN_ORDER.indexOf(currentPlan));

  const totalCredits = Number(userData?.totalCredits ?? userData?.credits ?? 1600);
  const credits = Number(userData?.credits ?? totalCredits);
  const used = Math.max(0, totalCredits - credits);
  const percent = totalCredits > 0 ? Math.min(100, (used / totalCredits) * 100) : 0;

  // Lock body scroll while open
  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [open]);

  const refreshUser = async () => {
    try {
      const data = await getCurrentUser();
      if (data) dispatch(setUserData(data.user ?? data));
    } catch (err) {
      console.error("Failed to refresh user:", err);
    }
  };

  const handleUpgrade = async (plan) => {
    if (processingPlan) return;
    if (plan.id === "free") return;
    if (PLAN_ORDER.indexOf(plan.id) <= currentIndex) return;

    setError("");
    setSuccess("");
    setProcessingPlan(plan.id);

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) throw new Error("Failed to load Razorpay checkout");

      const orderData = await createOrder({ plan: plan.id });
      const order = orderData?.order ?? orderData;

      if (!order?.id) throw new Error("Order creation failed");

      const options = {
        key: RAZORPAY_KEY,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "AstraAI",
        description: `${plan.name} plan — ${plan.credits} tokens`,
        order_id: order.id,
        prefill: {
          name: userData?.name || "",
          email: userData?.email || "",
        },
        theme: { color: "#2563EB" },
        handler: async (response) => {
          try {
            await verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            await refreshUser();
            setSuccess(`You're now on the ${plan.name} plan!`);
          } catch (err) {
            setError(
              err?.response?.data?.message ||
                "Payment verification failed. Please contact support.",
            );
          } finally {
            setProcessingPlan(null);
          }
        },
        modal: {
          ondismiss: () => setProcessingPlan(null),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        setError(resp?.error?.description || "Payment failed. Please try again.");
        setProcessingPlan(null);
      });
      rzp.open();
    } catch (err) {
      setError(
        err?.response?.data?.message || err?.message || "Something went wrong.",
      );
      setProcessingPlan(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="billing-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />

          {/* Panel */}
          <motion.aside
            key="billing-panel"
            initial={isMobile ? { x: "100%" } : { opacity: 0, scale: 0.96, y: 8 }}
            animate={isMobile ? { x: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isMobile ? { x: "100%" } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed right-0 top-0 z-50 flex h-screen w-[420px] max-w-[90vw] flex-col border-l border-gray-200 dark:border-[#25282D] bg-white dark:bg-[#0A0B0E] text-gray-900 dark:text-[#F5F5F5] shadow-2xl md:left-1/2 md:top-1/2 md:h-auto md:max-h-[90vh] md:w-[760px] md:max-w-[92vw] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl md:border"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-gray-200 dark:border-[#22252A] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-300 dark:border-[#30343A] bg-white dark:bg-[#111316]">
                  <Coins size={17} className="text-gray-800 dark:text-[#D7D9DC]" />
                </div>
                <div>
                  <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
                    Plans &amp; Billing
                  </h2>
                  <p className="text-[11px] text-gray-400 dark:text-[#686D75]">
                    Manage your subscription and tokens
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Close billing"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 dark:border-[#25282D] bg-white dark:bg-[#111316] text-gray-500 dark:text-[#8B8F96] transition-colors hover:border-gray-300 dark:border-[#3A3D42] hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
              {/* User + token usage */}
              <div className="rounded-2xl border border-gray-200 dark:border-[#25282D] bg-white dark:bg-[#111316] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-300 dark:border-[#34383E] bg-gray-200 dark:bg-[#202329] text-[13px] font-medium text-white">
                    {userData?.avatar ? (
                      <img
                        src={userData.avatar}
                        alt={userData?.name || "User"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>
                        {(userData?.name || userData?.username || "User")
                          .charAt(0)
                          .toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-gray-900 dark:text-[#E8E9EB]">
                      {userData?.name || userData?.username || "User"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-gray-400 dark:text-[#686D75]">
                      Current plan:{" "}
                      <span className="font-medium capitalize text-gray-600 dark:text-[#A7ABB1]">
                        {currentPlan}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-[#8B8F96]">
                    <span>Token usage</span>
                    <span className="font-medium text-gray-600 dark:text-[#A7ABB1]">
                      {used.toLocaleString()} / {totalCredits.toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#1E2228]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percent}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#3B82F6]"
                    />
                  </div>
                  <p className="mt-2 text-[10px] text-gray-400 dark:text-[#686D75]">
                    {credits.toLocaleString()} tokens remaining
                    {userData?.planExpiresAt
                      ? ` · renews ${new Date(
                          userData.planExpiresAt,
                        ).toLocaleDateString()}`
                      : ""}
                  </p>
                </div>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
                  {error}
                </div>
              )}
              {success && (
                <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[12px] text-emerald-300">
                  {success}
                </div>
              )}

              {/* Plans */}
              <div className="mt-5 flex flex-col gap-3 md:flex-row">
                {PLANS.map((plan, index) => {
                  const Icon = plan.icon;
                  const isCurrent = plan.id === currentPlan;
                  const isUpgrade = index > currentIndex;
                  const isDowngrade = index < currentIndex;

                  return (
                    <motion.div
                      key={plan.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 * index, duration: 0.25 }}
                       className={`relative rounded-2xl border p-4 transition-colors md:flex-1 min-w-0 cursor-pointer hover:border-[#2563EB]/50 dark:hover:border-[#3B82F6]/50 hover:bg-gray-100 dark:bg-[#13161A] hover:shadow-lg hover:shadow-[#2563EB]/10 dark:hover:shadow-[#3B82F6]/10 flex flex-col ${
                        isCurrent
                          ? "border-[#2563EB]/60 dark:border-[#3B82F6]/60 bg-[#2563EB]/5 dark:bg-[#3B82F6]/5"
                          : plan.highlight
                            ? "border-gray-300 dark:border-[#3A3D42] bg-white dark:bg-[#111316]"
                            : "border-gray-200 dark:border-[#25282D] bg-gray-50 dark:bg-[#0E1013]"
                      }`}
                    >
                      {plan.highlight && !isCurrent && (
                        <span className="absolute -top-2.5 left-4 rounded-full bg-[#2563EB] dark:bg-[#3B82F6] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          Popular
                        </span>
                      )}
                      {isCurrent && (
                        <span className="absolute -top-2.5 left-4 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          Current
                        </span>
                      )}

                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                              isCurrent
                                ? "border-[#2563EB]/40 dark:border-[#3B82F6]/40 bg-[#2563EB]/15 dark:bg-[#3B82F6]/15 text-[#2563EB] dark:text-[#3B82F6]"
                                : "border-gray-300 dark:border-[#30343A] bg-gray-100 dark:bg-[#181A1D] text-gray-800 dark:text-[#D7D9DC]"
                            }`}
                          >
                            <Icon size={17} strokeWidth={1.7} />
                          </div>
                          <div>
                            <p className="text-[14px] font-semibold text-gray-900 dark:text-[#F3F4F6]">
                              {plan.name}
                            </p>
                            <p className="text-[11px] text-gray-400 dark:text-[#686D75]">
                              {plan.tagline}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[18px] font-semibold text-gray-900 dark:text-[#F3F4F6]">
                            {plan.price === 0 ? "Free" : `₹${plan.price}`}
                          </p>
                          <p className="text-[10px] text-gray-400 dark:text-[#686D75]">
                            {plan.price === 0 ? "forever" : "per 30 days"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center gap-1.5 text-[12px] text-gray-600 dark:text-[#A7ABB1]">
                        <Coins size={13} className="text-[#2563EB] dark:text-[#3B82F6]" />
                        <span className="font-medium text-gray-800 dark:text-[#D7D9DC]">
                          {plan.credits.toLocaleString()}
                        </span>{" "}
                        tokens / 30 days
                      </div>

                      <ul className="mt-3 space-y-1.5">
                        {plan.features.map((feature) => (
                          <li
                            key={feature}
                            className="flex items-start gap-2 text-[12px] text-gray-500 dark:text-[#8B8F96]"
                          >
                            <Check
                              size={13}
                              className="mt-0.5 shrink-0 text-[#2563EB] dark:text-[#3B82F6]"
                            />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>

                      <button
                        onClick={() => handleUpgrade(plan)}
                        disabled={
                          isCurrent ||
                          isDowngrade ||
                          processingPlan === plan.id ||
                          plan.price === 0
                        }
                        className={`mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-[13px] font-semibold transition-all duration-200 text-center ${
                          isCurrent
                            ? "cursor-default border border-gray-200 dark:border-[#2A2D32] bg-gray-100 dark:bg-[#15171A] text-gray-400 dark:text-[#686D75]"
                            : isUpgrade
                              ? "bg-[#2563EB] text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                              : "cursor-default border border-gray-200 dark:border-[#2A2D32] bg-gray-100 dark:bg-[#15171A] text-gray-400 dark:text-[#686D75]"
                        }`}
                      >
                        {processingPlan === plan.id ? (
                          <>
                            <Loader2 size={15} className="animate-spin" />
                            Processing…
                          </>
                        ) : isCurrent ? (
                          "Current plan"
                        ) : isUpgrade ? (
                          `Upgrade to ${plan.name}`
                        ) : (
                          "Included"
                        )}
                      </button>
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center gap-2 rounded-xl border border-gray-200 dark:border-[#22252A] bg-gray-50 dark:bg-[#0E1013] px-3 py-2.5 text-[10px] text-gray-400 dark:text-[#686D75]">
                <ShieldCheck size={13} className="shrink-0 text-[#5B8CFF]" />
                <span>
                  Payments are securely processed by Razorpay. Plans renew every
                  30 days and tokens reset on renewal.
                </span>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export default BillingDrawer;
