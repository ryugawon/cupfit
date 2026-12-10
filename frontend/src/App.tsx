// 화면 주소(라우트) 정리
//   /start                 시작 화면 (01)
//   /onboarding/menu       메뉴 고르기 (02)
//   /onboarding/upload     판매 엑셀 올리기 (03)
//   /home /forecast /order /stock /menu   하단 탭 5개 (04, 06, 07, 08, 09)
//   /menu/:id              메뉴 레시피 (09),  /menu/:id/edit  레시피 수정
//   /promo                 남은 재고 홍보 (05),  /upload  판매 엑셀 다시 올리기
import { Navigate, Outlet, Route, Routes, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { api } from "./api/client";
import TabBar from "./components/TabBar";
import TopBar from "./components/TopBar";
import { ErrorNote, Loading, useLoad } from "./components/ui";
import { clearOnboarded, isOnboarded } from "./lib/onboarding";
import { useIsDesktop, useViewState, ViewContext } from "./lib/useIsDesktop";
import ViewToggle from "./components/ViewToggle";
import Closing from "./pages/Closing";
import ForecastPage from "./pages/Forecast";
import Home from "./pages/Home";
import MenuEdit from "./pages/MenuEdit";
import MenuPage from "./pages/MenuPage";
import { OnboardingMenus, OnboardingSales } from "./pages/Onboarding";
import OrdersPage from "./pages/Orders";
import PromoPage from "./pages/Promo";
import UploadPage from "./pages/Upload";
import Welcome from "./pages/Welcome";

/** 앱을 열면(/): 온보딩을 끝낸 사람은 /home, 처음이면 /start */
function Root() {
  return <Navigate to={isOnboarded() ? "/home" : "/start"} replace />;
}

/** 시작·온보딩 화면: 탭 바·상단 메뉴 없이 화면 하나만 (컴퓨터에선 가운데 큰 카드) */
function PlainLayout() {
  return <main className="screen plain"><div className="setup-card"><Outlet /></div></main>;
}

/** 탭 화면: 위는 스크롤되는 화면, 아래는 고정된 탭 바 */
function TabLayout() {
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const { data, error, reload } = useLoad(api.status);

  useEffect(() => {
    // 가게 이름을 바꾸면 상단 메뉴 바의 이름도 새로 불러와요
    window.addEventListener("cupfit:store-changed", reload);
    return () => window.removeEventListener("cupfit:store-changed", reload);
  }, [reload]);
  const ready = isOnboarded() && data?.onboarded;

  useEffect(() => {
    // 서버에 고른 메뉴가 없으면(예: DB를 지움) 기억을 지우고 처음부터
    if (data && !data.onboarded) {
      clearOnboarded();
      navigate("/start", { replace: true });
    }
  }, [data, navigate]);

  if (!isOnboarded()) return <Navigate to="/start" replace />;
  return (
    <>
      {desktop && <TopBar storeName={data?.store_name ?? ""} />}
      <main className="screen">
        <div className="container">
          {error ? <div className="page"><ErrorNote message={error} /></div> : ready ? <Outlet /> : <Loading />}
        </div>
      </main>
      {!desktop && <TabBar />}
    </>
  );
}

export default function App() {
  const view = useViewState();
  const className = view.desktop ? "app desktop" : view.phoneFrame ? "app phone" : "app";
  return (
    <ViewContext.Provider value={view}>
    <div className={className}>
      <Routes>
        <Route path="/" element={<Root />} />
        <Route element={<PlainLayout />}>
          <Route path="/start" element={<Welcome />} />
          <Route path="/onboarding/menu" element={<OnboardingMenus />} />
          <Route path="/onboarding/upload" element={<OnboardingSales />} />
        </Route>
        <Route element={<TabLayout />}>
          <Route path="/home" element={<Home />} />
          <Route path="/forecast" element={<ForecastPage />} />
          <Route path="/order" element={<OrdersPage />} />
          <Route path="/stock" element={<Closing />} />
          <Route path="/menu/:id?" element={<MenuPage />} />
          <Route path="/menu/:id/edit" element={<MenuEdit />} />
          <Route path="/promo" element={<PromoPage />} />
          <Route path="/upload" element={<UploadPage />} />
        </Route>
        <Route path="*" element={<Root />} />
      </Routes>
    </div>
    <ViewToggle view={view} />
    </ViewContext.Provider>
  );
}
