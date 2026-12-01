const Limit = {
    chat: 30,
    coding: 30,
    pdf: 5,
    ppt:5,
    image:5,
    search:25,
}
export const checkAgentLimit = async(userId, agent) => {
    const maxLimit = agent[Limit] || Limit["chat"]
    const key = `rate:${userId}:${agent}`
    const count = await redis.incr(key)

    if(count == 1){
       await redis.expire(key,60)
       const ttl = await redis.ttl(key)
       if(count > maxLimit){
        const minutes = Math.floor(ttl/60)
        const seconds = (ttl/60)

        const time = minutes>0? `${minutes}m : ${seconds}s`:`${seconds}s`
        const error = new error(`Rate limit exceeded for ${agent}`)
        error.status = 429
        error.data = {
            success: false,
            agent,
            limit: max,
            remainingTime: ttl,
            retryAfter: time,
            message: `you reached the ${agent} limit (${maxLimit} request/min).Try again in ${time}`
         }
         throw error
       }
       return {
          remaining: maxLimit - count,
          limit: maxLimit
       }
    }
}