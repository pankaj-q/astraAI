import { PLANS } from "../config/plan.js"
import razorpay from "../config/razorpay.js"

export const createOrder = async(req,res) => {
     try {
        const {plan} = req.body
        const userId = req.headers("x-user-id")
        const selectedPlan = PLANS[plan]
        if(!selectedPlan){
            return res.status(400).json({
                success: false,
                message:"Please select any plan to continue"
            })
        }

        const order = razorpay.orders.create({
              amount:selectedPlan.amount * 100,
              currency: "INR",
              reciept: `reciept-${date.now()}`
         })

         await payment.create({
            userId,
            orderId:order.id,
            amount:selectedPlan.amount,
            credits:selectedPlan.id,
            currency:order.currency,
            status:"created"
        })

        return res.status(200).json({order, plan:selectedPlan})

     } catch (error) {
        return res.status(500).json({
            success: false,
            message:`order not created please try again later ${error}`
        })
     }
}

export const verifyPayment = async(req,res) => {
    const {razorpay_order_id, razorpay_payment_id, razorpay_signature} = req.body
    const generatedSignature =crypto
                      .createHmac("sha256, process.env.RAZORPAY_KEY_SECRET")
                      .update(`${razorpay_order_id} | ${razorpay_payment_id}`)
                      .digest("hex")

    if (generatedSignature !== razorpay_signature) {
      return res.status(400).json({
        message: "payment verification failed",
      })
    }
    const payment = await payment.findOne({orderId: razorpay_order_id})
    if(!payment){
        return res.status(404).json({
            message: "payment not found"
        })
    }
    payment.status = "paid"
    payment.paymentId = razorpay_payment_id
    await payment.save()

    await axios.post(`${process.env.AUTH_SERVICE}/upadate-plan`,{userId:payment.userId})
}

