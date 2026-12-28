import app from "./src/app.js"
import {cleanUpExpiredUrl } from "./src/jobs/url.cleanup.js"

try{cleanUpExpiredUrl()}
catch(error){
    console.log("An error occured")
    console.log(error)
}

app.listen(3000,()=>{
    console.log("Server running ")
})

setInterval(()=>{
    try{cleanUpExpiredUrl()}
    catch(error){
        console.log(error)
    }
},60000)