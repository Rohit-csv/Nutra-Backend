const mongoose = require("mongoose");
const stockAdditionSchema = new mongoose.Schema({
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Varient",
        required: true,
    },

    sku: {
        type: String,
        required: true,
    },

    quantity: {
        type: Number,
        required: true,
        min: 1,
    },

    batch: {
        type: String,
        required: true,
    },

    invoiceNumber: {
        type: String,
    },

    remark: {
        required: false,
        type: String,
    },

    date: {
        type: Date,
        default: Date.now,
    },
});

const stockAdditionModel = mongoose.model(
    "stock_additions",
    stockAdditionSchema
);

module.exports = stockAdditionModel;