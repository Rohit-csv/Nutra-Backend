const express = require('express')
const app = express()

const varientRoutes = require('./routes/varient.routes')
const categoryRoutes = require('./routes/category.routes')
const productRoutes = require('./routes/product.route')
const salesRoutes = require("./routes/sales.routes")
const dashRoutes = require('./routes/dashboard.routes')
const stockRoutes = require('./routes/stock.routes')

const cors = require("cors")


const allowedOrigins = [
    "http://localhost:3000",
    "https://nutra-front-ochre.vercel.app",
    "https://nutra-front-6tdfgkgn8-rohit-csvs-projects.vercel.app",
];


app.use(
    cors({
        origin: function (origin, callback) {

            if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true)
            } else {
                callback(new Error("Not allowed by CORS"))
            }

        },
        credentials: true,
    })
)


app.use(express.json())


app.use('/varient', varientRoutes)
app.use('/category', categoryRoutes)
app.use('/product', productRoutes)
app.use('/sales', salesRoutes)
app.use('/dash', dashRoutes)
app.use('/stock', stockRoutes)


module.exports = app