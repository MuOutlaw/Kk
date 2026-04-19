import { BrowserRouter, Route, Routes } from "react-router-dom";
import { useEffect } from "react";
import { toast } from "sonner";
import { DefaultProviders } from "./components/providers/default.tsx";
import AuthCallback from "./pages/auth/Callback.tsx";
import AppLayout from "./components/layout/AppLayout.tsx";
import HomePage from "./pages/home/page.tsx";
import LiveAuctionPage from "./pages/auction/page.tsx";
import NotFound from "./pages/NotFound.tsx";

export default function App() {
  return (
    <DefaultProviders>
      <BrowserRouter>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/auction/live" element={<LiveAuctionPage />} />
            <Route path="/classifieds" element={<ClassifiedsPageLazy />} />
            <Route path="/ad/detail" element={<AdDetailPageLazy />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </DefaultProviders>
  );
}

// Coming-soon placeholders for unbuilt pages
function ComingSoon({ title }: { title: string }) {
  useEffect(() => {
    toast.info(`${title} — قريباً في الإصدار القادم!`);
  }, [title]);
  return (
    <div className="flex items-center justify-center min-h-[60vh]" dir="rtl">
      <div className="text-center space-y-3">
        <div className="text-5xl">🚧</div>
        <h2 className="text-xl font-bold text-foreground">{title}</h2>
        <p className="text-muted-foreground text-sm">هذه الصفحة قيد الإنشاء</p>
      </div>
    </div>
  );
}

function ClassifiedsPageLazy() {
  return <ComingSoon title="صفحة الإعلانات" />;
}
function AdDetailPageLazy() {
  return <ComingSoon title="تفاصيل الإعلان" />;
}
