import usersData from "../storage/users.storage.js";
import crypto from "crypto"
import revokedKeys from "../storage/revokedKeys.storage.js";
import rateLimitData from "../storage/rateLimit.storage.js"

export function registerUser(req,res,next){
    let {username} = req.body
    if(typeof username !== "string"){
        return res.status(400).json({
            message:"Please provide a vlaid username"
        })
    }
    username = username.trim()
    if(!username){
        return res.status(400).json({
            message:"Provide a username"
        })
    }
    try{

    const doExists = [...usersData.values()].some(
    user => user.username === username
        )

    if(doExists){
        return res.status(409).json({
            message:"User already exists"
        })
    }
    let apiKey;
    do {
        apiKey = crypto.randomBytes(32).toString('hex')
    } while (usersData.has(apiKey)|| revokedKeys.has(apiKey));

    usersData.set(apiKey,{
        username
    })

    res.status(201).json({
        message:"User registered successfully",
        apiKey:apiKey
    })
    }
    catch(error){
        next(error)
    }
}

export function getCurrentUser(req,res,next){
    res.status(200).json({
        username: req.user.username
    })
}

export function revokeAPI(req,res,next){
    const apiKey = req.headers["x-api-key"]
    try{
    if(!apiKey){
        return res.status(400).json({
            message:"Api key required"
        })
    }

    rateLimitData.delete(apiKey)
    usersData.delete(apiKey)
    revokedKeys.add(apiKey)
    res.status(200).json({
        message:"ApiKey revoked successfully",
        success:true
    })
    }
    catch(error){
        next(error)
    }
}