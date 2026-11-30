import express from 'express'
import { login, userLogout, updateUserPayment } from '../controller/auth.controller.js';

const router = express.Router();


router.post('/login', login)
router.get('/logout', userLogout)
router.post('/update-plan', updateUserPayment)


export default router