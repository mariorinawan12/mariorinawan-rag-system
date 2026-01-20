const dotenv = require('dotenv');
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./app/routes/auth.routes');
const chatRoute = require('./app/routes/chat.routes');
const ragRoutes = require('./app/routes/rag.routes');
const explorerRoutes = require('./app/routes/explorer.routes');


dotenv.config();

const app = express();
const port = process.env.PORT || 3001;


app.set('trust proxy', 1);

app.use(cors({
    origin: process.env.CORS_ORIGINS?.split(','),
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
}));

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api', chatRoute); 
app.use('/api', ragRoutes);
app.use('/api/explorer', explorerRoutes);

app.listen(port, () => {
    console.log(`✅ Server berjalan di http://localhost:${port}`);
});