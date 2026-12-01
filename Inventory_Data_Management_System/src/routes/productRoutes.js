const express = require("express");
const router = express.Router();
const productController = require("../controllers/productController");

// Keep report routes before /:id to avoid treating their names as IDs.
router.get("/low-stock", productController.getLowStockProducts);
router.get("/summary", productController.getCategorySummary);

router.route("/")
  .post(productController.createProduct)
  .get(productController.getProducts);

router.route("/:id")
  .get(productController.getProductById)
  .put(productController.updateProduct)
  .delete(productController.deleteProduct);

router.patch("/:id/stock", productController.adjustStock);

module.exports = router;