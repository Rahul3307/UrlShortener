import urlData from "../storage/url.storage.js";

export function cleanUpExpiredUrl(){
    const currentTime = Date.now()
    for(let [shortCode, urlRecord] of urlData.entries()){
        if(urlRecord.expiresAt !== null && urlRecord.expiresAt.getTime()<=currentTime ){
            urlData.delete(shortCode)
        }
    }
}