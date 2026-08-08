const mongoose = require('mongoose')
const productSchmea = new mongoose.Schema({
    category:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Category",
        required:true,
    },
    name:{
        type:String,
        required:true,
    },
    category_name:{
        type:String,
    }
  
    
})
const productModel = mongoose.model("Product" , productSchmea)
module.exports = productModel