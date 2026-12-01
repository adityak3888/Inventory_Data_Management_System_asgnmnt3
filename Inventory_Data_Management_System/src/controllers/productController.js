const mongoose = require("mongoose");
const Product = require("../models/Product");

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// POST /api/products - Create a product
exports.createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(req.body);
  res.status(201).json(product);
});

// GET /api/products - Get products with filtering, sorting and pagination
exports.getProducts = asyncHandler(async (req, res) => {
  const {
    category,
    search,
    minPrice,
    maxPrice,
    sort = "-createdAt",
    page = 1,
    limit = 10
  } = req.query;

  const filter = {};

  if (category) filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  if (search) {
    const safeSearch = escapeRegex(search);
    filter.$or = [
      { name: new RegExp(safeSearch, "i") },
      { sku: new RegExp(safeSearch, "i") },
      { supplier: new RegExp(safeSearch, "i") }
    ];
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
    if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
  }

  const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
  const pageSize = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);

  const allowedSortFields = ["name", "price", "quantity", "createdAt", "updatedAt"];
  const sortField = sort.startsWith("-") ? sort.slice(1) : sort;
  if (!allowedSortFields.includes(sortField)) {
    return res.status(400).json({
      message: `Invalid sort field. Allowed fields: ${allowedSortFields.join(", ")}`
    });
  }

  const sortOption = {};
  sortOption[sortField] = sort.startsWith("-") ? -1 : 1;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(sortOption)
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize),
    Product.countDocuments(filter)
  ]);

  res.status(200).json({
    total,
    page: pageNumber,
    totalPages: Math.ceil(total / pageSize),
    count: products.length,
    products
  });
});

// GET /api/products/:id - Get one product
exports.getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.status(200).json(product);
});

// PUT /api/products/:id - Update product details
exports.updateProduct = asyncHandler(async (req, res) => {
  const allowedFields = ["name", "sku", "category", "price", "quantity", "reorderLevel", "supplier"];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: "Provide at least one valid field to update" });
  }

  const product = await Product.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true
  });

  if (!product) return res.status(404).json({ message: "Product not found" });
  res.status(200).json(product);
});

// DELETE /api/products/:id - Delete product
exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });

  res.status(200).json({
    message: "Product deleted successfully",
    id: product._id
  });
});

// GET /api/products/low-stock - Low-stock report
exports.getLowStockProducts = asyncHandler(async (req, res) => {
  const lowStockItems = await Product.find({
    $expr: { $lte: ["$quantity", "$reorderLevel"] }
  }).sort({ quantity: 1 });

  res.status(200).json({
    count: lowStockItems.length,
    lowStockItems
  });
});

// GET /api/products/summary - Category-wise aggregation report
exports.getCategorySummary = asyncHandler(async (req, res) => {
  const summary = await Product.aggregate([
    {
      $group: {
        _id: "$category",
        totalItems: { $sum: 1 },
        totalQuantity: { $sum: "$quantity" },
        totalStockValue: { $sum: { $multiply: ["$price", "$quantity"] } },
        avgPrice: { $avg: "$price" }
      }
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        category: "$_id",
        totalItems: 1,
        totalQuantity: 1,
        totalStockValue: { $round: ["$totalStockValue", 2] },
        avgPrice: { $round: ["$avgPrice", 2] }
      }
    }
  ]);

  res.status(200).json({
    categories: summary.length,
    summary
  });
});

// PATCH /api/products/:id/stock - Increase/decrease stock safely
exports.adjustStock = asyncHandler(async (req, res) => {
  const change = Number(req.body.change);

  if (!Number.isInteger(change) || change === 0) {
    return res.status(400).json({
      message: "change must be a non-zero integer (positive to add, negative to sell)"
    });
  }

  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, quantity: { $gte: Math.max(0, -change) } },
    { $inc: { quantity: change } },
    { new: true, runValidators: true }
  );

  if (!product) {
    const exists = await Product.exists({ _id: req.params.id });
    if (!exists) return res.status(404).json({ message: "Product not found" });
    return res.status(400).json({ message: "Insufficient stock for this operation" });
  }

  res.status(200).json({
    message: "Stock updated successfully",
    product
  });
});

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}