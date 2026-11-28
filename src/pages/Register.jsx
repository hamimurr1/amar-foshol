import { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { uploadProfileImage } from "../services/api";

// Complete Register page for AmarFoshol with real backend authentication
export default function Register() {
  const { t } = useLanguage();
  const { register } = useAuth();
  const navigate = useNavigate();

  // Form input states
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [district, setDistrict] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Role selection state: either "farmer" or "buyer"
  const [role, setRole] = useState("farmer");

  // Profile photo state
  const [profilePhotoFile, setProfilePhotoFile] = useState(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState("");
  const fileInputRef = useRef(null);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (5 MB)
    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMessage(t("upload.errorSize") || "File size must not exceed 5 MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    // Validate type (handling MIME types and extension fallbacks for jpg/jpeg/png/webp)
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    const ext = file.name.split(".").pop()?.toLowerCase();
    const isAllowedExt = ["jpg", "jpeg", "png", "webp"].includes(ext);

    if (!allowed.includes(file.type) && !isAllowedExt) {
      setErrorMessage(t("upload.errorType") || "Only JPG, PNG, and WEBP formats are supported.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setErrorMessage("");
    setProfilePhotoFile(file);
    setProfilePhotoPreview(URL.createObjectURL(file));
  };

  const handleRemovePhoto = () => {
    setProfilePhotoFile(null);
    setProfilePhotoPreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Show / Hide password toggle state
  const [showPassword, setShowPassword] = useState(false);

  // Loading and error states
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Successful registration state
  const [registeredUser, setRegisteredUser] = useState(null);

  // Form submit handler with validation and backend API call
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    // 1. Required fields validation
    if (!fullName.trim()) {
      setErrorMessage(t("register.validation.fullNameRequired"));
      return;
    }
    if (!phone.trim()) {
      setErrorMessage(t("register.validation.phoneRequired"));
      return;
    }
    if (!email.trim()) {
      setErrorMessage(t("register.validation.emailRequired"));
      return;
    }

    // 2. Password length check
    if (!password) {
      setErrorMessage(t("register.validation.passwordRequired"));
      return;
    }
    if (password.length < 6) {
      setErrorMessage(t("register.validation.passwordLength"));
      return;
    }

    // 3. Password matching check
    if (password !== confirmPassword) {
      setErrorMessage(t("register.validation.passwordMismatch"));
      return;
    }

    setLoading(true);

    try {
      let uploadedProfilePath = null;
      if (profilePhotoFile) {
        const uploadRes = await uploadProfileImage(profilePhotoFile);
        uploadedProfilePath = uploadRes.profileImage || uploadRes.imageUrl;
      }

      const user = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        district: district.trim(),
        profileImage: uploadedProfilePath,
        password,
        confirmPassword,
        role,
      });

      setRegisteredUser(user);
    } catch (err) {
      setErrorMessage(err.message || t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[85vh] bg-[#f8faf7] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-lg">
        {/* Brand Header */}
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <span className="text-4xl">🌿</span>
            <span className="text-2xl font-extrabold tracking-tight text-slate-900">
              {t("common.brandName")}
              <span className="text-green-600">{t("common.brandHighlight")}</span>
            </span>
          </Link>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {t("register.heading")}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {t("register.subheading")}
          </p>
        </div>

        {/* Card Container */}
        <div className="mt-8 rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-green-900/5 sm:p-8">
          {/* If registration is successful, show confirmation box */}
          {registeredUser ? (
            <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
              <span className="text-5xl">🎉</span>
              <h2 className="mt-3 text-xl font-bold text-green-900">
                {t("register.successTitle") || "Account Created Successfully!"}
              </h2>
              <p className="mt-2 text-sm text-green-800">
                {t("register.welcomePrefix")}{" "}
                <strong className="font-semibold">{registeredUser.full_name || fullName}</strong>!{" "}
                {t("register.registeredAs")}{" "}
                <span className="rounded-full bg-green-200 px-2.5 py-0.5 font-bold uppercase text-xs text-green-900">
                  {registeredUser.role === "farmer"
                    ? t("register.roles.farmer")
                    : t("register.roles.buyer")}
                </span>
                {registeredUser.district ? ` (${registeredUser.district})` : ""}.
              </p>

              <div className="mt-6 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/marketplace")}
                  className="rounded-xl bg-green-700 py-3 font-semibold text-white shadow-md transition hover:bg-green-800"
                >
                  {t("marketplace.title")} →
                </button>
                <Link
                  to="/"
                  className="rounded-xl border border-gray-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  {t("navbar.home")}
                </Link>
              </div>
            </div>
          ) : (
            /* Registration Form */
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Error Alert */}
              {errorMessage && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
                  ⚠️ {errorMessage}
                </div>
              )}

              {/* Role Selection: Farmer or Buyer */}
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  {t("register.joinAs")}
                </label>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  {/* Farmer Option */}
                  <button
                    type="button"
                    onClick={() => setRole("farmer")}
                    className={`flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all ${
                      role === "farmer"
                        ? "border-green-600 bg-green-50 text-green-900 shadow-sm ring-2 ring-green-600/30"
                        : "border-gray-200 text-slate-600 hover:border-green-200 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-3xl">👨‍🌾</span>
                    <span className="mt-1 text-sm font-bold">
                      {t("register.roles.farmer")}
                    </span>
                    <span className="text-xs text-slate-500">
                      {t("register.roles.farmerDesc")}
                    </span>
                  </button>

                  {/* Buyer Option */}
                  <button
                    type="button"
                    onClick={() => setRole("buyer")}
                    className={`flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all ${
                      role === "buyer"
                        ? "border-green-600 bg-green-50 text-green-900 shadow-sm ring-2 ring-green-600/30"
                        : "border-gray-200 text-slate-600 hover:border-green-200 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-3xl">🛒</span>
                    <span className="mt-1 text-sm font-bold">
                      {t("register.roles.buyer")}
                    </span>
                    <span className="text-xs text-slate-500">
                      {t("register.roles.buyerDesc")}
                    </span>
                  </button>
                </div>
              </div>

              {/* Optional Profile Photo Upload */}
              <div className="rounded-2xl border border-stone-200/80 bg-stone-50/50 p-4">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">
                    {t("register.profilePhoto") || "Profile Photo (Optional)"}
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {t("register.profilePhotoOptional") || "Optional"}
                  </span>
                </div>

                {profilePhotoPreview ? (
                  <div className="mt-3 flex items-center gap-4">
                    <div className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-green-600 bg-white shadow-sm">
                      <img
                        src={profilePhotoPreview}
                        alt="Profile Preview"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-col gap-1 text-xs">
                      <span className="max-w-[180px] truncate font-semibold text-slate-800">
                        {profilePhotoFile?.name}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="font-bold text-green-700 hover:underline"
                        >
                          {t("upload.changeImage") || "Change"}
                        </button>
                        <span className="text-slate-300">•</span>
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          className="font-bold text-red-600 hover:underline"
                        >
                          {t("upload.removeImage") || "Remove"}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-stone-300 bg-white p-3 transition hover:border-green-500 hover:bg-green-50/20"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-500">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold text-slate-800">
                        {t("register.chooseProfilePhoto") || "Choose Profile Photo"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {t("upload.supportFormats") || "JPG, PNG, or WEBP (Max 5 MB)"}
                      </p>
                    </div>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </div>

              {/* Full Name */}
              <div>
                <label
                  htmlFor="fullName"
                  className="block text-sm font-semibold text-slate-700"
                >
                  {t("register.fullName")}
                </label>
                <input
                  id="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t("register.fullNamePlaceholder")}
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>

              {/* Phone Number */}
              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-semibold text-slate-700"
                >
                  {t("register.phoneNumber")}
                </label>
                <input
                  id="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t("register.phonePlaceholder")}
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-semibold text-slate-700"
                >
                  {t("register.email")}
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("register.emailPlaceholder")}
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>

              {/* District / Location */}
              <div>
                <label
                  htmlFor="district"
                  className="block text-sm font-semibold text-slate-700"
                >
                  {t("register.district")}
                </label>
                <input
                  id="district"
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder={t("register.districtPlaceholder")}
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="register-password"
                  className="block text-sm font-semibold text-slate-700"
                >
                  {t("register.password")}
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t("register.passwordPlaceholder")}
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 pr-20 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  >
                    {showPassword
                      ? t("register.hidePassword")
                      : t("register.showPassword")}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-semibold text-slate-700"
                >
                  {t("register.confirmPassword")}
                </label>
                <input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t("register.confirmPasswordPlaceholder")}
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 py-3.5 font-bold text-white shadow-md shadow-green-700/20 transition hover:bg-green-800 disabled:opacity-60"
              >
                {loading && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                )}
                {loading
                  ? t("register.registeringBtn")
                  : t("register.completeRegistrationBtn")}
              </button>
            </form>
          )}

          {/* Bottom link to Login */}
          <div className="mt-6 border-t border-gray-100 pt-5 text-center text-sm text-slate-600">
            {t("register.alreadyHaveAccount")}{" "}
            <Link
              to="/login"
              className="font-bold text-green-700 hover:text-green-800 hover:underline"
            >
              {t("register.signInHere")}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
