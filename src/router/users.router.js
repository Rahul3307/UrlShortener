import { Router } from "express";
import * as userController from "../controller/users.controller.js"
import * as urlController from "../controller/url.controller.js"
import { authUser } from "../middleware/auth.middleware.js";
import { rateLimiter } from "../middleware/rateLimiter.middleware.js";

const userRouter = Router()

userRouter.post('/register',userController.registerUser)

userRouter.use(authUser,rateLimiter)

userRouter.get('/me',userController.getCurrentUser)
userRouter.get('/urls',urlController.getUrlOfUser)
userRouter.delete('/api-key',userController.revokeAPI)
userRouter.patch('/urls/:shortCode',urlController.updateUrl)


export default userRouter