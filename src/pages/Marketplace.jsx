import { useState } from "react";
import { initialProducts } from "../data/products";
import { categories } from "../data/categories";
import ProductModal from "../components/ProductModal";
import AddProductModal from "../components/AddProductModal";

// AmarFoshol Agricultural Marketplace Page
export default function Marketplace() {
  // State for all products (initialized with demo products, can be updated by farmers)
  const [products, setProducts] = useState(initialProducts);

  // Search input state
  const [search, setSearch] = useState("");

  // Selected category filter state ("All" or specific category ID)
  const [category, setCategory] = useState("All");

  // Sorting state: "default", "low", "high"
  const [sort, setSort] = useState("default");

  // State to hold the product currently viewed in the ProductModal
  const [activeProduct, setActiveProduct] = useState(null);

  // State to toggle the Farmer Add Product modal
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);

  // Function to add a new farmer crop into the marketplace
  const handleAddProduct = (newProduct) => {
    setProducts((prev) => [newProduct, ...prev]);
    // Switch to the newly listed category so farmer immediately sees it
    setCategory(newProduct.category);
  };

  // Filter products by search query and category, then sort by price
  const filteredProducts = products
    .filter((product) => {
      // Check search across product name, farmer name, and location
      const query = search.toLowerCase();
      const matchesSearch =
        product.name.toLowerCase().includes(query) ||
        product.farmer.toLowerCase().includes(query) ||
        product.location.toLowerCase().includes(query);

      // Check category match
      const matchesCategory =
        category === "All" || product.category === category;

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sort === "low") return a.price - b.price;
      if (sort === "high") return b.price - a.price;
      // Default: show newest products (highest ID) first
      return b.id - a.id;
    });

  return (
    <main className="min-h-screen bg-[#f8faf7]">
      {/* Hero Banner with Search Bar */}
      <section className="bg-gradient-to-br from-green-800 to-green-600 px-5 py-14 text-white md:py-20">
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-green-100">
            Fresh from Bangladesh's Farms
          </p>

          <h1 className="max-w-2xl text-3xl font-extrabold leading-tight md:text-5xl">
            Discover Fresh Products at Fair Prices
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-green-50 md:text-base">
            Buy authentic agricultural produce directly from verified farmers nationwide.
            Compare prices, cut out unnecessary middlemen, and support rural growers.
          </p>

          {/* Search Bar */}
          <div className="mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by crop, farmer name, or district..."
              className="min-w-0 flex-1 rounded-xl border border-white/30 bg-white px-5 py-3.5 text-slate-800 outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-green-300/40"
            />

            <a
              href="#products"
              className="rounded-xl bg-white px-6 py-3.5 text-center font-bold text-green-800 shadow-md transition hover:bg-green-50 hover:shadow-lg"
            >
              Browse Products
            </a>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section
        id="products"
        className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16"
      >
        {/* Marketplace Section Header */}
        <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-green-700">
              Direct Agricultural Marketplace
            </p>
            <h2 className="text-2xl font-extrabold text-slate-900 md:text-3xl">
              All Available Crops & Products
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Showing authentic products from verified farmers across 9 agricultural categories.
            </p>
          </div>

          {/* Action Toolbar: Farmer Listing + Price Sort */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Farmer Add Product Trigger */}
            <button
              type="button"
              onClick={() => setIsAddProductOpen(true)}
              className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-green-700/20 transition hover:-translate-y-0.5 hover:bg-green-800"
            >
              + Farmer: List Crop
            </button>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="price-sort"
                className="text-xs font-medium text-slate-600 whitespace-nowrap"
              >
                Sort by:
              </label>
              <select
                id="price-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
              >
                <option value="default">Newest First</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* CATEGORY NAVIGATION SECTION (9 Categories + All Products) */}
        {/* ======================================================== */}
        <div className="mb-10">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">
              Browse by Agricultural Category:
            </h3>
            {category !== "All" && (
              <button
                type="button"
                onClick={() => setCategory("All")}
                className="text-xs font-semibold text-green-700 hover:underline"
              >
                Reset to All ({products.length})
              </button>
            )}
          </div>

          {/* Responsive Category Cards / Tabs */}
          <div className="flex flex-wrap gap-2.5">
            {/* "All Products" Card */}
            <button
              type="button"
              onClick={() => setCategory("All")}
              className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all duration-200 ${
                category === "All"
                  ? "bg-green-700 text-white shadow-md shadow-green-700/25 ring-2 ring-green-700"
                  : "border border-gray-200 bg-white text-slate-700 hover:border-green-300 hover:bg-green-50"
              }`}
            >
              <span>🌾</span>
              <span>All Products</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  category === "All"
                    ? "bg-green-800 text-green-100"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {products.length}
              </span>
            </button>

            {/* 9 Agricultural Category Cards */}
            {categories.map((cat) => {
              const count = products.filter((p) => p.category === cat.id).length;
              const isSelected = category === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all duration-200 ${
                    isSelected
                      ? "bg-green-700 text-white shadow-md shadow-green-700/25 ring-2 ring-green-700"
                      : "border border-gray-200 bg-white text-slate-700 hover:border-green-300 hover:bg-green-50"
                  }`}
                >
                  <span className="text-base">{cat.icon}</span>
                  <span>{cat.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] ${
                      isSelected
                        ? "bg-green-800 text-green-100"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Result Counter & Active Filters Display */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            Showing{" "}
            <span className="font-bold text-slate-800">
              {filteredProducts.length}
            </span>{" "}
            of <span className="font-bold">{products.length}</span> products
            {category !== "All" && (
              <span>
                {" "}in category <strong className="text-green-700">{category}</strong>
              </span>
            )}
            {search && (
              <span>
                {" "}matching "<strong>{search}</strong>"
              </span>
            )}
          </p>

          {(category !== "All" || search) && (
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setSearch("");
              }}
              className="font-semibold text-green-700 hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>

        {/* Product Cards Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => {
              const savings = Math.round(
                ((product.marketPrice - product.price) / product.marketPrice) * 100
              );

              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-green-100 hover:shadow-xl hover:shadow-green-900/5"
                >
                  {/* Product Image & Badges */}
                  <div className="relative h-56 overflow-hidden bg-green-50">
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Category Pill */}
                    <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-green-800 shadow-sm backdrop-blur-sm">
                      {product.category}
                    </span>

                    {/* Savings Badge */}
                    {savings > 0 && (
                      <span className="absolute right-4 top-4 rounded-full bg-green-700 px-3 py-1 text-xs font-bold text-white shadow-sm">
                        Save {savings}%
                      </span>
                    )}
                  </div>

                  {/* Card Content */}
                  <div className="flex flex-1 flex-col p-5">
                    {/* Title and Rating */}
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <h3 className="text-lg font-bold text-slate-900 line-clamp-1">
                        {product.name}
                      </h3>

                      <span className="shrink-0 text-sm font-semibold text-amber-500">
                        ★ {product.rating}
                      </span>
                    </div>

                    {/* Farmer Name & Verified Status */}
                    <div className="mb-2 flex items-center gap-2 text-sm text-slate-600">
                      <span>👨‍🌾</span>
                      <span className="font-medium text-slate-800">{product.farmer}</span>
                      <span className="text-xs font-semibold text-green-600">✓ Verified</span>
                    </div>

                    {/* Location */}
                    <p className="mb-3 text-xs text-slate-500">
                      📍 {product.location}
                    </p>

                    {/* Available Stock */}
                    {product.stock && (
                      <p className="mb-4 text-xs font-medium text-green-800">
                        📦 In Stock: <span className="font-bold">{product.stock}</span>
                      </p>
                    )}

                    {/* Pricing Comparison Box */}
                    <div className="mt-auto mb-5 rounded-xl bg-green-50/70 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-600">
                          Farmer's Price
                        </span>
                        <span className="text-xl font-extrabold text-green-800">
                          ৳{product.price}
                          <span className="text-xs font-normal text-slate-500">
                            /unit
                          </span>
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500">
                          Reference Market Price
                        </span>
                        <span className="text-slate-400 line-through">
                          ৳{product.marketPrice}/unit
                        </span>
                      </div>
                    </div>

                    {/* View Product Details Button */}
                    <button
                      type="button"
                      onClick={() => setActiveProduct(product)}
                      className="w-full rounded-xl bg-green-700 px-5 py-3 font-semibold text-white shadow-sm transition-all duration-300 hover:bg-green-800 hover:shadow-md hover:shadow-green-700/20"
                    >
                      View Details →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* Empty State when no products match filters */
          <div className="rounded-2xl border border-dashed border-green-200 bg-white px-5 py-16 text-center">
            <div className="mb-3 text-4xl">🔎</div>
            <h3 className="text-xl font-bold text-slate-800">
              No products found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              No products match your current search or category filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategory("All");
              }}
              className="mt-5 rounded-xl bg-green-700 px-5 py-3 font-semibold text-white transition hover:bg-green-800"
            >
              Reset Filters
            </button>
          </div>
        )}
      </section>

      {/* Product Details & Ordering Modal */}
      {activeProduct && (
        <ProductModal
          product={activeProduct}
          onClose={() => setActiveProduct(null)}
        />
      )}

      {/* Farmer Add Product Modal */}
      {isAddProductOpen && (
        <AddProductModal
          isOpen={isAddProductOpen}
          onClose={() => setIsAddProductOpen(false)}
          onAddProduct={handleAddProduct}
        />
      )}
    </main>
  );
}
