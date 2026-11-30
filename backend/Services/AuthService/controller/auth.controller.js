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
        if (!user) {
          user = await User.create({
            firebaseUid: decoded.uid,
            email: decoded.email,
            name: decoded.name,
            avatar: decoded.picture,
          });
        }
        const sessionId = crypto.randomUUID();
        await redis.set(
          `session-${sessionId}`,
          JSON.stringify({
            userId: user._id,
            name: user.name,
            email: user.email,
            avatar: user.avatar,
            plan: user.plan || "free",
            credits: user.credits ?? 100,
            totalCredits: user.totalCredits ?? user.credits ?? 100,
            planExpiresAt: user.planExpiresAt,
          }),
          "EX",
          6 * 24 * 60 * 60,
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
        await redis.del(`session-${sessionId}`);
        res.clearCookie("session");
        res.status(200).json({
            message: "User logout succefully"
        })
    } catch (error) {
        console.log("Logout error", error);
    }
}

export const updateUserPayment = async (req, res) => {
  try {
    const { plan, credits, userId } = req.body;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.plan = plan;
    user.credits = (user.credits || 0) + (credits || 0);
    user.totalCredits = (user.totalCredits || 0) + (credits || 0);
    user.planExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await user.save();

    const cookieHeader = req.headers.cookie || "";
    const sessionMatch = cookieHeader.match(/(?:^|;\s*)session=([^;]+)/);
    const sessionId = sessionMatch ? sessionMatch[1] : null;

    if (sessionId) {
      await redis.set(
        `session-${sessionId}`,
        JSON.stringify({
          userId: user._id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          plan: user.plan,
          credits: user.credits,
          totalCredits: user.totalCredits,
          planExpiresAt: user.planExpiresAt,
        }),
        "EX",
        7 * 24 * 60 * 60,
      );
    }

    return res.status(200).json({
      success: true,
      message: "User plan updated",
    });
  } catch (error) {
    console.error("updateUserPayment error:", error);
    return res.status(500).json({
      success: false,
      message: "Error updating user payment",
    });
  }
};

export const deductCredit = async(req, res) => {
  try {
     const {userId, agent} = req.body
     const COST = {
        chat: 1,
        coding: 5,
        search: 2,
        pdf: 3,
        ppt: 3,
        image:2,
     };
     const user = await User.findById(userId)
     if(!user){
        return res.status(400).json({message: "user not foumd"})
     }
     const requiredCredits = agent[COST]
     if(user.credits < requiredCredits){
        return res.status(404).json({
            message: `credits are low please upgrade or wait until`
        })
     }
     user.credits -= requiredCredits
     await user.save()

     const sessionId = redis.get(`user-session-${user?._id}`)
     await redis.set(`session-${sessionId}`, JSON.stringify({
         userId : user._id,
         orderId: user.order,
         name: user.name,
         email: user.email,
         avatar: user.avatar,
         plan: user.plan,
         credits: user.credits,
         totalCredits: user.totalCredits,
         planExpiresAt: user.planExpiresAt
     }), "EX", 7*24*60*60)
     return res.status(200).json({success: true})
  } catch (error) {
    return res.status(500).json({
        message: `credits deduction is not wroking loading after some time`
    })
  }
}
