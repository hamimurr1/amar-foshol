import { useState } from "react";
import { categories } from "../data/categories";

// AddProductModal allows farmers to list new crops directly into the marketplace
export default function AddProductModal({ isOpen, onClose, onAddProduct }) {
  // Form input states
  const [name, setName] = useState("");
  // Category dropdown state initialized with the first category from shared categories.js
  const [category, setCategory] = useState(categories[0]?.id || "Vegetables");
  const [price, setPrice] = useState("");
  const [marketPrice, setMarketPrice] = useState("");
  const [stock, setStock] = useState("");
  const [farmer, setFarmer] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");

  // Validation error state
  const [errorMessage, setErrorMessage] = useState("");
  // Success state after listing
  const [isSuccess, setIsSuccess] = useState(false);

  // If modal is not open, do not render
  if (!isOpen) return null;

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage("");

    // Basic required fields validation
    if (!name.trim()) {
      setErrorMessage("Please enter the product or crop name.");
      return;
    }
    if (!price || Number(price) <= 0) {
      setErrorMessage("Please enter a valid farmer's price.");
      return;
    }
    if (!farmer.trim()) {
      setErrorMessage("Please enter the farmer's name.");
      return;
    }
    if (!location.trim()) {
      setErrorMessage("Please enter the farm location or district.");
      return;
    }

    // Construct the new product object
    const newProduct = {
      id: Date.now(), // Unique ID using timestamp
      name: name.trim(),
      category: category,
      price: Number(price),
      marketPrice: marketPrice ? Number(marketPrice) : Math.round(Number(price) * 1.25),
      farmer: farmer.trim(),
      location: location.trim(),
      rating: 5.0,
      isVerified: true,
      stock: stock.trim() || "50 kg",
      description: description.trim() || "Fresh harvest listed directly by farmer.",
      // Fallback clean agricultural image if none provided
      image:
        image.trim() ||
        "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80",
    };

    // Pass new product back to parent Marketplace component
    onAddProduct(newProduct);
    setIsSuccess(true);

    // Reset and close after a short friendly delay
    setTimeout(() => {
      setIsSuccess(false);
      setName("");
      setPrice("");
      setMarketPrice("");
      setStock("");
      setFarmer("");
      setLocation("");
      setDescription("");
      setImage("");
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
        >
          ✕
        </button>

        {/* Modal Header */}
        <div className="mb-6">
          <span className="inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">
            👨‍🌾 Farmer Listing Portal
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
            List a New Crop or Product
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Reach buyers across Bangladesh directly with zero middleman fees.
          </p>
        </div>

        {/* Success Confirmation */}
        {isSuccess ? (
          <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
            <span className="text-4xl">🌾</span>
            <h3 className="mt-2 text-lg font-bold text-green-900">
              Crop Listed Successfully!
            </h3>
            <p className="mt-1 text-sm text-green-700">
              Your product has been added to the AmarFoshol Marketplace.
            </p>
          </div>
        ) : (
          /* Farmer Listing Form */
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            {/* Error Message */}
            {errorMessage && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                ⚠️ {errorMessage}
              </div>
            )}

            {/* Product Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Product / Crop Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Organic Carrots"
                className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>

            {/* Category Dropdown (Shared from categories.js) */}
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Select Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Price & Reference Market Price */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Farmer's Price (৳) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="e.g. 45"
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Market Reference (৳)
                </label>
                <input
                  type="number"
                  min="1"
                  value={marketPrice}
                  onChange={(e) => setMarketPrice(e.target.value)}
                  placeholder="e.g. 55"
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>
            </div>

            {/* Stock & Unit */}
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Available Stock Quantity
              </label>
              <input
                type="text"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="e.g. 250 kg or 80 dozen"
                className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>

            {/* Farmer Name & Location */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Farmer Name *
                </label>
                <input
                  type="text"
                  required
                  value={farmer}
                  onChange={(e) => setFarmer(e.target.value)}
                  placeholder="e.g. Rafiqul Islam"
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  District / Location *
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Bogura"
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Short Description
              </label>
              <textarea
                rows="2"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mention crop quality, harvest date or farming method..."
                className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>

            {/* Image URL (Optional) */}
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Image URL (Optional)
              </label>
              <input
                type="url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="Paste an image URL or leave blank for default"
                className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                className="w-full rounded-xl bg-green-700 py-3 font-bold text-white shadow-md shadow-green-700/20 transition hover:bg-green-800"
              >
                + Add Crop to Marketplace
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
