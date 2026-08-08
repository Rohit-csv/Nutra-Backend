const express = require("express")
const router = express.Router();
const salesController = require("../controllers/sales_controller")
const multer = require("multer");
const upload = multer({
    dest: "uploads/"
});

router.post("/create", salesController.createorder)
router.post("/chart", salesController.monthly)
router.post("/total", salesController.soldunit)
router.post("/history", salesController.fetchsales)
router.post("/import-excel", upload.single("XL"), salesController.importExcel);
router.get("/todayssales", salesController.todaysSales);
router.get("/weeklysales", salesController.weeklySalesDashboard);
router.get("/salesAna", salesController.salesAnalytics);
router.get("/weekly", salesController.weeklyCategorySales);
router.get(
    "/top",
    salesController.topPerformingProducts
);
router.get(
    "/under",
    salesController.getUnderperformingProducts
);
router.get(
    "/customer",
    salesController.customerAnalytics
);router.get(
    "/weeklycustomer",
    salesController.weeklyCustomerAnalytics
);
router.get(
    "/customertype",
    salesController.customerTypeAnalytics
);
router.get(
    "/topbuyers",
    salesController.topBuyers
);
router.get("/orderHistory" , salesController.orderHistory)



module.exports = router;
