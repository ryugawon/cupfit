// 화면 주소(라우트) 정리
//   /start                 시작 화면 (01) — 새로 열거나 새로고침하면 어느 주소든 항상 여기부터
//   /                      01을 지난 뒤: 온보딩 끝냄 → /home, 아직 → /onboarding/menu
//   /onboarding/menu       메뉴 고르기 (02)
//   /onboarding/upload     판매 엑셀 올리기 (03)
//   /home /forecast /order /stock /menu   하단 탭 5개 (04, 06, 07, 08, 09)
//   /menu/:id              메뉴 레시피 (09),  /menu/:id/edit  레시피 수정
//   /promo                 남은 재고 홍보 (05),  /upload  판매 엑셀 다시 올리기
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { api } from "./api/client";
import TabBar from "./components/TabBar";
import TopBar from "./components/TopBar";
import { ErrorNote, Loading, useLoad } from "./components/ui";
import { isIntroSeen, pathAfterIntro } from "./lib/intro";
import { useIntroOnReturn } from "./lib/introOnReturn";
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

/** 01을 지난 뒤 / 나 모르는 주소: 온보딩을 끝낸 사람은 /home, 아직이면 메뉴 고르기 */
function Root() {
  return <Navigate to={pathAfterIntro()} replace />;
}

/** 시작 화면에서 넘어왔으면 다음 화면을 살짝 페이드인 */
function useFadeInClass() {
  const state = useLocation().state as { fadeIn?: boolean } | null;
  return state?.fadeIn ? " fade-in" : "";
}

/** 온보딩 화면: 탭 바·상단 메뉴 없이 화면 하나만 (컴퓨터에선 가운데 큰 카드) */
function PlainLayout() {
  return <main className={`screen plain${useFadeInClass()}`}><div className="setup-card"><Outlet /></div></main>;
}

/** 시작 화면: 휴대폰이든 컴퓨터든 그 화면에 딱 맞게 꽉 차요 */
function StartScreen() {
  // 이번 방문에 이미 01을 지났으면(예: 뒤로 가기) 다시 보여주지 않고 다음 화면으로
  if (isIntroSeen()) return <Navigate to={pathAfterIntro()} replace />;
  // 휴대폰·PC 모두 카드 없이 화면 전체를 채워요 (배치는 Welcome + CSS가 화면 크기를 보고 정해요)
  return <main className="screen start-screen"><Welcome /></main>;
}

/** 탭 화면: 위는 스크롤되는 화면, 아래는 고정된 탭 바 */
function TabLayout() {
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const fadeIn = useFadeInClass();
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
      navigate("/onboarding/menu", { replace: true });
    }
  }, [data, navigate]);

  if (!isOnboarded()) return <Navigate to="/onboarding/menu" replace />;
  return (
    <>
      {desktop && <TopBar storeName={data?.store_name ?? ""} />}
      <main className={`screen${fadeIn}`}>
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
  const { pathname } = useLocation();
  // 새로 열었거나 새로고침했으면(이번 방문에 01을 아직 안 지남) 어느 주소든 01부터
  const needIntro = !isIntroSeen() && pathname !== "/start";
  // 새로고침하지 않아도: 앱으로 돌아오면 01부터, 새 버전이 나왔으면 저절로 새로 불러오기
  useIntroOnReturn();
  const className = view.desktop ? "app desktop" : view.phoneFrame ? "app phone" : "app";
  return (
    <ViewContext.Provider value={view}>
    <div className={className}>
      {needIntro ? <Navigate to="/start" replace /> : (
      <Routes>
        <Route path="/" element={<Root />} />
        <Route path="/start" element={<StartScreen />} />
        <Route element={<PlainLayout />}>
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
      )}
    </div>
    <ViewToggle view={view} />
    </ViewContext.Provider>
  );
}
