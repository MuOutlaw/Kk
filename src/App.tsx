import { BrowserRouter, Route, Routes } from "react-router-dom";
import { DefaultProviders } from "./components/providers/default.tsx";
import AuthCallback from "./pages/auth/Callback.tsx";
import AppLayout from "./components/layout/AppLayout.tsx";
import HomePage from "./pages/home/page.tsx";
import LiveAuctionPage from "./pages/auction/page.tsx";
import ClassifiedsPage from "./pages/classifieds/page.tsx";
import AdDetailPage from "./pages/ad-detail/page.tsx";
import PostAdPage from "./pages/post-ad/page.tsx";
import AccountPage from "./pages/account/page.tsx";
import SellerPage from "./pages/seller/page.tsx";
import SavedPage from "./pages/saved/page.tsx";
import MessagesPage from "./pages/messages/page.tsx";
import GoLivePage from "./pages/live/go-live.tsx";
import OtpPage from "./pages/otp/page.tsx";
import AdminDashboardPage from "./pages/admin/page.tsx";
import SubscriptionsPage from "./pages/subscriptions/page.tsx";
import SearchPage from "./pages/search/page.tsx";
import EditAdPage from "./pages/edit-ad/page.tsx";
import VerifyPage from "./pages/verify/page.tsx";
import NotFound from "./pages/NotFound.tsx";
import LoginPage from "./pages/login/page.tsx";

export default function App() {
  return (
    <DefaultProviders>
      <BrowserRouter>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/auction/live" element={<LiveAuctionPage />} />
            <Route path="/classifieds" element={<ClassifiedsPage />} />
            <Route path="/ad/detail" element={<AdDetailPage />} />
            <Route path="/post-ad" element={<PostAdPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/seller/:id?" element={<SellerPage />} />
            <Route path="/saved" element={<SavedPage />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/edit-ad" element={<EditAdPage />} />
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/go-live" element={<GoLivePage />} />
            <Route path="/otp" element={<OtpPage />} />
            <Route path="/subscriptions" element={<SubscriptionsPage />} />
          </Route>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </DefaultProviders>
  );
}
