import { Router } from "express";
import * as urlController from "../controller/url.controller.js"
import { authUser } from "../middleware/auth.middleware.js";
import { rateLimiter } from "../middleware/rateLimiter.middleware.js";


const urlRouter = Router();

urlRouter.get('/health',urlController.health)

urlRouter.use(authUser,rateLimiter)

urlRouter.post('/shorten',urlController.urlShortener)
urlRouter.get('/stats/:shortCode',urlController.urlStats)
urlRouter.delete('/urls/:shortCode',urlController.deleteUrlOfUser)



export default urlRouter