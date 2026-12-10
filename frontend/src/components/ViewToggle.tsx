// 오른쪽 아래 "모바일 | PC" 전환 버튼 (넓은 화면에서만 보여요)
import type { ViewState } from "../lib/useIsDesktop";

export default function ViewToggle({ view }: { view: ViewState }) {
  if (!view.screenWide) return null; // 실제 휴대폰 크기에선 숨김 → 항상 모바일
  const options = [
    { mode: "mobile" as const, label: "모바일", on: !view.desktop },
    { mode: "pc" as const, label: "PC", on: view.desktop },
  ];
  return (
    <div className="view-toggle" role="group" aria-label="화면 보기 전환">
      {options.map((o) => (
        <button key={o.mode} type="button" className={o.on ? "on" : ""} aria-pressed={o.on}
          onClick={() => view.setMode(o.mode)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
