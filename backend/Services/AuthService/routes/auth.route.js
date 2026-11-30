import express from 'express'
import { login, userLogout, updateUserPayment, deductCredit } from '../controller/auth.controller.js';

const router = express.Router();


router.post('/login', login)
router.get('/logout', userLogout)
router.post('/update-plan', updateUserPayment)
router.post('/deduct-credit', deductCredit)


export default router