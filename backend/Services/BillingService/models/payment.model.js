import mongoose from 'mongoose'
const paymentSchema = new mongoose.Schema({
    orderId: {
        type: String,
        required: true,
    },
    userId: {
        type: String,
        required: true,
    },
    paymentId: {
        type: String,
    },
    amount: {
        type: Number,
    },
    currency: {
        type: String,
        default: "INR",
    },
    status: {
        type: String,
        enum: ["failed", "created", "pending", "paid"],
        default: "created",
    },
    plan: {
        type: String,
        enum: ["free", "starter", "pro"],
    },
}, { timestamps: true });

const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;
