import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import Home from "./pages/Home";
import Marketplace from "./pages/Marketplace";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";

// Root App component managing overall routing and shared layouts
export default function App() {
  return (
    <BrowserRouter>
      {/* ScrollToTop ensures pages start from the top when navigating */}
      <ScrollToTop />

      {/* Persistent Navigation Bar */}
      <Navbar />

      {/* Main Page Routes */}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/marketplace" element={<Marketplace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        {/* Wildcard * route catches any unmatched URLs and displays 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>

      {/* Persistent Footer */}
      <Footer />
    </BrowserRouter>
  );
}
