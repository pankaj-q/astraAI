import express from 'express'
import dotenv from 'dotenv'
dotenv.config()
import connectDB from './config/db.js'

const app = express()
const PORT = process.env.PORT 

app.use(express.json())

app.get('/billing', (req, res) => {
    res.send("Billing service is live")
})

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Billing Service running on Port ${PORT}`);
    });
  })
  .catch((error) => {
    console.log(`error connecting in MongoDB ${error}`);
  });