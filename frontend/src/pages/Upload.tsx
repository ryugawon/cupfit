// 판매 엑셀 올리기 (온보딩 이후에도 매일 쓸 수 있게)
import { useNavigate } from "react-router-dom";
import SalesUploader from "../components/SalesUploader";
import { Header } from "../components/ui";

export default function UploadPage() {
  const navigate = useNavigate();
  return (
    <div className="page narrow">
      <Header back={{ to: "/home", label: "홈" }} title="판매 엑셀 올리기" />
      <p className="sub" style={{ marginTop: -8, marginBottom: 8 }}>같은 날짜·메뉴를 다시 올리면 새 값으로 바뀌어요. 두 번 올려도 두 배가 되지 않아요.</p>
      <SalesUploader buttonLabel="저장하기" onSaved={() => navigate("/home")} />
    </div>
  );
}
