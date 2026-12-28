import urlData from "../storage/url.storage.js";
import * as utilsFunctions from "../utils/url.utils.js";
import usersData from "../storage/users.storage.js";

export function health(req,res,next) {
    res.status(200).json({
        success:true,
        message:"URL shortener is running"
    })
}

export function urlShortener(req,res,next){
    const {originalUrl,expiresIn} = req.body
    const {username} = req.user

    if(!utilsFunctions.validateUrl(originalUrl)){
        return res.status(400).json({
            message:"Please provide a valid URL"
        })
    }

    if(!utilsFunctions.validateExpiration(expiresIn)){
        return res.status(400).json({
            message:"Please provide valid expiration time"
        })
    }
    try{
        const uniqueCode = utilsFunctions.generateShortCode()
        const expiringTimeStamp = Date.now()+ expiresIn*1000
        

    urlData.set(uniqueCode,{
        shortCode:uniqueCode,
        originalUrl:originalUrl,
        createdAt: new Date(),
        clicks:0,
        createdBy:username,
        lastAccessed: null,
        expiresAt: expiresIn === undefined ? null : new Date(expiringTimeStamp)
    })

    res.status(201).json({
        message:"URL added",
        shortCode:uniqueCode,
        shortURL:`${req.protocol}://${req.get("host")}/${uniqueCode}`,
        createdBy:username
    })
    }
    catch(error){
        next(error)
    }
    
}

export function getUrl(req,res,next){
    const {shortCode} = req.params
    try{
        const shortCodeAvailable = urlData.has(shortCode)

        if(!shortCodeAvailable){
            return res.status(404).json({
                message:"ShortCode Not found"
            })
        }
        
        const urlRecord = urlData.get(shortCode)
        if(urlRecord.expiresAt !== null && Date.now()>=urlRecord.expiresAt.getTime()){
                return res.status(410).json({
                    message:"The URL has expired"
                })
        }

        urlRecord.clicks+=1
        urlRecord.lastAccessed = new Date()

        const reDirectUrl = urlData.get(shortCode).originalUrl
        res.redirect(302,reDirectUrl)

    }
    catch(error){
        next(error)
    }
    
}

export function urlStats(req,res,next){
    const {shortCode} = req.params

    try{
        if(!shortCode || !urlData.has(shortCode)){
            return res.status(404).json({
                message:"Please provide a valid short Code"
            })
        }
        if(urlData.get(shortCode).createdBy!== req.user.username){
            return res.status(403).json({
                message:"Unauthorized"
            })
        }
        const data = urlData.get(shortCode)
        res.status(200).json({
            success:true,
            data:data
        })

    }
    catch(error){
        next(error)
    }
}

export function getUrlOfUser(req,res,next){
    try{
    const {username} = req.user

    const urls = [...urlData.values()].filter(url=>url.createdBy===username)

    res.status(200).json({
        message:"Url fetched successfully",
        urls
    })
    }
    catch(error){
        next(error)
    }
}

export function deleteUrlOfUser(req,res,next){
    const {shortCode} = req.params
    const urlRecord = urlData.get(shortCode)
    try{
    if(!urlRecord){
        return res.status(404).json({
            message:"Url not found"
        })
    }

    if(urlRecord.createdBy!==req.user.username){
        return res.status(403).json({
            message:"Cannot delete other's url"
        })
    }

    urlData.delete(shortCode)
    res.status(200).json({
        message:"Url deleted successfully"
    })
    }
    catch(error){
        next(error)
    }

}

export function updateUrl(req,res,next){
    const {originalUrl} = req.body
    const {shortCode} = req.params
    try{
    if(!urlData.has(shortCode)){
        return res.status(404).json({
            message:"UrlData not found"
        })
    }

    const urlRecod = urlData.get(shortCode)
    
    if(urlRecod.createdBy!==req.user.username){
        return res.status(403).json({
            message:"Cannot update other's url"
        })
    }

    if(!utilsFunctions.validateUrl(originalUrl)){
        return res.status(400).json({
            message:"Please provide a valid URL"
        })
    }

    urlRecod.originalUrl = originalUrl
    res.status(200).json({
        message:"Url changed successfully",
        urlRecod
    })
    }
    catch(error){
        next(error)
    }
}