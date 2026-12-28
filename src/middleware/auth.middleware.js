import usersData from "../storage/users.storage.js";

export function authUser(req,res,next){
    const apiKey = req.headers["x-api-key"]

    if(!apiKey || !usersData.has(apiKey)){
        return res.status(401).json({
            message:"Unauthorized"
        })
    }

    req.user = usersData.get(apiKey)
    next()
}