import { useState } from "react";

// ProductModal shows detailed product information, available stock, and a simple ordering form
export default function ProductModal({ product, onClose }) {
  // State for order quantity in kg / units
  const [quantity, setQuantity] = useState(1);

  // States for buyer contact information
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");

  // State to track if the order was successfully placed
  const [orderPlaced, setOrderPlaced] = useState(false);

  // If no product is selected, do not render anything
  if (!product) return null;

  // Calculate total price based on selected quantity
  const totalPrice = product.price * quantity;

  // Handle placing a demo order
  const handleOrderSubmit = (e) => {
    e.preventDefault();
    if (!buyerName || !buyerPhone) {
      alert("Please provide your name and phone number so the farmer can contact you.");
      return;
    }
    setOrderPlaced(true);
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

        {/* Modal Header with Category Badge */}
        <div className="mb-4">
          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">
            {product.category}
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
            {product.name}
          </h2>
        </div>

        {/* Product Image */}
        <div className="relative mb-5 h-52 overflow-hidden rounded-2xl bg-green-50">
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Farmer & Location Info */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-green-100 bg-green-50/60 p-4 text-sm">
          <div>
            <p className="font-semibold text-slate-800">
              👨‍🌾 Farmer: <span className="text-green-800">{product.farmer}</span>
            </p>
            <p className="mt-1 text-slate-600">
              📍 Location: {product.location}
            </p>
          </div>
          <div className="text-right">
            <span className="font-bold text-amber-500">★ {product.rating}</span>
            <p className="mt-1 text-xs font-semibold text-green-700">✓ Verified Seller</p>
          </div>
        </div>

        {/* Product Description */}
        {product.description && (
          <p className="mb-4 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-600">
            {product.description}
          </p>
        )}

        {/* Pricing Breakdown & Available Stock */}
        <div className="mb-6 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-center">
          <div>
            <p className="text-xs text-slate-500">Farmer Direct Price</p>
            <p className="mt-1 text-xl font-extrabold text-green-700">
              ৳{product.price} <span className="text-xs font-normal">/unit</span>
            </p>
          </div>
          <div className="border-l border-slate-200">
            <p className="text-xs text-slate-500">Market Reference</p>
            <p className="mt-1 text-xl font-bold text-slate-400 line-through">
              ৳{product.marketPrice} <span className="text-xs font-normal">/unit</span>
            </p>
          </div>
        </div>

        {/* Stock Availability Indicator */}
        {product.stock && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-xs font-semibold text-green-900">
            <span>📦 In Stock from Farm:</span>
            <span className="font-bold text-green-800">{product.stock}</span>
          </div>
        )}

        {/* If Order Placed: Success Message */}
        {orderPlaced ? (
          <div className="rounded-2xl border border-green-200 bg-green-50 p-5 text-center">
            <span className="text-4xl">🎉</span>
            <h3 className="mt-2 text-lg font-bold text-green-900">
              Order Request Sent!
            </h3>
            <p className="mt-2 text-sm text-green-800">
              Thank you, <span className="font-bold">{buyerName}</span>! Your request for{" "}
              <span className="font-bold">{quantity} unit(s)</span> of {product.name} (Total: ৳{totalPrice}) has been sent to farmer{" "}
              <span className="font-bold">{product.farmer}</span>.
            </p>
            <p className="mt-2 text-xs text-slate-600">
              The farmer will contact you at <strong>{buyerPhone}</strong> to confirm delivery.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-xl bg-green-700 px-5 py-3 font-semibold text-white transition hover:bg-green-800"
            >
              Back to Marketplace
            </button>
          </div>
        ) : (
          /* Order Placement Form */
          <form onSubmit={handleOrderSubmit} className="space-y-4">
            {/* Quantity Selector */}
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Quantity to Order
              </label>
              <div className="mt-1.5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => (prev > 1 ? prev - 1 : 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-slate-50 font-bold text-slate-700 hover:bg-slate-100"
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 1;
                    setQuantity(val > 0 ? val : 1);
                  }}
                  className="h-10 w-24 rounded-xl border border-gray-200 text-center font-bold text-slate-800 outline-none focus:border-green-500"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => prev + 1)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-slate-50 font-bold text-slate-700 hover:bg-slate-100"
                >
                  +
                </button>
                <div className="ml-auto text-right">
                  <span className="text-xs text-slate-500">Total Price:</span>
                  <p className="text-lg font-extrabold text-green-800">৳{totalPrice}</p>
                </div>
              </div>
            </div>

            {/* Buyer Name */}
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Your Name
              </label>
              <input
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="e.g. Tanvir Ahmed"
                className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>

            {/* Buyer Phone */}
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Phone Number (for Farmer contact)
              </label>
              <input
                type="tel"
                required
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="e.g. 01700000000"
                className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>

            {/* Delivery Location */}
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                Delivery Address
              </label>
              <input
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="e.g. Dhanmondi, Dhaka"
                className="mt-1 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="mt-2 w-full rounded-xl bg-green-700 py-3.5 font-bold text-white shadow-md shadow-green-700/20 transition hover:bg-green-800"
            >
              Order Directly from Farmer →
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
