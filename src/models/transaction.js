const mongoose = require('mongoose')
const transSchema = mongoose.Schema({
    varient:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Varient",
        required:true,
    },
    type:{
        type:String,
        enum: ['IN' , 'OUT'],
        required:true,
    },
    quantity:{
        type:Number,
        required:true,

    },
    note:{
        type:String,
    },

},{timestamps:true,});
const transModel = mongoose.model("Transaction" , transSchema)
module.exports = transModel