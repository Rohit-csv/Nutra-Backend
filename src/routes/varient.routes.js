const express = require('express')
const router = express.Router()
const varientController = require("../controllers/varient_controllers")

router.post("/getdata" , varientController.getvar)
router.post("/getAllVariants" , varientController.getAllVariants)
router.get("/dashboard", varientController.dashboardStats);
router.get("/critical", varientController.getCriticalStock);



module.exports = router;
