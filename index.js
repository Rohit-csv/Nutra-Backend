const app = require('./src/app')
const connectDB = require('./src/db/db')
connectDB();


const PORT = process.env.PORT || 3001

app.listen(PORT, () => {
    console.log(`server is now running on ${PORT}`)
})