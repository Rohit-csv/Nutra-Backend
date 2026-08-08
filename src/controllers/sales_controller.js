const salesModel = require("../models/sales.model")
const varientModel = require("../models/productvarient.model")
const mongoose = require('mongoose')
const XLSX = require("xlsx");


async function createorder(req, res) {
    try {
        const {
            sku,
            quantity,
            customerName,
            totalSale,
            remark,
            orderDate,
        } = req.body;

        // Find variant using SKU
        const variant = await varientModel.findOne({ sku });

        if (!variant) {
            return res.status(404).json({
                message: "Variant not found",
            });
        }

        // Check stock
        if (variant.stock < quantity) {
            return res.status(400).json({
                message: "Insufficient stock",
            });
        }

        // Update stock
        variant.stock -= quantity;
        await variant.save();

        // Create sale
        const sale = await salesModel.create({
            variant: variant._id,
            quantity,
            customerName,
            totalSale,
            orderDate,
            remark,
        });

        return res.status(201).json({
            message: "Order created successfully",
            sale,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "Internal server error",
        });
    }
}

async function monthly(req, res) {
    const { sku } = req.body;

    try {
        const variant = await varientModel.findOne({ sku });

        if (!variant) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }

        const today = new Date();
        today.setHours(23, 59, 59, 999);

        const last7Days = new Date(today);
        last7Days.setDate(today.getDate() - 6);
        last7Days.setHours(0, 0, 0, 0);

        const result = await salesModel.aggregate([
            {
                $match: {
                    variant: variant._id,
                    orderDate: {
                        $gte: last7Days,
                        $lte: today,
                    },
                },
            },
            {
                $group: {
                    _id: {
                        day: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: "$orderDate",
                            },
                        },
                    },
                    quantity: {
                        $sum: "$quantity",
                    },
                    revenue: {
                        $sum: "$totalSale",
                    },
                },
            },
            {
                $sort: {
                    "_id.day": 1,
                },
            },
        ]);

        return res.status(200).json({
            success: true,
            result,
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            error: error.message,
        });
    }
}
async function soldunit(req, res) {
    try {
        const { sku } = req.body;

        const variant = await varientModel.findOne({ sku });

        if (!variant) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }

        const today = new Date();
        today.setHours(23, 59, 59, 999);

        const lastWeek = new Date(today);
        lastWeek.setDate(today.getDate() - 6);
        lastWeek.setHours(0, 0, 0, 0);

        const sales = await salesModel.find({
            variant: variant._id,
        });

        console.log(sales);

        const result = await salesModel.aggregate([
            {
                $match: {
                    variant: variant._id,
                    orderDate: {
                        $gte: lastWeek,
                        $lte: today,
                    },
                },
            },
            {
                $group: {
                    _id: null,
                    totalSold: {
                        $sum: "$quantity",
                    },
                    totalRevenue: {
                        $sum: "$totalSale",
                    },
                    totalOrders: {
                        $sum: 1,
                    },
                },
            },
        ]);

        return res.status(200).json({
            success: true,
            totalSold: result.length ? result[0].totalSold : 0,
            totalRevenue: result.length ? result[0].totalRevenue : 0,
            totalOrders: result.length ? result[0].totalOrders : 0,
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            error: error.message,
        });
    }
}
async function fetchsales(req, res) {
    try {
        const { sku } = req.body;

        const variant = await varientModel.findOne({ sku });

        if (!variant) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }

        const result = await salesModel
            .find({
                variant: variant._id,
            })
            .sort({
                orderDate: -1,
            });

        return res.status(200).json({
            success: true,
            result,
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}

async function importExcel(req, res) {
    try {

        const { sheetName, sku } = req.body;
        // console.log(sheetName)

        const workbook = XLSX.readFile(req.file.path);
        // console.log(workbook.SheetNames);

        const worksheet = workbook.Sheets[sheetName];

        if (!worksheet) {
            return res.status(404).json({
                message: "Sheet not found"
            });
        }
        const variant = await varientModel.findOne({
            sku: sku
        });

        const data = XLSX.utils.sheet_to_json(
            worksheet,
            {
                header: 1,   // returns array of arrays
                defval: "",
                raw: false  // converts dates to formatted strings
            }
        );

        const rows = data.slice(4);
        // const primaryPack = rows.map(row => ({
        //     date: row[0],              // A
        //     opening: row[1],           // B
        //     sale: row[2],              // C
        //     sample: row[3],            // D
        //     outstanding: row[4],       // E
        //     party: row[9],             // J
        //     balance: row[10],          // K
        //     totalSale: row[11]         // L
        // }));


        const filteredRows = rows
            .filter(row => row[6] !== "" || row[7] !== "" || row[9] !== "")
            .map(row => ({
                date: row[0],      // Column A
                sale: row[6],      // Column G
                sample: row[7],    // Column H
                party: row[9]      // Column J
            }));



        for (const row of filteredRows) {
            const quantity = row.sale + row.sample;
            const sale_unit = 10;
            const total_sale = quantity * sale_unit;

            await salesModel.create({
                sku,
                quantity,
                customerName: row.party,
                sale_unit,
                total_sale,
                remark: "",
                date: row.date
            });
        }




        return res.status(200).json({
            filteredRows,

            message: "Sheet loaded successfully"
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({

            message: error.message
        });
    }
}
async function todaysSales(req, res) {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);

        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);

        const [todayResult] = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: today,
                        $lt: tomorrow,
                    },
                },
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: "$totalSale" },
                    orders: { $sum: 1 },
                },
            },
        ]);

        const [yesterdayResult] = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: yesterday,
                        $lt: today,
                    },
                },
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: "$totalSale" },
                    orders: { $sum: 1 },
                },
            },
        ]);

        const todaySales = todayResult?.total || 0;
        const yesterdaySales = yesterdayResult?.total || 0;

        let percentage = 0;

        if (yesterdaySales !== 0) {
            percentage =
                ((todaySales - yesterdaySales) / yesterdaySales) * 100;
        } else if (todaySales > 0) {
            percentage = 100;
        }

        return res.status(200).json({
            todaySales,
            todayOrders: todayResult?.orders || 0,
            yesterdaySales,
            yesterdayOrders: yesterdayResult?.orders || 0,
            percentage: Number(percentage.toFixed(2)),
            increased: todaySales >= yesterdaySales,
            message: "Today's sales fetched successfully",
        });
    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}
