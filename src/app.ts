import express from 'express'; 
import cors from 'cors';

//express application 
const app = express()

//middleware (frontend to backend request controller)
app.use(cors({
    origin: ['http://localhost:3000'],
    credentials: true
}))

//JSON request body read
app.use(express.json());

//get api endpoint create for just checking
app.get('/api/health', (_req, res) => {
    res.status(200).json({
        success: true,
        message: 'PixelMart API is running'
    })
})

export default app;