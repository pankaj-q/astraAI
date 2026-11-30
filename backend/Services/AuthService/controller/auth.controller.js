import {getAuth} from 'firebase-admin/auth'
import {app} from '../config/firebase.js'
import User from '../model/user.model.js'
import crypto from 'crypto'
import redis from '../../../Shared/Redis/redis.js'

export const login = (async(req, res) => {
    try {
        const {token} = req.body;
        const decoded = await getAuth(app).verifyIdToken(token);
        let user = await User.findOne({
          firebaseUid: decoded.uid,
        });
        if(!user){
           const user = await User.create({
              firebaseUid: decoded.uid,
              email: decoded.email,
              name: decoded.name,
              avatar: decoded.picture,
            });
        }
        const sessionId = crypto.randomUUID()
        await redis.set(
          `session-${sessionId}`,
          JSON.stringify({
            userId: user._id,
            name: user.name,
            email: user.email,
            avatar: user.avatar,
          }),
          "EX", 6*24*60*60
        );



        res.cookie("session", sessionId,{
            httpOnly: true,
            secure: false,
            sameSite: "strict",
            maxAge: 7*24*60*60*1000
        })
        return res.status(200).json(user);
    } catch (error) {
        res.status(500).json({
            message: `Error in login ${error}`
        })
    }
})

export const userLogout = async(req, res) => {
    try {
        const sessionId = req.cookies?.session;
        await redis.del(`sessin-${sessionId}`);
        res.clearCookie("session");
        res.status(200).json({
            message: "User logout succefully"
        })
    } catch (error) {
        console.log("Logout error", error);
    }
}

export const updateUserPayment = async(req,res) => {
    try {
        const {plan,credits,userId} = req.body
        const user = await user.findOne(userId)
        if(!user){
            return res.status(400).json({
                message: `user does not exist with any plan ${error}`
            })
        }
        user.plan = plan
        user.credits += credits
        user.totalCredits += credits
        user.planExpiresAt = new Date(Date.now()+ 30*24*60*60*1000)
        await user.save()

        const sessionId = req.cookies?.session
        await redis.set(`session-${sessionId}`,JSON.stringify({
            userId: user._id,
            name: user.name,
            email: user.email,
            avatar: user.avatar,
            plan:user.plan,
            credits: user.credits,
            totalCredits: user.credits,
            planExpiresAt: user.planExpiresAt

        }), "EX", 7*24*60*60)

        return res.status(201).json({
            success: true,
            message:"user plan updated"
        })
    } catch (error) {
        return res.status(500).json({
            message: `error update the user payment ${error}`
        })
    }
}