async function weeklySalesDashboard(req, res) {
    try {
        const lastWeek = new Date();
        lastWeek.setDate(lastWeek.getDate() - 7);

        const result = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: lastWeek,
                    },
                },
            },
            {
                $lookup: {
                    from: "varients",
                    localField: "variant",
                    foreignField: "_id",
                    as: "variant",
                },
            },
            {
                $unwind: "$variant",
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
                $group: {
                    _id: "$category._id",
                    category: {
                        $first: "$category.name",
                    },
                    totalSales: {
                        $sum: "$totalSale",
                    },
                    totalUnits: {
                        $sum: "$quantity",
                    },
                },
            },
            {
                $sort: {
                    totalSales: -1,
                },
            },
        ]);

        const totalSales = result.reduce(
            (sum, item) => sum + item.totalSales,
            0
        );

        const totalUnitsSold = result.reduce(
            (sum, item) => sum + item.totalUnits,
            0
        );

        const categoryData = result.map((item) => ({
            category: item.category,
            sales: item.totalSales,
            unitsSold: item.totalUnits,
            percentage:
                totalSales === 0
                    ? 0
                    : Number(
                        ((item.totalSales / totalSales) * 100).toFixed(2)
                    ),
        }));

        return res.status(200).json({
            totalSales,
            totalUnitsSold,
            categoryData,
        });
    } catch (err) {
        console.log(err);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}
