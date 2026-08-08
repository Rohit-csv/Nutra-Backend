const varientModel = require('../models/productvarient.model')
const productModel = require('../models/product.model')
const mongoose = require('mongoose');

async function getvar(req, res) {
    const { sku } = req.body;
    // console.log(sku);
    const vari = await varientModel.findOne({
        sku: sku,
    })
    if (!vari) {
        return res.status(200).json({
            message: "error"
        })
    }
    // console.log( "till now")
    const pro = await productModel.findOne({
        category: vari.category

    })
    if (!pro) {
        return res.status(200).json({
            message: "error"
        })
    }
    // console.log(pro)

    res.status(200).json({
        pro,
        vari,
        message: "Varient Created Successfully"
    })
}
async function getAllVariants(req, res) {
    try {
        const { id } = req.body;

        const variants = await varientModel.find({
            product: id,
        });

        if (!variants.length) {
            return res.status(404).json({
                message: "No variants found",
            });
        }

        return res.status(200).json({
            result: variants,
            message: "Variants fetched successfully",
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}


async function dashboardStats(req, res) {
    try {
        const result = await varientModel.aggregate([
            {
                $facet: {
                    totalSku: [
                        {
                            $count: "count"
                        }
                    ],

                    activeSku: [
                        {
                            $match: {
                                stock: { $gt: 0 }
                            }
                        },
                        {
                            $count: "count"
                        }
                    ],

                    stockValue: [
                        {
                            $group: {
                                _id: null,
                                total: {
                                    $sum: {
                                        $multiply: ["$stock", "$makingCost"]
                                    }
                                }
                            }
                        }
                    ],

                    lowStock: [
                        {
                            $match: {
                                $expr: {
                                    $lt: ["$stock", "$minStock"]
                                }
                            }
                        },
                        {
                            $count: "count"
                        }
                    ],

                    criticalStock: [
                        {
                            $match: {
                                $expr: {
                                    $lte: [
                                        "$stock",
                                        {
                                            $divide: ["$minStock", 3]
                                        }
                                    ]
                                }
                            }
                        },
                        {
                            $count: "count"
                        }
                    ]
                }
            }
        ]);

        res.status(200).json({
            totalSku: result[0].totalSku[0]?.count || 0,
            activeSku: result[0].activeSku[0]?.count || 0,
            stockValue: result[0].stockValue[0]?.total || 0,
            lowStock: result[0].lowStock[0]?.count || 0,
            criticalStock: result[0].criticalStock[0]?.count || 0,
            message: "Dashboard data fetched successfully"
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Internal Server Error"
        });
    }
}

async function getCriticalStock(req, res) {
    try {
        const variants = await varientModel.aggregate([
            {
                $match: {
                    $expr: {
                        $lt: [
                            "$stock",
                            {
                                $divide: ["$minStock", 3],
                            },
                        ],
                    },
                },
            },
            {
                $lookup: {
                    from: "products",
                    localField: "product",
                    foreignField: "_id",
                    as: "product",
                },
            },
            {
                $unwind: "$product",
            },
            {
                $project: {
                    _id: 0,
                    name: "$product.name",
                    sku: 1,
                    stock: 1,
                },
            },
            {
                $sort: {
                    stock: 1,
                },
            },
        ]);

        return res.status(200).json({
            count: variants.length,
            result: variants,
        });
    } catch (err) {
        console.log(err);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}




module.exports = { getvar, getAllVariants , dashboardStats , getCriticalStock}