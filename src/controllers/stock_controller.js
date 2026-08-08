const stockmodel = require('../models/stock.model');
const mongoose = require('mongoose')
const varientModel = require('../models/productvarient.model')
const salesModel = require('../models/sales.model')

async function addStock(req, res) {
    try {
        const {
            productId,
            sku,
            quantity,
            batch,
            invoiceNumber,
            remark,
        } = req.body;

        const variant = await varientModel.findOne({ sku });

        if (!variant) {
            return res.status(404).json({
                message: "Variant not found",
            });
        }

        // Update Stock
        variant.stock += Number(quantity);
        await variant.save();

        // Save History
        const stockEntry = await stockmodel.create({
            productId,
            sku,
            quantity,
            batch,
            invoiceNumber,
            remark,
        });

        return res.status(201).json({
            message: "Stock Added Successfully",
            result: stockEntry,
            updatedStock: variant.stock,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}
async function inventoryDashboard(req, res) {
    try {
        // -----------------------------
        // Category wise stock
        // -----------------------------
        const categoryStock = await varientModel.aggregate([
            {
                $lookup: {
                    from: "categories",
                    localField: "category",
                    foreignField: "_id",
                    as: "category",
                },
            },
            {
                $unwind: "$category",
            },
            {
                $group: {
                    _id: "$category._id",
                    category: { $first: "$category.name" },
                    stock: { $sum: "$stock" },
                },
            },
        ]);

        // -----------------------------
        // Total Inventory
        // -----------------------------
        const totalInventory = categoryStock.reduce(
            (sum, item) => sum + item.stock,
            0
        );

        // Add percentage
        const categoryData = categoryStock.map((item) => ({
            category: item.category,
            stock: item.stock,
            percentage:
                totalInventory === 0
                    ? 0
                    : Number(
                        ((item.stock / totalInventory) * 100).toFixed(2)
                    ),
        }));

        // -----------------------------
        // Total Orders
        // -----------------------------
        const totalOrders = await salesModel.aggregate([
            {
                $group: {
                    _id: null,
                    totalUnitsSold: {
                        $sum: "$quantity",
                    },
                },
            },
        ]);

        const sold =
            totalOrders.length > 0
                ? totalOrders[0].totalUnitsSold
                : 0;

        // -----------------------------
        // Inventory Last Week
        // -----------------------------
        const today = new Date();

        const lastWeek = new Date();
        lastWeek.setDate(today.getDate() - 7);

        const inventoryLastWeek = totalInventory + sold;

        const inventoryGrowth =
            inventoryLastWeek === 0
                ? 0
                : Number(
                    (
                        ((totalInventory - inventoryLastWeek) /
                            inventoryLastWeek) *
                        100
                    ).toFixed(2)
                );

        return res.status(200).json({
            totalInventoryUnits: totalInventory,

            totalUnitsSold: sold,

            inventoryGrowth,

            categoryData,
        });
    } catch (err) {
        console.log(err);
        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}
async function stockAdditionHistory(req, res) {
    try {
        const history = await stockmodel.aggregate([
            {
                $lookup: {
                    from: "varients",
                    localField: "productId",
                    foreignField: "_id",
                    as: "variant",
                },
            },
            {
                $unwind: "$variant",
            },
            {
                $lookup: {
                    from: "products",
                    localField: "variant.product",
                    foreignField: "_id",
                    as: "product",
                },
            },
            {
                $unwind: "$product",
            },
            {
                $lookup: {
                    from: "categories",
                    localField: "variant.category",
                    foreignField: "_id",
                    as: "category",
                },
            },
            {
                $unwind: "$category",
            },
            {
                $project: {
                    _id: 1,
                    date: 1,
                    sku: 1,
                    batch: 1,
                    invoiceNumber: 1,
                    quantity: 1,
                    remark: 1,

                    variantId: "$variant._id",
                    variant: "$variant.size",

                    product: "$product.name",

                    category: "$category.name",
                },
            },
            {
                $sort: {
                    date: -1,
                },
            },
        ]);

        return res.status(200).json({
            result: history,
        });
    } catch (err) {
        console.log(err);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}
module.exports = { addStock , inventoryDashboard ,stockAdditionHistory };