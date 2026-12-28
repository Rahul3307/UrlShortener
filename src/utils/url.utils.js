import crypto from "crypto"
import urlData from "../storage/url.storage.js"


export function validateUrl(url){
    if(typeof url !== "string" || !url.trim()){
        return false
    }

    try{
        const checkURL = new URL(url)
        if(checkURL.protocol === 'http:' || checkURL.protocol ==='https:'){
            return true;
        }
    }
    catch(error){
        return false
    }
}

export function generateShortCode(){

    let retryLimit = 10
    while(retryLimit>0){
       retryLimit= retryLimit-1;
       const bytes = crypto.randomBytes(4)
       const shortCode = bytes.toString('hex')

       if(!urlData.has(shortCode)) return shortCode
    }
    
    throw new Error("Unable to Generate Unique ShortCode")
}

export function validateExpiration(time){
    if(time === undefined) return true;
    if(!Number.isFinite(time)||time<=0){
        return false;
    }
    return true;
}