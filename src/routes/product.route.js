const express = require('express')
const router = express.Router();
const productController = require('../controllers/product_controllers')

router.post("/initialise" , productController.initialiseProfile)
router.post("/allproducts", productController.getproducts)
router.get('/proa' , productController.productAnalytics)



module.exports= router