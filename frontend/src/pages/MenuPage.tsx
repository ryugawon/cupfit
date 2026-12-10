// 메뉴 탭: /menu 와 /menu/:id 를 이 부품 하나가 맡아요.
//   - 컴퓨터: 왼쪽 목록 + 오른쪽 레시피. 같은 부품이라 메뉴를 바꿔도 목록을 다시 불러오지 않아요.
//   - 모바일: /menu 는 목록, /menu/:id 는 레시피 한 화면
import { useParams } from "react-router-dom";
import { MenuSplit } from "../components/MenuParts";
import { useIsDesktop } from "../lib/useIsDesktop";
import MenuDetailPage from "./MenuDetail";
import MenuList from "./MenuList";

export default function MenuPage() {
  const { id } = useParams();
  const desktop = useIsDesktop();
  if (desktop) return <MenuSplit selectedId={id ? Number(id) : undefined} />;
  return id ? <MenuDetailPage /> : <MenuList />;
}
