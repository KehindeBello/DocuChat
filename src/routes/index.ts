import { Router } from 'express'

import authRouter from './auth.routes'
import userRouter from './user.routes'
import documentRouter from './document.routes'
import adminRouter from './admin.routes'
import conversationRouter from './conversation.routes'

const router = Router()

router.use('/api/v1/auth', authRouter)
router.use('/api/v1/user', userRouter)
router.use('/api/v1/document', documentRouter)
router.use('/api/v1/admin', adminRouter)
router.use('/api/v1/conversation', conversationRouter)

export default router