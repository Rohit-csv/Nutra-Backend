const salesModel = require("../models/sales.model")
const varientModel = require("../models/productvarient.model")
const mongoose = require('mongoose')



async function getinven(req, res) {
  try {
    const variants = await varientModel.find()
      .populate("product", "name")
      .lean();

    const totalVariants = variants.length;

    let totalStockValue = 0;

    const lowStockProducts = [];

    variants.forEach((variant) => {
      // Sum of stock value
      totalStockValue += variant.stock * variant.makingCost;

      // Low stock check
      if (variant.stock <= variant.minStock) {
        lowStockProducts.push({
          id: variant._id,
          sku: variant.sku,
          productName: variant.product?.name,
          stock: variant.stock,
          minStock: variant.minStock,
        });
      }
    });

    res.status(200).json({
      success: true,
      data: {
        totalVariants,
        totalStockValue,
        lowStockCount: lowStockProducts.length,
        lowStockProducts,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


module.exports ={getinven}