async function salesAnalytics(req, res) {
    try {
        const today = new Date();

        const currentWeekStart = new Date(today);
        currentWeekStart.setDate(today.getDate() - 7);

        const previousWeekStart = new Date(today);
        previousWeekStart.setDate(today.getDate() - 14);

        // --------------------------
        // Current Week Revenue
        // --------------------------

        const currentWeekRevenue = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: currentWeekStart,
                        $lte: today,
                    },
                },
            },
            {
                $group: {
                    _id: null,
                    revenue: {
                        $sum: "$totalSale",
                    },
                },
            },
        ]);

        // --------------------------
        // Previous Week Revenue
        // --------------------------

        const previousWeekRevenue = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: previousWeekStart,
                        $lt: currentWeekStart,
                    },
                },
            },
            {
                $group: {
                    _id: null,
                    revenue: {
                        $sum: "$totalSale",
                    },
                },
            },
        ]);

        const currentRevenue =
            currentWeekRevenue.length > 0
                ? currentWeekRevenue[0].revenue
                : 0;

        const previousRevenue =
            previousWeekRevenue.length > 0
                ? previousWeekRevenue[0].revenue
                : 0;

        // --------------------------
        // Growth %
        // --------------------------

        let salesGrowth = 0;

        if (previousRevenue !== 0) {
            salesGrowth = Number(
                (
                    ((currentRevenue - previousRevenue) /
                        previousRevenue) *
                    100
                ).toFixed(2)
            );
        }

        // --------------------------
        // Top Category
        // --------------------------

        const topCategory = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: currentWeekStart,
                        $lte: today,
                    },
                },
            },
            {
                $lookup: {
                    from: "varients",
                    localField: "variant",
                    foreignField: "_id",
                    as: "variant",
                },
            },
            {
                $unwind: "$variant",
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
                $group: {
                    _id: "$category._id",
                    category: {
                        $first: "$category.name",
                    },
                    revenue: {
                        $sum: "$totalSale",
                    },
                },
            },
            {
                $sort: {
                    revenue: -1,
                },
            },
            {
                $limit: 1,
            },
        ]);

        // --------------------------
        // Average Daily Sale
        // --------------------------

        const avgDailySale = Number(
            (currentRevenue / 7).toFixed(2)
        );

        return res.status(200).json({
            salesGrowth,
            currentWeekRevenue: currentRevenue,
            previousWeekRevenue: previousRevenue,
            averageDailySale: avgDailySale,
            topCategory:
                topCategory.length > 0
                    ? topCategory[0]
                    : null,
        });
    } catch (err) {
        console.log(err);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}

async function weeklyCategorySales(req, res) {
    try {
        const today = new Date();
        today.setHours(23, 59, 59, 999);

        const lastWeek = new Date();
        lastWeek.setDate(today.getDate() - 6);
        lastWeek.setHours(0, 0, 0, 0);

        const sales = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: lastWeek,
                        $lte: today,
                    },
                },
            },
            {
                $lookup: {
                    from: "varients",
                    localField: "variant",
                    foreignField: "_id",
                    as: "variant",
                },
            },
            {
                $unwind: "$variant",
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
                $group: {
                    _id: {
                        day: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: "$orderDate",
                            },
                        },
                        category: "$category.name",
                    },
                    revenue: {
                        $sum: "$totalSale",
                    },
                },
            },
            {
                $sort: {
                    "_id.day": 1,
                },
            },
        ]);

        // Create last 7 days with day names
        const result = [];

        for (let i = 0; i < 7; i++) {
            const date = new Date(lastWeek);
            date.setDate(lastWeek.getDate() + i);

            const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

            result.push({
                date: key,
                day: date.toLocaleDateString("en-US", {
                    weekday: "short",
                }),
            });
        }

        // Fill category revenue
        sales.forEach((item) => {
            const row = result.find((r) => r.date === item._id.day);

            if (row) {
                row[item._id.category] = item.revenue;
            }
        });

        // Replace undefined with 0
        const categories = [
            ...new Set(sales.map((x) => x._id.category)),
        ];

        result.forEach((row) => {
            categories.forEach((category) => {
                if (!row[category]) row[category] = 0;
            });

            delete row.date;
        });
        // console.log(lastWeek);
        // console.log(today);
        // console.log(sales);

        return res.status(200).json({
            data: result,
        });
    } catch (err) {
        console.log(err);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}
