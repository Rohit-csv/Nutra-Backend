const mongoose = require('mongoose');
const varientSchema = new mongoose.Schema({
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
        required: true,

    },
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
    },
    desc: {
        type: String,
    },
    size: {
        type: String,
        required: true,

    },
    sku: {
        type: String,
        required: true,
        unique: true,

    },
    makingCost: {
        type: Number,
        required: true,
    },
    sellingPrice: {
        type: Number,
        required: true,

    },
    stock: {
        type: Number,
        required: true,
        default: 0,
    },
    minStock: {
        type: Number,
        required: true,
        default: 0,

    }
})
const varientModel = mongoose.model("Varient", varientSchema)
module.exports = varientModel
