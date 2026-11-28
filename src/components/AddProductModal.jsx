import { useState, useRef } from "react";
import { categories } from "../data/categories";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { uploadProductImage, getImageUrl } from "../services/api";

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
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(editingProduct?.image ? getImageUrl(editingProduct.image) : "");
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (5 MB limit)
    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMessage(t("upload.errorSize") || "File size must not exceed 5 MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    // Validate file type (handling both MIME types and extension fallbacks for jpg/jpeg/png/webp)
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    const ext = file.name.split(".").pop()?.toLowerCase();
    const isAllowedExt = ["jpg", "jpeg", "png", "webp"].includes(ext);

    if (!allowedTypes.includes(file.type) && !isAllowedExt) {
      setErrorMessage(t("upload.errorType") || "Only JPG, PNG, and WEBP formats are supported.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setErrorMessage("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview("");
    setImage("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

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
      let finalImageUrl = image.trim();

      // If user selected a local file, upload it to the backend first
      if (imageFile) {
        const uploadResult = await uploadProductImage(imageFile);
        finalImageUrl = uploadResult.imageUrl;
        setImage(finalImageUrl);
      }

      payload.image =
        finalImageUrl ||
        editingProduct?.image ||
        "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80";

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

          {/* Image Upload Area */}
          <div>
            <label className="block text-xs font-bold text-slate-700">
              {t("addProductModal.productImage") || "Product Image"}
            </label>

            {imagePreview ? (
              <div className="mt-1.5 relative overflow-hidden rounded-2xl border border-stone-200 bg-stone-50 p-2.5">
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-stone-100">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white shadow-md transition hover:bg-red-700"
                    title={t("upload.removeImage") || "Remove Image"}
                  >
                    ✕
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                  <span className="truncate max-w-[200px] font-medium">
                    {imageFile ? imageFile.name : (image ? image.split("/").pop() : "Current Image")}
                  </span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="font-bold text-green-700 hover:text-green-800 hover:underline"
                  >
                    {t("upload.changeImage") || "Change Image"}
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50/60 p-5 text-center transition hover:border-green-500 hover:bg-green-50/30"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-700">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <p className="mt-2 text-xs font-bold text-slate-700">
                  {t("upload.chooseImage") || "Choose Image / Upload Photo"}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {t("upload.supportFormats") || "JPG, PNG, or WEBP (Max 5 MB)"}
                </p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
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
