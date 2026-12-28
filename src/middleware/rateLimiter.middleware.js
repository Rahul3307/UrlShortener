import rateLimitData from "../storage/rateLimit.storage.js";

export function rateLimiter(req,res,next){
    const apiKey = req.headers["x-api-key"]
    if(!apiKey){
        return res.status(401).json({
            message:"Unauthorized"
        })
    }

    const isKeyPresent = rateLimitData.has(apiKey)
    if(!isKeyPresent){
        rateLimitData.set(apiKey,{
            count:1,
            expirationTime: Date.now() + 60000
        })
    }

    else{
        const rateLimitRecord = rateLimitData.get(apiKey)
        if(rateLimitRecord.expirationTime<= Date.now()){
            rateLimitRecord.count = 1;
            rateLimitRecord.expirationTime = Date.now() + 60000
        }
        else{
            if(rateLimitRecord.count<100){
                rateLimitRecord.count+=1;
            }
            else{
                return res.status(429).json({
                    message:"To many requests"
                })
            }
        }
    }
    next()
}