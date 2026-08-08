const express = require('express')
const app = express()
const varientRoutes = require('./routes/varient.routes')
const categoryRoutes = require('./routes/category.routes')
const productRoutes = require('./routes/product.route')
const salesRoutes = require("./routes/sales.routes")
const cors = require("cors");
const dashRoutes = require('./routes/dashboard.routes')
const stockRoutes = require('./routes/stock.routes')
// const uploadFile = require("./services/storage.service")
// const multer = require('multer')

app.use(
    cors({
        origin: "http://localhost:3000",
        credentials: true,
    })
);

app.use(express.json());


app.use('/varient', varientRoutes);
app.use('/category', categoryRoutes);
app.use('/product', productRoutes);
app.use('/sales' , salesRoutes);
app.use('/dash' , dashRoutes)
app.use('/stock' , stockRoutes)


module.exports = app



// const upload = multer({storage: multer.memoryStorage()})

// app.post('/create-post' , upload.single('image') , async(req, res) =>{
//     console.log(req.body);
//     console.log(req.file);

//     const result = await uploadFile(req.file.buffer)
//     res.status(200).json({
//         message:"hi"
//     })

// })