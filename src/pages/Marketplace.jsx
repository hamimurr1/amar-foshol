import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import ProductModal from "../components/ProductModal";
import AddProductModal from "../components/AddProductModal";
import { useLanguage } from "../context/LanguageContext";
import { useCart } from "../context/CartContext";
import { fetchCategories, fetchProducts, getImageUrl } from "../services/api";

// AmarFoshol Agricultural Marketplace Page (Powered by Real MySQL Backend)
export default function Marketplace() {
  const { t, formatNumber, formatPrice } = useLanguage();
  const { addToCart, cartToast } = useCart();
  const [justAddedId, setJustAddedId] = useState(null);

  // State for products and categories loaded from MySQL API
  const [products, setProducts] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);

  // Loading and Error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Trigger state for retries
  const [reloadIndex, setReloadIndex] = useState(0);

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

  // Load categories and initial products from MySQL
  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        const [cats, prodsData] = await Promise.all([
          fetchCategories(),
          fetchProducts({ category: "All", search: "", sort: "default" }),
        ]);
        if (!isCancelled) {
          setCategoriesList(cats);
          setProducts(prodsData.products || []);
          setError(null);
          setLoading(false);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error("Error loading marketplace data from API:", err);
          setError(err.message || t("marketplace.errorDesc"));
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      isCancelled = true;
    };
  }, [reloadIndex, t]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadIndex((prev) => prev + 1);
  };

  // Function to add a new farmer crop into the marketplace (local state update until Farmer Write API phase)
  const handleAddProduct = (newProduct) => {
    setProducts((prev) => [newProduct, ...prev]);
    // Switch to the newly listed category so farmer immediately sees it
    setCategory(newProduct.category);
  };

  // Filter products by search query and category, then sort by price
  const filteredProducts = products
    .filter((product) => {
      if (!product) return false;

      // Safe string conversion for all searchable fields to prevent null crashes
      const name = String(product.name || "").toLowerCase();
      const description = String(product.description || "").toLowerCase();
      const farmer = String(product.farmer || "").toLowerCase();
      const location = String(product.location || product.district || "").toLowerCase();
      const categoryName = String(product.category || "").toLowerCase();

      // Normalize search query
      const query = String(search || "").trim().toLowerCase();

      let matchesSearch = true;
      if (query !== "") {
        // Direct match against any field (name, description, farmer, location, category)
        const directMatch =
          name.includes(query) ||
          description.includes(query) ||
          farmer.includes(query) ||
          location.includes(query) ||
          categoryName.includes(query);

        if (directMatch) {
          matchesSearch = true;
        } else {
          // Multi-word search: every word must appear across product metadata
          const words = query.split(/\s+/).filter(Boolean);
          matchesSearch =
            words.length > 0 &&
            words.every(
              (word) =>
                name.includes(word) ||
                description.includes(word) ||
                farmer.includes(word) ||
                location.includes(word) ||
                categoryName.includes(word)
            );
        }
      }

      // Check category match (keeps original category names/IDs intact, null-safe)
      const matchesCategory =
        category === "All" ||
        categoryName === String(category || "").toLowerCase() ||
        String(product.categoryId || "") === String(category || "") ||
        String(product.category_id || "") === String(category || "");

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      const priceA = Number(a?.price) || 0;
      const priceB = Number(b?.price) || 0;
      if (sort === "low") return priceA - priceB;
      if (sort === "high") return priceB - priceA;
      // Default: show newest products (highest ID) first
      const idA = Number(a?.id) || 0;
      const idB = Number(b?.id) || 0;
      return idB - idA;
    });

  // Get active category localized label
  const activeCategoryLabel =
    category === "All" ? t("marketplace.allProducts") : t(`categories.${category}`, category);

  return (
    <main className="min-h-screen bg-[#f8faf7]">
      {/* Hero Banner with Search Bar */}
      <section className="bg-gradient-to-br from-green-800 to-green-600 px-5 py-14 text-white md:py-20">
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-green-100">
            {t("marketplace.bannerTag")}
          </p>

          <h1 className="max-w-2xl text-3xl font-extrabold leading-tight md:text-5xl">
            {t("marketplace.bannerHeading")}
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-green-50 md:text-base">
            {t("marketplace.bannerDesc")}
          </p>

          {/* Search Bar */}
          <div className="mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("marketplace.searchPlaceholder")}
              className="min-w-0 flex-1 rounded-xl border border-white/30 bg-white px-5 py-3.5 text-slate-800 outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-green-300/40"
            />

            <a
              href="#products"
              className="rounded-xl bg-white px-6 py-3.5 text-center font-bold text-green-800 shadow-md transition hover:bg-green-50 hover:shadow-lg"
            >
              {t("marketplace.browseProductsBtn")}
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
              {t("marketplace.sectionTag")}
            </p>
            <h2 className="text-2xl font-extrabold text-slate-900 md:text-3xl">
              {t("marketplace.sectionHeading")}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {t("marketplace.sectionSubheading")}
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
              {t("marketplace.listCropBtn")}
            </button>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="price-sort"
                className="text-xs font-medium text-slate-600 whitespace-nowrap"
              >
                {t("marketplace.sortBy")}
              </label>
              <select
                id="price-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
              >
                <option value="default">{t("marketplace.sortOptions.default")}</option>
                <option value="low">{t("marketplace.sortOptions.low")}</option>
                <option value="high">{t("marketplace.sortOptions.high")}</option>
              </select>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* CATEGORY NAVIGATION SECTION (Fetched from MySQL Database) */}
        {/* ======================================================== */}
        <div className="mb-10">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">
              {t("marketplace.browseByCategory")}
            </h3>
            {category !== "All" && (
              <button
                type="button"
                onClick={() => setCategory("All")}
                className="text-xs font-semibold text-green-700 hover:underline"
              >
                {t("marketplace.resetToAll")} ({formatNumber(products.length)})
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
              <span>{t("marketplace.allProducts")}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  category === "All"
                    ? "bg-green-800 text-green-100"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {formatNumber(products.length)}
              </span>
            </button>

            {/* MySQL Category Cards */}
            {categoriesList.map((cat) => {
              const count = products.filter(
                (p) =>
                  String(p?.category || "").toLowerCase() === String(cat?.name || "").toLowerCase() ||
                  String(p?.categoryId || p?.category_id || "") === String(cat?.id || "")
              ).length;
              const isSelected =
                String(category || "").toLowerCase() === String(cat?.name || "").toLowerCase() ||
                String(category || "") === String(cat?.id || "");
              const catName = t(`categories.${cat.name}`, cat.name);

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.name)}
                  className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all duration-200 ${
                    isSelected
                      ? "bg-green-700 text-white shadow-md shadow-green-700/25 ring-2 ring-green-700"
                      : "border border-gray-200 bg-white text-slate-700 hover:border-green-300 hover:bg-green-50"
                  }`}
                >
                  <span className="text-base">{cat.icon}</span>
                  <span>{catName}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] ${
                      isSelected
                        ? "bg-green-800 text-green-100"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {formatNumber(count)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Result Counter & Active Filters Display */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            {t("marketplace.showing")}{" "}
            <span className="font-bold text-slate-800">
              {formatNumber(filteredProducts.length)}
            </span>{" "}
            {t("marketplace.of")}{" "}
            <span className="font-bold">{formatNumber(products.length)}</span>{" "}
            {t("marketplace.productsCountLabel")}
            {category !== "All" && (
              <span>
                {" "}{t("marketplace.inCategory")}{" "}
                <strong className="text-green-700">{activeCategoryLabel}</strong>
              </span>
            )}
            {search && (
              <span>
                {" "}{t("marketplace.matching")}{" "}
                "<strong>{search}</strong>"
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
              {t("marketplace.clearAllFilters")}
            </button>
          )}
        </div>

        {/* LOADING STATE */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <span className="loading loading-spinner loading-lg text-green-700"></span>
            <p className="mt-4 text-sm font-semibold text-slate-600">
              {t("marketplace.loadingProducts")}
            </p>
          </div>
        )}

        {/* ERROR STATE */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
            <span className="text-4xl">⚠️</span>
            <h3 className="mt-3 text-lg font-bold text-red-900">
              {t("marketplace.errorTitle")}
            </h3>
            <p className="mt-2 text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-5 rounded-xl bg-red-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-800"
            >
              {t("common.retry")}
            </button>
          </div>
        )}

        {/* Product Cards Grid */}
        {!loading && !error && filteredProducts.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => {
              const savings =
                product.marketPrice > product.price
                  ? Math.round(((product.marketPrice - product.price) / product.marketPrice) * 100)
                  : 0;
              const productCategoryLabel = t(`categories.${product.category}`, product.category);

              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-green-100 hover:shadow-xl hover:shadow-green-900/5"
                >
                  {/* Product Image & Badges */}
                  <div className="relative h-56 overflow-hidden bg-green-50">
                    <img
                      src={getImageUrl(product.image, "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80")}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Category Pill */}
                    <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-green-800 shadow-sm backdrop-blur-sm">
                      {productCategoryLabel}
                    </span>

                    {/* Savings Badge */}
                    {savings > 0 && (
                      <span className="absolute right-4 top-4 rounded-full bg-green-700 px-3 py-1 text-xs font-bold text-white shadow-sm">
                        {t("common.save")} {formatNumber(savings)}%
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
                        ★ {formatNumber(product.rating)}
                      </span>
                    </div>

                    {/* Farmer Name & Verified Status */}
                    <div className="mb-2 flex items-center gap-2 text-sm text-slate-600">
                      <span>👨‍🌾</span>
                      <span className="font-medium text-slate-800">{product.farmer}</span>
                      {product.isVerified && (
                        <span className="text-xs font-semibold text-green-600">
                          ✓ {t("common.verified")}
                        </span>
                      )}
                    </div>

                    {/* Location */}
                    {product.location ? (
                      <p className="mb-3 text-xs text-slate-500">
                        📍 {product.location}
                      </p>
                    ) : null}

                    {/* Available Stock */}
                    {product.stock && (
                      <p className="mb-4 text-xs font-medium text-green-800">
                        📦 {t("common.stock")}: <span className="font-bold">{product.stock}</span>
                      </p>
                    )}

                    {/* Pricing Comparison Box */}
                    <div className="mt-auto mb-5 rounded-xl bg-green-50/70 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-600">
                          {t("marketplace.farmersPrice")}
                        </span>
                        <span className="text-xl font-extrabold text-green-800">
                          {formatPrice(product.price)}
                          <span className="text-xs font-normal text-slate-500">
                            {t("common.perUnit")}
                          </span>
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500">
                          {t("marketplace.referenceMarketPrice")}
                        </span>
                        <span className="text-slate-400 line-through">
                          {formatPrice(product.marketPrice)}{t("common.perUnit")}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons: Add to Cart & View Details */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const res = addToCart(product, 1);
                          if (res.success) {
                            setJustAddedId(product.id);
                            setTimeout(() => setJustAddedId(null), 1500);
                          }
                        }}
                        disabled={product.stock <= 0}
                        className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-bold transition-all shadow-sm ${
                          product.stock <= 0
                            ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                            : justAddedId === product.id
                            ? "bg-emerald-600 text-white"
                            : "bg-[#41644A] text-white hover:bg-[#34523b] hover:shadow-md"
                        }`}
                      >
                        {justAddedId === product.id ? (
                          <>
                            <span>✓</span>
                            <span>{t("cart.added") || "Added"}</span>
                          </>
                        ) : product.stock <= 0 ? (
                          <span>{t("common.outOfStock") || "Out of Stock"}</span>
                        ) : (
                          <>
                            <span>🛒</span>
                            <span>{t("marketplace.addToCart") || "Add to Cart"}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveProduct(product)}
                        className="rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-xs font-bold text-slate-700 transition hover:border-green-300 hover:bg-green-50"
                        title={t("marketplace.viewDetails")}
                      >
                        👁️
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Empty State when no products match filters */}
        {!loading && !error && filteredProducts.length === 0 && (
          <div className="rounded-2xl border border-dashed border-green-200 bg-white px-5 py-16 text-center">
            <div className="mb-3 text-4xl">🔎</div>
            <h3 className="text-xl font-bold text-slate-800">
              {t("marketplace.noProductsTitle")}
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {t("marketplace.noProductsDesc")}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategory("All");
              }}
              className="mt-5 rounded-xl bg-green-700 px-5 py-3 font-semibold text-white transition hover:bg-green-800"
            >
              {t("marketplace.resetFiltersBtn")}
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

      {/* Floating Cart Toast Feedback */}
      {cartToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-4 rounded-2xl bg-slate-900 px-5 py-4 text-white shadow-2xl animate-fade-in">
          <span className="text-2xl">🧺</span>
          <div className="text-xs">
            <p className="font-bold text-emerald-400">{t("cart.itemAddedToast") || "Added to Cart"}</p>
            <p className="text-slate-200">{cartToast.quantity} {cartToast.unit} {cartToast.name}</p>
          </div>
          <Link
            to="/cart"
            className="rounded-xl bg-green-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-green-500 transition"
          >
            {t("cart.viewCartBtn") || "View Cart"} →
          </Link>
        </div>
      )}
    </main>
  );
}
