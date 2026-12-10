// 모바일 메뉴 목록 (컴퓨터에선 MenuPage가 2단 구성으로 보여줘요)
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { MenuListCards, StoreName } from "../components/MenuParts";
import { ErrorNote, Header, Loading, useLoad } from "../components/ui";

export default function MenuList() {
  const { data, error } = useLoad(() => api.menus());
  if (error) return <div className="page"><ErrorNote message={error} /></div>;
  if (!data) return <Loading />;
  return (
    <div className="page">
      <Header eyebrow="눌러서 레시피를 확인·수정하세요" title="메뉴" />
      <MenuListCards menus={data} />
      <StoreName />
      <Link className="btn outline" to="/onboarding/menu">파는 메뉴 바꾸기</Link>
    </div>
  );
}
