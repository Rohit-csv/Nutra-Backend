const mongoose = require('mongoose')
const productModel = require('../models/product.model')
const varientModel = require('../models/productvarient.model')
const categoryModel = require('../models/category.model')
const salesModel = require("../models/sales.model")
async function initialiseProfile(req, res) {
    const { category, desc, product, sku, size, makingCost, sellingPrice, stock, minStock } = req.body;
    const isExistcat = await categoryModel.findOne({
        name: category,
    })

    if (!isExistcat) {
        return res.status(409).json({
            message: " Category not exist ",
        })
    }
    let isExistPro = await productModel.findOne({
        name: product
    })
    if (!isExistPro) {
        isExistPro = await productModel.create({
            category: isExistcat._id, name: product, category_name: isExistcat.name,
        })

    }

    const varientproduct = await varientModel.create({
        category: isExistcat._id, desc,
        product: isExistPro._id, sku, size, makingCost, sellingPrice, stock, minStock

    })
    res.status(200).json({
        message: "product made successfully"
    })

}
async function getproducts(req, res) {
    const { id } = req.body;
    const category = await categoryModel.findOne({
        _id: id,

    })
    if (!category) {
        return res.status(201).json({
            message: "can not found category"
        })

    }
    const products = await productModel.find({
        category: id,
    })
    const result = await Promise.all(
        products.map(async (product) => {
            const variants = await varientModel.find({
                product: product._id
            });

            return {
                ...product.toObject(),
                variants
            };
        })
    );
    res.status(200).json({
        result,
        message: "they are the products inside category "
    })


}
async function productAnalytics(req, res) {
    try {

        const today = new Date();
        today.setHours(23, 59, 59, 999);

        const currentWeekStart = new Date(today);
        currentWeekStart.setDate(today.getDate() - 6);
        currentWeekStart.setHours(0, 0, 0, 0);

        const previousWeekStart = new Date(currentWeekStart);
        previousWeekStart.setDate(previousWeekStart.getDate() - 7);

        const categories = await categoryModel.find();

        const totalInventory = await varientModel.aggregate([
            {
                $group: {
                    _id: null,
                    stock: {
                        $sum: "$stock",
                    },
                },
            },
        ]);

        const overallStock = totalInventory.length
            ? totalInventory[0].stock
            : 0;

        const result = [];

        for (const category of categories) {

            const products = await productModel.find({
                category: category._id,
            });

            const productIds = products.map((p) => p._id);

            const variants = await varientModel.find({
                product: {
                    $in: productIds,
                },
            });

            const variantIds = variants.map((v) => v._id);

            const current = await salesModel.aggregate([
                {
                    $match: {
                        variant: {
                            $in: variantIds,
                        },
                        orderDate: {
                            $gte: currentWeekStart,
                            $lte: today,
                        },
                    },
                },
                {
                    $group: {
                        _id: null,
                        unitsSold: {
                            $sum: "$quantity",
                        },
                        revenue: {
                            $sum: "$totalSale",
                        },
                    },
                },
            ]);

            const previous = await salesModel.aggregate([
                {
                    $match: {
                        variant: {
                            $in: variantIds,
                        },
                        orderDate: {
                            $gte: previousWeekStart,
                            $lt: currentWeekStart,
                        },
                    },
                },
                {
                    $group: {
                        _id: null,
                        unitsSold: {
                            $sum: "$quantity",
                        },
                        revenue: {
                            $sum: "$totalSale",
                        },
                    },
                },
            ]);

            const stock = variants.reduce(
                (sum, item) => sum + item.stock,
                0
            );

            const stockPercentage =
                overallStock > 0
                    ? Number(
                          (
                              (stock / overallStock) *
                              100
                          ).toFixed(2)
                      )
                    : 0;

            const unitsSold =
                current.length ? current[0].unitsSold : 0;

            const revenue =
                current.length ? current[0].revenue : 0;

            const previousUnits =
                previous.length ? previous[0].unitsSold : 0;

            const previousRevenue =
                previous.length ? previous[0].revenue : 0;

            let salesGrowth = 0;

            if (previousUnits > 0) {
                salesGrowth = Number(
                    (
                        ((unitsSold - previousUnits) /
                            previousUnits) *
                        100
                    ).toFixed(2)
                );
            }

            let revenueGrowth = 0;

            if (previousRevenue > 0) {
                revenueGrowth = Number(
                    (
                        ((revenue - previousRevenue) /
                            previousRevenue) *
                        100
                    ).toFixed(2)
                );
            }

            const inventoryTurnover =
                stock > 0
                    ? Number(
                          (
                              (unitsSold / stock) *
                              100
                          ).toFixed(2)
                      )
                    : 0;

            result.push({
                categoryId: category._id,
                category: category.name,

                products: products.length,

                variants: variants.length,

                stock,

                stockPercentage,

                unitsSold,

                salesGrowth,

                revenue,

                revenueGrowth,

                inventoryTurnover,
            });
        }

        result.sort((a, b) => b.revenue - a.revenue);

        return res.status(200).json({
            count: result.length,
            result,
        });

    } catch (error) {

        console.log(error);

        return res.status(500).json({
            message: "Internal Server Error",
        });

    }
}
module.exports = { initialiseProfile, getproducts  ,productAnalytics}

