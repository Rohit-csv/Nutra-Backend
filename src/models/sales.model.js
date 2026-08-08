const mongoose = require("mongoose");

const salesSchema = new mongoose.Schema({
    variant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Varient",
        required: true,
    },

    quantity: {
        type: Number,
        required: true,
        min: 1,
    },

    customerName: {
        type: String,
        required: true,
        trim: true,
    },

    totalSale: {
        type: Number,
        required: true,
    },

    orderDate: {
        type: Date,
        required: true,
    },

    createdAt: {
        type: Date,
        default: Date.now,
    },

    remark: {
        type: String,
        default: "",
        trim: true,
    },
});

const salesModel = mongoose.model("Sales", salesSchema);

module.exports = salesModel;