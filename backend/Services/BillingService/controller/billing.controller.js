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

        const Order = razorpay.orders.create({
              amount:selectedPlan.amount * 100,
              currency: "INR",
              reciept: `reciept-${date.now()}`
         })

     } catch (error) {
        
     }
})