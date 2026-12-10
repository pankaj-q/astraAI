import dotenv from "dotenv";
dotenv.config();
import express from "express";
import connectDB from './config/db.js';
import router from './routes/agent.route.js'


const PORT = process.env.PORT
const app = express()

app.use(express.json())
app.use('/',router)

app.use((err, req, res, next) => {
   console.log(err)
   const status = err.status || err.statusCode || 500;
   const data = err.data || {};
   return res.status(status).json({
      success: data.success ?? false,
      message: data.message || err.message || "Internal server error",
      ...data,
   });
})

app.get('/', (req,res) => {
    return res.status(200).json({
        message: "Agent service is running fine now"
    })
})


connectDB()
.then(() => {
    app.listen(PORT, () => {
      console.log(`Agent Service running on Port ${PORT}`);
    })
})
.catch((error) => {
    console.log(`error connecting in MongoDB ${error}`)
})