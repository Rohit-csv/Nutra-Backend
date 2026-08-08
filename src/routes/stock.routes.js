const express = require('express')
const router = express.Router()
const stockController = require("../controllers/stock_controller")


router.post("/addStock", stockController.addStock)
router.get("/inven", stockController.inventoryDashboard)
router.get("/addhistory" ,stockController.stockAdditionHistory )

module.exports = router;