async function topPerformingProducts(req, res) {
    try {
        const today = new Date();
        today.setHours(23, 59, 59, 999);

        const currentWeekStart = new Date(today);
        currentWeekStart.setDate(today.getDate() - 6);
        currentWeekStart.setHours(0, 0, 0, 0);

        const previousWeekStart = new Date(currentWeekStart);
        previousWeekStart.setDate(currentWeekStart.getDate() - 7);

        // Current Week
        const currentWeek = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: currentWeekStart,
                        $lte: today,
                    },
                },
            },
            {
                $lookup: {
                    from: "varients",
                    localField: "variant",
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
                $group: {
                    _id: "$product._id",
                    name: {
                        $first: "$product.name",
                    },
                    revenue: {
                        $sum: "$totalSale",
                    },
                    unitsSold: {
                        $sum: "$quantity",
                    },
                },
            },
        ]);

        // Previous Week
        const previousWeek = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: previousWeekStart,
                        $lt: currentWeekStart,
                    },
                },
            },
            {
                $lookup: {
                    from: "varients",
                    localField: "variant",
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
                $group: {
                    _id: "$product._id",
                    revenue: {
                        $sum: "$totalSale",
                    },
                },
            },
        ]);

        // Map previous week's revenue
        const previousMap = {};

        previousWeek.forEach((item) => {
            previousMap[item._id.toString()] = item.revenue;
        });

        const result = currentWeek.map((item) => {
            const previousRevenue =
                previousMap[item._id.toString()] || 0;

            let growth = null;

            if (previousRevenue > 0) {
                growth = Number(
                    (((item.revenue - previousRevenue) /
                        previousRevenue) * 100).toFixed(2)
                );
            }

            return {
                productId: item._id,
                name: item.name,
                unitsSold: item.unitsSold,
                revenue: item.revenue,
                growth,
            };
        });

        result.sort((a, b) => b.revenue - a.revenue);

        return res.status(200).json({
            result: result.slice(0, 5),
        });
    } catch (err) {
        console.log(err);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}
async function getUnderperformingProducts(req, res) {
    try {


        const today = new Date();
        today.setHours(23, 59, 59, 999);

        // Last 7 days (including today)
        const currentStart = new Date(today);
        currentStart.setDate(today.getDate() - 6);
        currentStart.setHours(0, 0, 0, 0);

        // Previous 7 days
        const previousStart = new Date(currentStart);
        previousStart.setDate(currentStart.getDate() - 7);

        const previousEnd = new Date(currentStart);
        previousEnd.setMilliseconds(-1);

        // -----------------------------
        // Product + Variant Information
        // -----------------------------

        const products = await varientModel.aggregate([
            {
                $lookup: {
                    from: "products",
                    localField: "product",
                    foreignField: "_id",
                    as: "product",
                },
            },
            { $unwind: "$product" },

            {
                $group: {
                    _id: "$product._id",
                    product: { $first: "$product.name" },
                    sku: { $first: "$sku" },
                    stock: { $sum: "$stock" },
                    minStock: { $sum: "$minStock" },
                    variants: { $push: "$_id" },
                },
            },
        ]);

        // -----------------------------
        // Current Week Sales
        // -----------------------------

        const currentSales = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: currentStart,
                        $lte: today,
                    },
                },
            },
            {
                $lookup: {
                    from: "varients",
                    localField: "variant",
                    foreignField: "_id",
                    as: "variant",
                },
            },
            { $unwind: "$variant" },

            {
                $group: {
                    _id: "$variant.product",
                    units: { $sum: "$quantity" },
                    revenue: { $sum: "$totalSale" },
                },
            },
        ]);

        // -----------------------------
        // Previous Week Sales
        // -----------------------------

        const previousSales = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: previousStart,
                        $lte: previousEnd,
                    },
                },
            },
            {
                $lookup: {
                    from: "varients",
                    localField: "variant",
                    foreignField: "_id",
                    as: "variant",
                },
            },
            { $unwind: "$variant" },

            {
                $group: {
                    _id: "$variant.product",
                    units: { $sum: "$quantity" },
                    revenue: { $sum: "$totalSale" },
                },
            },
        ]);

        const currentMap = {};
        currentSales.forEach((item) => {
            currentMap[item._id.toString()] = item;
        });

        const previousMap = {};
        previousSales.forEach((item) => {
            previousMap[item._id.toString()] = item;
        });

        const result = [];

        for (const product of products) {
            const id = product._id.toString();

            const current = currentMap[id] || {
                units: 0,
                revenue: 0,
            };

            const previous = previousMap[id] || {
                units: 0,
                revenue: 0,
            };

            let growth = 0;

            if (previous.revenue > 0) {
                growth =
                    ((current.revenue - previous.revenue) /
                        previous.revenue) *
                    100;
            }

            const inventorySalePercent =
                product.stock > 0
                    ? (current.units / product.stock) * 100
                    : 0;

            const tags = [];
            const reasons = [];

            if (product.stock < product.minStock) {
                tags.push("LOW STOCK");
                reasons.push(
                    "Inventory is below the minimum stock level."
                );
            }

            if (inventorySalePercent < 10) {
                tags.push("SLOW MOVING");
                reasons.push(
                    `Only ${inventorySalePercent.toFixed(
                        1
                    )}% of inventory sold this week.`
                );
            }

            if (growth < -10) {
                tags.push("DECLINING SALES");
                reasons.push(
                    `Revenue declined ${Math.abs(
                        growth.toFixed(1)
                    )}% compared to last week.`
                );
            }

            if (current.units < previous.units) {
                tags.push("LOW DEMAND");
                reasons.push(
                    "Demand decreased compared to the previous week."
                );
            }

            if (current.units === 0) {
                tags.push("NO SALES");
                reasons.push(
                    "No units sold during the last week."
                );
            }

            if (
                current.units === 0 &&
                previous.units === 0 &&
                product.stock > product.minStock
            ) {
                tags.push("DEAD STOCK");
                reasons.push(
                    "Inventory has not moved in the last two weeks."
                );
            }

            if (product.stock > product.minStock * 5) {
                tags.push("OVERSTOCKED");
                reasons.push(
                    "Inventory is significantly above the required minimum."
                );
            }

            if (tags.length === 0) continue;

            result.push({
                product: product.product,
                sku: product.sku,

                stock: product.stock,
                minStock: product.minStock,

                unitsSoldThisWeek: current.units,
                unitsSoldLastWeek: previous.units,

                revenueThisWeek: current.revenue,

                growth: Number(growth.toFixed(2)),

                inventorySalePercent: Number(
                    inventorySalePercent.toFixed(2)
                ),

                tags,
                reasons,
            });
        }

        result.sort((a, b) => {
            if (a.tags.length !== b.tags.length)
                return b.tags.length - a.tags.length;

            return a.inventorySalePercent - b.inventorySalePercent;
        });

        return res.status(200).json({
            count: Math.min(result.length, 5),
            result: result.slice(0, 5),
        });
    } catch (err) {
        console.log(err);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}
