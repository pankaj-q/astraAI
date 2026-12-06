import express from 'express'
import getAgent from '../controllers/agent.controller.js'
import transcribeAudio from '../controllers/transcribe.controller.js'
import multer from '../config/multer.js';
import audioMulter from '../config/audioMulter.js';


const router = express.Router();
router.post('/chat',multer.single("file"), getAgent)
router.post('/transcribe', audioMulter.single("audio"), transcribeAudio)
export default router;