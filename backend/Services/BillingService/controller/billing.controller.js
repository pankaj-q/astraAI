import crypto from "crypto";
import axios from "axios";
import { PLANS } from "../config/plan.js";
import razorpay from "../config/razorpay.js";
import Payment from "../models/payment.model.js";

const AUTH_SERVICE = process.env.AUTH_SERVICE;

export const createOrder = async (req, res) => {
  try {
    const { plan } = req.body;
    const userId = req.headers["x-user-id"];

    const selectedPlan = PLANS[plan];
    if (!selectedPlan) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid plan to continue",
      });
    }

    // Free plan requires no payment
    if (selectedPlan.amount === 0) {
      return res.status(200).json({
        success: true,
        free: true,
        plan: selectedPlan,
        message: "Free plan is already active",
      });
    }

    const order = await razorpay.orders.create({
      amount: selectedPlan.amount * 100,
      currency: "INR",
      receipt: `receipt-${Date.now()}`,
    });

    await Payment.create({
      userId,
      orderId: order.id,
      amount: selectedPlan.amount,
      plan: selectedPlan.id,
      currency: order.currency,
      status: "created",
    });

    return res.status(200).json({ success: true, order, plan: selectedPlan });
  } catch (error) {
    console.error("createOrder error:", error);
    return res.status(500).json({
      success: false,
      message: "Order not created, please try again later",
    });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Missing payment details",
      });
    }

    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (generatedSignature !== razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Payment verification failed",
      });
    }

    const payment = await Payment.findOne({ orderId: razorpay_order_id });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    payment.status = "paid";
    payment.paymentId = razorpay_payment_id;
    await payment.save();

    const selectedPlan = PLANS[payment.plan];
    const credits = selectedPlan?.credit || 0;

    const cookieHeader = req.headers.cookie || "";
    const sessionMatch = cookieHeader.match(/(?:^|;\s*)session=([^;]+)/);
    const sessionId = sessionMatch ? sessionMatch[1] : null;

    try {
      await axios.post(
        `${AUTH_SERVICE}/update-plan`,
        {
          userId: payment.userId,
          plan: payment.plan,
          credits,
        },
        sessionId
          ? { headers: { Cookie: `session=${sessionId}` } }
          : undefined,
      );
    } catch (err) {
      console.error("Failed to update user plan:", err?.response?.data || err.message);
    }

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully",
    });
  } catch (error) {
    console.error("verifyPayment error:", error);
    return res.status(500).json({
      success: false,
      message: "Payment verification failed, please try again later",
    });
  }
};