async function customerAnalytics(req, res) {
    try {
        const today = new Date();

        const currentWeekStart = new Date(today);
        currentWeekStart.setDate(today.getDate() - 7);
        currentWeekStart.setHours(0, 0, 0, 0);

        const previousWeekStart = new Date(today);
        previousWeekStart.setDate(today.getDate() - 14);
        previousWeekStart.setHours(0, 0, 0, 0);

        // --------------------------
        // CURRENT WEEK ORDERS
        // --------------------------

        const currentOrders = await salesModel.find({
            orderDate: {
                $gte: currentWeekStart,
                $lte: today,
            },
        });

        // --------------------------
        // PREVIOUS WEEK ORDERS
        // --------------------------

        const previousOrders = await salesModel.find({
            orderDate: {
                $gte: previousWeekStart,
                $lt: currentWeekStart,
            },
        });

        // ======================================================
        // Repeat Customer Rate
        // ======================================================

        function repeatRate(orders) {
            const freq = {};

            orders.forEach((o) => {
                const name = o.customerName.trim().toLowerCase();
                freq[name] = (freq[name] || 0) + 1;
            });

            const totalCustomers = Object.keys(freq).length;

            const repeatCustomers = Object.values(freq).filter(
                (x) => x > 0
            ).length;

            return {
                totalCustomers,
                repeatCustomers,
                rate:
                    totalCustomers === 0
                        ? 0
                        : Number(
                            (
                                (repeatCustomers /
                                    totalCustomers) *
                                100
                            ).toFixed(2)
                        ),
            };
        }

        const currentRepeat = repeatRate(currentOrders);
        const previousRepeat = repeatRate(previousOrders);

        let repeatGrowth = 0;

        if (previousRepeat.rate > 0) {
            repeatGrowth = Number(
                (
                    ((currentRepeat.rate -
                        previousRepeat.rate) /
                        previousRepeat.rate) *
                    100
                ).toFixed(2)
            );
        }

        // ======================================================
        // Average Order Value
        // ======================================================

        const currentRevenue = currentOrders.reduce(
            (sum, x) => sum + x.totalSale,
            0
        );

        const previousRevenue = previousOrders.reduce(
            (sum, x) => sum + x.totalSale,
            0
        );

        const currentAOV =
            currentOrders.length === 0
                ? 0
                : currentRevenue / currentOrders.length;

        const previousAOV =
            previousOrders.length === 0
                ? 0
                : previousRevenue / previousOrders.length;

        let averageOrderGrowth = 0;

        if (previousAOV > 0) {
            averageOrderGrowth = Number(
                (
                    ((currentAOV - previousAOV) /
                        previousAOV) *
                    100
                ).toFixed(2)
            );
        }

        // ======================================================
        // Top Repeated Product
        // ======================================================

        const topProduct = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: currentWeekStart,
                        $lte: today,
                    },
                },
            },
            {
                $lookup: {
                    from: "varients",
                    localField: "variant",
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
                $group: {
                    _id: "$product._id",
                    product: {
                        $first: "$product.name",
                    },
                    orders: {
                        $sum: 1,
                    },
                },
            },
            {
                $sort: {
                    orders: -1,
                },
            },
            {
                $limit: 1,
            },
        ]);

        // ======================================================
        // New Customers
        // ======================================================

        const firstPurchase = await salesModel.aggregate([
            {
                $group: {
                    _id: "$customerName",
                    firstPurchase: {
                        $min: "$orderDate",
                    },
                },
            },
        ]);

        let currentNew = 0;
        let previousNew = 0;

        firstPurchase.forEach((customer) => {
            if (
                customer.firstPurchase >= currentWeekStart &&
                customer.firstPurchase <= today
            ) {
                currentNew++;
            } else if (
                customer.firstPurchase >= previousWeekStart &&
                customer.firstPurchase < currentWeekStart
            ) {
                previousNew++;
            }
        });

        let newCustomerGrowth = 0;

        if (previousNew > 0) {
            newCustomerGrowth = Number(
                (
                    ((currentNew - previousNew) /
                        previousNew) *
                    100
                ).toFixed(2)
            );
        }

        // ======================================================
        // RESPONSE
        // ======================================================

        return res.status(200).json({
            repeatCustomerRate: currentRepeat.rate,
            repeatCustomerGrowth: repeatGrowth,

            averageOrderValue: Number(
                currentAOV.toFixed(2)
            ),
            averageOrderGrowth,

            topRepeatedProduct:
                topProduct.length > 0
                    ? topProduct[0]
                    : null,

            newCustomers: {
                count: currentNew,
                growth: newCustomerGrowth,
            },
        });
    } catch (err) {
        console.log(err);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}

