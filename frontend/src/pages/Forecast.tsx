// 화면 06: 내일 예측 (모바일: 카드 / 컴퓨터: 넓은 표 + 요약 카드)
import { api } from "../api/client";
import type { Forecast, ForecastItem } from "../api/types";
import { Card, ErrorNote, Header, Loading, RangeBar, useLoad } from "../components/ui";
import { countUnit } from "../lib/format";
import { useIsDesktop } from "../lib/useIsDesktop";

export default function ForecastPage() {
  const { data, error } = useLoad(api.forecast);
  const desktop = useIsDesktop();
  if (error) return <div className="page"><ErrorNote message={error} /></div>;
  if (!data) return <Loading />;
  return desktop ? <ForecastDesktop data={data} /> : <ForecastView data={data} />;
}

function basisChip(f: Forecast) {
  if (f.basis === "same_weekday") {
    return f.weeks_used >= f.weeks_wanted ? `최근 ${f.weeks_wanted}주 평균` : `최근 ${f.weeks_used}주 평균 (데이터 부족)`;
  }
  if (f.basis === "recent_days") return "최근 영업일 평균 (같은 요일 기록 없음)";
  return "판매 기록 없음";
}

function BasisChips({ data }: { data: Forecast }) {
  const effect = data.weekday_effect;
  return (
    <div className="chips" style={{ margin: "10px 0 0" }}>
      {effect !== null && (
        <span className={`chip ${effect >= 0 ? "mint" : ""}`}>{data.weekday}요일 {effect >= 0 ? "+" : ""}{effect}%</span>
      )}
      <span className="chip">{basisChip(data)}</span>
    </div>
  );
}

const scaleFor = (items: ForecastItem[]) => Math.max(1, ...items.map((d) => d.high)) * 1.25;

/** 모바일 */
export function ForecastView({ data }: { data: Forecast }) {
  const desserts = data.items.filter((i) => i.category === "dessert");
  const drinks = data.items.filter((i) => i.category === "drink");
  const scaleMax = scaleFor(desserts);

  return (
    <div className="page">
      <Header
        eyebrow={`${data.date_label} 예상 판매`}
        title="내일 예측"
        right={data.accuracy !== null && <span className="chip" title="최근 7일을 되돌려 계산한 정확도">정확도 {data.accuracy}%</span>}
      />
      <Card title="예측 근거"><BasisChips data={data} /></Card>

      {desserts.length > 0 && (
        <Card title="디저트" meta={<>예측 범위 · <span className="green">▮</span> 추천</>}>
          {desserts.map((d) => (
            <div key={d.menu_id}>
              <div className="card-head" style={{ marginTop: 12, marginBottom: 0 }}>
                <span className="row-name">{d.name}</span>
                <span className="strong" style={{ fontSize: 18 }}>{d.predicted}개</span>
              </div>
              <RangeBar low={d.low} high={d.high} value={d.predicted} scaleMax={scaleMax} />
            </div>
          ))}
        </Card>
      )}

      {drinks.length > 0 && (
        <Card title="음료">{drinks.map((d) => <ItemRow key={d.menu_id} item={d} />)}</Card>
      )}
    </div>
  );
}

function ItemRow({ item }: { item: ForecastItem }) {
  return (
    <div className="row">
      <span className="row-name">{item.name}</span>
      <span><span className="big">{item.predicted}<small>{countUnit(item.category)}</small></span><span className="range">{item.low}~{item.high}</span></span>
    </div>
  );
}

/** 컴퓨터: 메뉴별 예측 표 + 옆 요약 카드 */
function ForecastDesktop({ data }: { data: Forecast }) {
  const groups = [
    { title: "디저트", items: data.items.filter((i) => i.category === "dessert") },
    { title: "음료", items: data.items.filter((i) => i.category === "drink") },
  ].filter((g) => g.items.length > 0);
  const total = (items: ForecastItem[]) => items.reduce((sum, i) => sum + i.predicted, 0);

  return (
    <div className="page">
      <Header eyebrow={`${data.date_label} 예상 판매`} title="내일 예측" />
      <div className="split">
        <div>
          {groups.map((g) => {
            const scaleMax = scaleFor(g.items);
            const unit = countUnit(g.items[0].category);
            return (
              <Card key={g.title} title={g.title} meta={<>예측 범위 · <span className="green">▮</span> 추천</>}>
                <table className="table" aria-label={`${g.title} 예측`}>
                  <thead>
                    <tr><th>메뉴</th><th className="num">추천</th><th className="num">최소</th><th className="num">최대</th><th className="bar-col">예측 범위</th></tr>
                  </thead>
                  <tbody>
                    {g.items.map((i) => (
                      <tr key={i.menu_id}>
                        <td className="strong">{i.name}</td>
                        <td className="num"><span className="big-cell">{i.predicted}</span>{unit}</td>
                        <td className="num muted">{i.low}</td>
                        <td className="num muted">{i.high}</td>
                        <td className="bar-col"><RangeBar low={i.low} high={i.high} value={i.predicted} scaleMax={scaleMax} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            );
          })}
        </div>
        <aside className="side">
          <Card title="요약" meta={data.date_label}>
            {data.accuracy !== null && (
              <div className="row"><span className="row-name">정확도</span><span className="big">{data.accuracy}<small>%</small></span></div>
            )}
            {groups.map((g) => (
              <div className="row" key={g.title}>
                <span className="row-name">{g.title} 합계</span>
                <span className="strong">{total(g.items)}{countUnit(g.items[0].category)}</span>
              </div>
            ))}
          </Card>
          <Card title="예측 근거"><BasisChips data={data} /></Card>
        </aside>
      </div>
    </div>
  );
}
