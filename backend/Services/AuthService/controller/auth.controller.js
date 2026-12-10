import {getAuth} from 'firebase-admin/auth'
import {app} from '../config/firebase.js'
import User from '../model/user.model.js'
import crypto from 'crypto'
import redis from '../../../Shared/redis/redis.js'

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
            credits: user.credits ?? 1600,
            totalCredits: user.totalCredits ?? user.credits ?? 1600,
            planExpiresAt: user.planExpiresAt,
          }),
          "EX",
          6 * 24 * 60 * 60,
        );



        res.cookie("session", sessionId,{
            httpOnly: true,
            secure: true,
            sameSite: "none",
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
        const cookieHeader = req.headers.cookie || "";
        const sessionMatch = cookieHeader.match(/(?:^|;\s*)session=([^;]+)/);
        const sessionId = sessionMatch ? sessionMatch[1] : null;
        if (sessionId) {
            await redis.del(`session-${sessionId}`);
        }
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

export const deductCredit = async (req, res) => {
  try {
    const { userId, agent } = req.body;

    const COST = {
      chat: 1,
      coding: 5,
      search: 2,
      pdf: 3,
      ppt: 3,
      image: 2,
    };

    const requiredCredits = COST[agent] ?? 1;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if ((user.credits || 0) < requiredCredits) {
      return res.status(402).json({
        success: false,
        message: "Credits are low. Please upgrade or wait for renewal.",
        credits: user.credits,
        totalCredits: user.totalCredits,
      });
    }

    user.credits -= requiredCredits;
    await user.save();

    // Update the redis session if we can identify it from the cookie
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
      credits: user.credits,
      totalCredits: user.totalCredits,
    });
  } catch (error) {
    console.error("deductCredit error:", error);
    return res.status(500).json({
      success: false,
      message: "Credit deduction failed, please try again later",
    });
  }
};
