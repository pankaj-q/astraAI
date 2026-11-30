import { PLANS } from "../config/plan"
import razorpay from "../config/razorpay"

export const createOrder = async((req,res) => {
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

         payment.create({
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
})

