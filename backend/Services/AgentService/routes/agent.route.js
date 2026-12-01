import express from 'express'
import getAgent from '../controllers/agent.controller.js'
import multer from '../config/multer.js';


const router = express.Router();
router.post('/chat',multer.single("file"), getAgent)
export default router;