# Inventory and Data Management System — Lab 3

A RESTful backend project built with **Node.js, Express.js, MongoDB, Mongoose and dotenv**.

## 1. Requirements

- Node.js (LTS version)
- MongoDB Community Server running locally, or a MongoDB Atlas connection string
- VS Code
- Postman (for API testing)

## 2. Open and run in VS Code

1. Extract `Inventory_Data_Management_System.zip`.
2. Open the extracted `Inventory_Data_Management_System` folder in VS Code.
3. Open Terminal → New Terminal.
4. Install packages:

   ```bash
   npm install
   ```

5. Create your environment file by copying `.env.example` and naming the copy `.env`.
6. Check the `MONGO_URI` value in `.env`. For local MongoDB, keep:

   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/inventory_management
   NODE_ENV=development
   ```

   If you use MongoDB Atlas, replace the URI with your own connection string.

7. Make sure MongoDB is running, then start the API:

   ```bash
   npm start
   ```

8. Open `http://localhost:5000` in your browser. You should see the API welcome response.

> The API server does not start if MongoDB is unreachable. Start MongoDB first or configure a valid Atlas URI.

## 3. API endpoints

Base URL: `http://localhost:5000/api/products`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/products` | Create a product |
| GET | `/api/products` | List products |
| GET | `/api/products/:id` | Get one product |
| PUT | `/api/products/:id` | Update product details |
| DELETE | `/api/products/:id` | Delete a product |
| GET | `/api/products/low-stock` | Low-stock report |
| GET | `/api/products/summary` | Category-wise aggregation |
| PATCH | `/api/products/:id/stock` | Increase/decrease stock |

## 4. Postman test examples

For POST requests choose **Body → raw → JSON**.

### Create a product

`POST http://localhost:5000/api/products`

```json
{
  "name": "Gel Pen Pack of 15",
  "sku": "STNY-PN-713",
  "category": "Stationery",
  "price": 120,
  "quantity": 48,
  "reorderLevel": 20,
  "supplier": "Cello Pens"
}
```

Use a different SKU for each product because SKU must be unique.

### Get all products

`GET http://localhost:5000/api/products`

### Filtering, searching, sorting and pagination

```text
GET http://localhost:5000/api/products?category=Stationery
GET http://localhost:5000/api/products?search=pen
GET http://localhost:5000/api/products?minPrice=50&maxPrice=500
GET http://localhost:5000/api/products?sort=price
GET http://localhost:5000/api/products?sort=-price
GET http://localhost:5000/api/products?page=1&limit=5
GET http://localhost:5000/api/products?category=Stationery&sort=-price&page=1&limit=5
```

`sort=-price` means highest price first. `sort=price` means lowest price first.

### Get one product

Copy the `_id` from the create/list response:

`GET http://localhost:5000/api/products/PRODUCT_ID`

### Update product

`PUT http://localhost:5000/api/products/PRODUCT_ID`

```json
{
  "price": 140,
  "quantity": 60
}
```

### Adjust stock

`PATCH http://localhost:5000/api/products/PRODUCT_ID/stock`

Add 10 units:

```json
{
  "change": 10
}
```

Sell 5 units:

```json
{
  "change": -5
}
```

The API prevents stock from becoming negative.

### Delete product

`DELETE http://localhost:5000/api/products/PRODUCT_ID`

### Low-stock report

`GET http://localhost:5000/api/products/low-stock`

A product is considered low stock when `quantity` is less than or equal to `reorderLevel`.

### Category-wise summary

`GET http://localhost:5000/api/products/summary`

The aggregation report returns item count, total quantity, total stock value and average price for each category.

## 5. Project structure

```text
Inventory_Data_Management_System/
├── src/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   └── productController.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   └── notFound.js
│   ├── models/
│   │   └── Product.js
│   ├── routes/
│   │   └── productRoutes.js
│   └── app.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## 6. Important notes

- Do not upload your real `.env` file or MongoDB password to GitHub.
- The database and collection are created by MongoDB/Mongoose when the first product is saved.
- Use the returned product `_id` when testing update, delete, stock adjustment and single-product routes.
- This is a backend API assignment; Postman is used to demonstrate the endpoints.

## 7. Concepts demonstrated

Mongoose schema design, field validation, MongoDB connection, RESTful CRUD, query parameters, filtering, sorting, pagination, aggregation pipeline, stock adjustment, middleware, centralized error handling and dotenv configuration.
