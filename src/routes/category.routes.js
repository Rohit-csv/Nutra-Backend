const express = require('express')
const router = express.Router();
const categoryController = require('../controllers/category_controllers')
const multer = require('multer')

const upload = multer({storage: multer.memoryStorage()})


router.post("/initialise" ,upload.single('image'), categoryController.makecategory)
router.get("/fetch" , categoryController.fetchcat)
router.post("/getid" , categoryController.getcat)


module.exports = router