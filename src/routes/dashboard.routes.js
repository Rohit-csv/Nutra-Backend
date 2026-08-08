const express = require('express')
const router = express.Router();
const dashController = require('../controllers/dashboard_controller')

router.get("/info" , dashController.getinven)


module.exports =router