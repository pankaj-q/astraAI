import mongoose from 'mongoose'
const paymentSchema = new mongoose.Schema({
    orderID:{
        type:String,
        required:true
    },
    userId:{
        type: String,
        required:true
    },
    paymentId:{
        type:String,
        required:true
    },
    amount:{
        type:Number
    },
    currency:{
        type:String,
        default:"INR"
    },
    status:{
        type:String,
        enum:["failed","created","pending"],
        defualt:"created"
    },
    plan:{
        type:String,
        enum:["Free","PRO","PREMIUM"]
    }
},{timestamps:true})

const Payment = mongoose.model("Payment", paymentSchema)
export default Payment