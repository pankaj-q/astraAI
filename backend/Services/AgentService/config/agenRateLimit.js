import redis from "../../../Shared/redis/redis.js";

const Limit = {
    chat: 30,
    coding: 30,
    pdf: 5,
    ppt: 5,
    image: 5,
    search: 25,
};

export const checkAgentLimit = async (userId, agent) => {
    const maxLimit = Limit[agent] || Limit["chat"];
    const key = `rate:${userId}:${agent}`;
    const count = await redis.incr(key);

    if (count === 1) {
        await redis.expire(key, 60);
    }

    if (count > maxLimit) {
        const ttl = await redis.ttl(key);
        const minutes = Math.floor(ttl / 60);
        const seconds = ttl % 60;
        const time = minutes > 0 ? `${minutes}m : ${seconds}s` : `${seconds}s`;

        const err = new Error(`Rate limit exceeded for ${agent}`);
        err.status = 429;
        err.data = {
            success: false,
            agent,
            limit: maxLimit,
            remainingTime: ttl,
            retryAfter: time,
            message: `You reached the ${agent} limit (${maxLimit} request/min). Try again in ${time}`,
        };
        throw err;
    }

    return {
        remaining: maxLimit - count,
        limit: maxLimit,
    };
}