async function weeklyCustomerAnalytics(req, res) {
    try {
        const today = new Date();
        today.setUTCHours(23, 59, 59, 999);

        const currentWeekStart = new Date(today);
        currentWeekStart.setUTCDate(today.getUTCDate() - 6);
        currentWeekStart.setUTCHours(0, 0, 0, 0);

        const previousWeekStart = new Date(currentWeekStart);
        previousWeekStart.setUTCDate(currentWeekStart.getUTCDate() - 7);

        const previousWeekEnd = new Date(currentWeekStart);
        previousWeekEnd.setUTCMilliseconds(-1);

        // -----------------------------
        // Customers from previous week
        // -----------------------------
        const previousWeekSales = await salesModel.find({
            orderDate: {
                $gte: previousWeekStart,
                $lte: previousWeekEnd,
            },
        });

        const previousCustomers = new Set();

        previousWeekSales.forEach((sale) => {
            previousCustomers.add(
                sale.customerName.trim().toLowerCase()
            );
        });

        // -----------------------------
        // Current week sales
        // -----------------------------
        const currentWeekSales = await salesModel.find({
            orderDate: {
                $gte: currentWeekStart,
                $lte: today,
            },
        });

        // -----------------------------
        // Initialize response
        // -----------------------------
        const result = [];

        for (let i = 0; i < 7; i++) {
            const date = new Date(currentWeekStart);
            date.setDate(currentWeekStart.getDate() + i);

            result.push({
                date: date.toISOString().split("T")[0],
                day: date.toLocaleDateString("en-US", {
                    weekday: "short",
                }),
                newCustomers: 0,
                repeatCustomers: 0,
            });
        }

        // Prevent counting same customer twice on same day
        const visited = {};

        currentWeekSales.forEach((sale) => {
            const customer = sale.customerName.trim().toLowerCase();
            const date = sale.orderDate.toISOString().split("T")[0];

            if (!visited[date]) {
                visited[date] = new Set();
            }

            if (visited[date].has(customer)) {
                return;
            }

            visited[date].add(customer);

            const row = result.find((x) => x.date === date);

            if (!row) return;

            if (previousCustomers.has(customer)) {
                row.repeatCustomers++;
            } else {
                row.newCustomers++;
            }
        });
        // console.log(
        //     currentWeekSales.map((sale) => ({
        //         customer: sale.customerName,
        //         orderDate: sale.orderDate,
        //         iso: sale.orderDate.toISOString().split("T")[0],
        //     }))
        // );

        // console.log([...previousCustomers]);
        console.log("Today:", today);
        console.log("Current Week Start:", currentWeekStart);




        return res.status(200).json({
            data: result,
        });
    } catch (err) {
        console.log(err);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}
async function customerTypeAnalytics(req, res) {
    try {
        const today = new Date();
        today.setHours(23, 59, 59, 999);

        const lastWeek = new Date(today);
        lastWeek.setDate(today.getDate() - 6);
        lastWeek.setHours(0, 0, 0, 0);

        const result = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: lastWeek,
                        $lte: today,
                    },
                },
            },
            {
                $group: {
                    _id: null,
                    retailers: {
                        $sum: {
                            $cond: [
                                { $lte: ["$quantity", 50] },
                                1,
                                0,
                            ],
                        },
                    },
                    wholesalers: {
                        $sum: {
                            $cond: [
                                { $gt: ["$quantity", 50] },
                                1,
                                0,
                            ],
                        },
                    },
                },
            },
            {
                $project: {
                    _id: 0,
                    retailers: 1,
                    wholesalers: 1,
                    total: {
                        $add: ["$retailers", "$wholesalers"],
                    },
                },
            },
        ]);

        return res.status(200).json(
            result[0] || {
                retailers: 0,
                wholesalers: 0,
                total: 0,
            }
        );
    } catch (err) {
        console.log(err);
        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}
