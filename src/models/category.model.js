const mongoose = require('mongoose')
const categorSchema =  new mongoose.Schema({
    name:{
        type:String,
        required:true,
    },
    desc:{
        type:String,
    },
    category_number:{
        type:Number,

    },
    number_of_products:{
        type:Number,
        default:0,

    },
    image:{
        type:String,
        required:true,
    }
})
const categoryproductModel = mongoose.model("Category" , categorSchema);
module.exports = categoryproductModel