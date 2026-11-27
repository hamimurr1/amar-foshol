import { useState } from "react";
import { categories } from "../data/categories";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";

// Inner form component with its own local states keyed by product ID
function ProductFormContent({
  editingProduct,
  onClose,
  onSaveProduct,
  onAddProduct,
}) {
  const { t } = useLanguage();
  const { user } = useAuth();

  // Form input states initialized directly from props without useEffect setState cascading
  const [name, setName] = useState(editingProduct?.name || "");
  const [category, setCategory] = useState(
    editingProduct?.categoryId || editingProduct?.category || categories[0]?.id || "Vegetables"
  );
  const [price, setPrice] = useState(
    editingProduct?.price !== undefined ? String(editingProduct.price) : ""
  );
  const [marketPrice, setMarketPrice] = useState(
    editingProduct?.marketPrice !== undefined ? String(editingProduct.marketPrice) : ""
  );
  const [stock, setStock] = useState(
    editingProduct?.stockQuantity !== undefined
      ? String(editingProduct.stockQuantity)
      : editingProduct?.stock
      ? String(editingProduct.stock).replace(/[^0-9.]/g, "")
      : "50"
  );
  const [unit, setUnit] = useState(editingProduct?.unit || "kg");
  const [farmer, setFarmer] = useState(editingProduct?.farmer || user?.fullName || "");
  const [location, setLocation] = useState(editingProduct?.location || user?.district || "");
  const [description, setDescription] = useState(editingProduct?.description || "");
  const [image, setImage] = useState(editingProduct?.image || "");

  const [errorMessage, setErrorMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!name.trim()) {
      setErrorMessage(t("addProductModal.validation.name"));
      return;
    }
    if (!price || Number(price) <= 0) {
      setErrorMessage(t("addProductModal.validation.price"));
      return;
    }

    const numericPrice = Number(price);
    const numericMarketPrice = marketPrice ? Number(marketPrice) : Math.round(numericPrice * 1.25);
    const numericStock = Number(stock) >= 0 ? Number(stock) : 0;

    const payload = {
      name: name.trim(),
      category: category,
      categoryId: isNaN(Number(category)) ? category : Number(category),
      price: numericPrice,
      marketPrice: numericMarketPrice,
      stockQuantity: numericStock,
      unit: unit.trim() || "kg",
      stock: `${numericStock} ${unit.trim() || "kg"}`,
      farmer: farmer.trim() || user?.fullName || "Farmer",
      location: location.trim() || user?.district || "Bangladesh",
      rating: editingProduct?.rating || 5.0,
      isVerified: true,
      description: description.trim() || t("addProductModal.defaultDescription"),
      image:
        image.trim() ||
        editingProduct?.image ||
        "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80",
    };

    if (editingProduct) {
      payload.id = editingProduct.id;
    }

    setLoading(true);

    try {
      if (editingProduct && onSaveProduct) {
        await onSaveProduct(payload);
      } else if (onSaveProduct) {
        await onSaveProduct(payload);
      } else if (onAddProduct) {
        await onAddProduct(payload);
      }

      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
      }, 1000);
    } catch (err) {
      setErrorMessage(err.message || t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {isSuccess ? (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
          <span className="text-4xl">🌾</span>
          <h3 className="mt-2 text-lg font-bold text-green-900">
            {editingProduct
              ? t("farmerDashboard.productUpdatedSuccess") || "Product Updated Successfully!"
              : t("addProductModal.successTitle")}
          </h3>
          <p className="mt-1 text-sm text-green-700">
            {editingProduct
              ? t("farmerDashboard.productUpdatedDesc") || "Your listing updates are now visible in the marketplace."
              : t("addProductModal.successDesc")}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          {errorMessage && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              ⚠️ {errorMessage}
            </div>
          )}

          {/* Product Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700">
              {t("addProductModal.productName")}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("addProductModal.productNamePlaceholder")}
              className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
            />
          </div>

          {/* Category Dropdown */}
          <div>
            <label className="block text-xs font-bold text-slate-700">
              {t("addProductModal.selectCategory")}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {t(`categories.${cat.name}`, cat.name)}
                </option>
              ))}
            </select>
          </div>

          {/* Price & Reference Market Price */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                {t("addProductModal.farmersPrice")}
              </label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={t("addProductModal.farmersPricePlaceholder")}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                {t("addProductModal.marketReference")}
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={marketPrice}
                onChange={(e) => setMarketPrice(e.target.value)}
                placeholder={t("addProductModal.marketReferencePlaceholder")}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>
          </div>

          {/* Stock Quantity & Unit */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                {t("addProductModal.availableStock")}
              </label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder={t("addProductModal.stockPlaceholder")}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                {t("farmerDashboard.unit") || "Unit"}
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              >
                <option value="kg">kg (কেজি)</option>
                <option value="mon">mon (মণ)</option>
                <option value="ton">ton (টন)</option>
                <option value="liter">liter (লিটার)</option>
                <option value="piece">piece (পিস)</option>
                <option value="dozen">dozen (ডজন)</option>
                <option value="packet">packet (প্যাকেট)</option>
              </select>
            </div>
          </div>

          {/* Farmer Name & Location */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                {t("addProductModal.farmerName")}
              </label>
              <input
                type="text"
                required
                value={farmer}
                onChange={(e) => setFarmer(e.target.value)}
                placeholder={t("addProductModal.farmerNamePlaceholder")}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                {t("addProductModal.districtLocation")}
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={t("addProductModal.locationPlaceholder")}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700">
              {t("addProductModal.shortDescription")}
            </label>
            <textarea
              rows="2"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("addProductModal.descriptionPlaceholder")}
              className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
            />
          </div>

          {/* Image URL */}
          <div>
            <label className="block text-xs font-bold text-slate-700">
              {t("addProductModal.imageUrl")}
            </label>
            <input
              type="url"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder={t("addProductModal.imagePlaceholder")}
              className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 py-3 font-bold text-white shadow-md shadow-green-700/20 transition hover:bg-green-800 disabled:opacity-60"
            >
              {loading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              )}
              {loading
                ? t("common.loading") || "Saving..."
                : editingProduct
                ? t("farmerDashboard.saveChanges") || "Save Changes"
                : t("addProductModal.submitBtn")}
            </button>
          </div>
        </form>
      )}
    </>
  );
}

// AddProductModal container with backdrop blur and header
export default function AddProductModal({
  isOpen,
  onClose,
  onAddProduct,
  editingProduct = null,
  onSaveProduct = null,
}) {
  const { t } = useLanguage();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        {/* Close Button */}
        <button
          type="button"
          aria-label={t("productModal.closeAria")}
          onClick={onClose}
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
        >
          ✕
        </button>

        {/* Modal Header */}
        <div className="mb-6">
          <span className="inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">
            {t("addProductModal.portalBadge")}
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
            {editingProduct
              ? t("farmerDashboard.editProduct") || "Edit Product"
              : t("addProductModal.heading")}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {editingProduct
              ? t("farmerDashboard.editProductDesc") || "Update crop details, pricing, and available farm stock."
              : t("addProductModal.subheading")}
          </p>
        </div>

        {/* Inner form keyed by product id to reset naturally */}
        <ProductFormContent
          key={editingProduct?.id || "new"}
          editingProduct={editingProduct}
          onClose={onClose}
          onSaveProduct={onSaveProduct}
          onAddProduct={onAddProduct}
        />
      </div>
    </div>
  );
}