async function topBuyers(req, res) {
    try {
        const today = new Date();
        today.setHours(23, 59, 59, 999);

        const lastWeekStart = new Date(today);
        lastWeekStart.setDate(today.getDate() - 6);
        lastWeekStart.setHours(0, 0, 0, 0);

        // Customers who purchased last week
        const customers = await salesModel.aggregate([
            {
                $match: {
                    orderDate: {
                        $gte: lastWeekStart,
                        $lte: today,
                    },
                },
            },
            {
                $group: {
                    _id: "$customerName",
                    units: {
                        $sum: "$quantity",
                    },
                    sales: {
                        $sum: "$totalSale",
                    },
                },
            },
            {
                $sort: {
                    sales: -1,
                },
            },
        ]);

        const result = [];

        for (const customer of customers) {

            const previousOrder = await salesModel.findOne({
                customerName: customer._id,
                orderDate: {
                    $lt: lastWeekStart,
                },
            });

            result.push({
                customerName: customer._id,
                units: customer.units,
                sales: customer.sales,
                isRepeat: previousOrder ? true : false,
            });
        }

        return res.status(200).json({
            result,
        });

    } catch (err) {
        console.log(err);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}
async function orderHistory(req, res) {
    try {
        const orders = await salesModel.aggregate([
            {
                $lookup: {
                    from: "varients",
                    localField: "variant",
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
                    customerName: 1,
                    quantity: 1,
                    totalSale: 1,
                    orderDate: 1,
                    remark: 1,

                    sku: "$variant.sku",
                    variantId: "$variant._id",
                    variant: "$variant.size",

                    product: "$product.name",
                    category: "$category.name",
                },
            },
            {
                $sort: {
                    orderDate: -1,
                    createdAt: -1,
                },
            },
        ]);

        return res.status(200).json({
            result: orders,
        });
    } catch (err) {
        console.log(err);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}


module.exports = {
    createorder, monthly, soldunit, fetchsales, importExcel, todaysSales, weeklySalesDashboard, salesAnalytics
    , weeklyCategorySales, topPerformingProducts, getUnderperformingProducts, customerAnalytics, weeklyCustomerAnalytics,
    customerTypeAnalytics, topBuyers, orderHistory
}








// async function sales(req, res) {

//     const { sku, quantity, customerName, sale_unit, total_sale, remark, date } = req.body;

//     const result = await salesModel.create({
//         sku, quantity, customerName, sale_unit, total_sale, remark, date

//     })

//     res.status(200).json({
//         result,
//         message: 'hi',

//     })

// }