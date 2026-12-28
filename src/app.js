import express from "express"
import path from "path"
import { fileURLToPath } from "url"
import urlRouter from "./router/url.router.js"
import * as urlController from "./controller/url.controller.js"
import userRouter from "./router/users.router.js"
import { errorHandler } from "./middleware/error.middleware.js"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()

app.use(express.json({limit:'10kb'}))

app.get('/favicon.ico', (req, res) => res.status(204).end())
app.use(express.static(path.join(__dirname, "../public")))

app.use('/api/users',userRouter)
app.use('/api',urlRouter)
app.get('/:shortCode',urlController.getUrl)

app.use(errorHandler)



export default app