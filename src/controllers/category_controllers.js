const categoryModel = require('../models/category.model')
const mongoose = require('mongoose')
const upload = require('../services/storage.service')


async function makecategory(req, res) {

    const { name, desc } = req.body
    const file = req.file;
    console.log(req.body)
    console.log(req.file)
    const isExist = await categoryModel.findOne({
        name: name,
    })
    if (isExist) {
        return res.status(409).json({ message: "Category already exist" })
    }


    const result = await upload(file.buffer)
    console.log("ho")
    console.log(result.url)
    // console.log(file)

    const category = await categoryModel.create({
        name, desc, image: result.url,
    })
    res.status(200).json({
        message: "There is a new category"
    })
}

async function fetchcat(req , res){
    const data = await categoryModel.find()
    res.status(200).json({
        data,
        message:"this is the following data"
        
    })
}
async function getcat(req , res){
    const {name} = req.body
    const result = await categoryModel.findOne({
        name:name
    })
    const id = result._id
    res.status(200).json({
        id

    })
}


module.exports = { makecategory , fetchcat , getcat }