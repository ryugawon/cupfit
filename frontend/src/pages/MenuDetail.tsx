// 화면 09: 모바일 메뉴 레시피 한 화면 (컴퓨터에선 MenuPage가 목록 옆에 보여줘요)
import { useParams } from "react-router-dom";
import { MenuDetailContent } from "../components/MenuParts";
import { Header } from "../components/ui";

export default function MenuDetailPage() {
  const id = Number(useParams().id);
  return (
    <div className="page">
      <MenuDetailContent id={id} title={(name, chip) => (
        <Header back={{ to: "/menu", label: "메뉴" }} title={name} right={<span className="chip">{chip}</span>} />
      )} />
    </div>
  );
}
