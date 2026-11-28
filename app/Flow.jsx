/* 방어 흐름 그림 — 뚫림에서 회수까지.

   외부 그래프 라이브러리를 쓰지 않는다. 평범한 HTML 과 CSS 로 그린다.
   반응형이 저절로 되고, 글자가 확대·축소에 눌리지 않고, 유지보수가 쉽다.

   색은 두 가지만 쓴다. 뚫림(rose-500 #f43f5e) 과 받아냄(emerald-600 #059669).
   층위는 색으로 구분하지 않고 글자 라벨로 구분한다. 네 가지 색조를 쓰면
   색각 이상에서 구분이 무너진다(검증기로 확인했다). 그래서 색 역할을 하나로 줄였다.
   이 두 색은 검증기 전 항목 통과: 색각 분리 8.3, 정상 시력 33.3, 대비 둘 다 3:1 이상.

   막대 규격: 두께 22px, 데이터 끝만 4px 둥글게, 맞닿은 조각 사이 2px 흰 틈. */

const FILL = {
  breach: "#f43f5e",   // 뚫림
  caught: "#059669",   // 받아냄
  whole: "#cbd5e1",    // 전체(분모). 데이터가 아니라 바탕이라 흐리게 둔다
};

/** 한 줄 막대. 조각이 여럿이면 2px 흰 틈으로 가른다. */
function Bar({ segments, scale, title }) {
  // overflow-hidden 을 두지 않는다. 바탕의 모서리 반경이 조각의 4px 끝을 잘라낸다
  return (
    <span className="relative flex h-[22px] rounded-sm bg-slate-100" title={title}>
      {segments.map((s, i) => {
        // 소수점 둘째 자리까지만. 그대로 두면 28.000000000000004% 같은 값이 속성에 실린다
        const pct = Math.round((s.n / scale) * 1e4) / 100;
        if (pct <= 0) return null;
        const last = i === segments.length - 1;
        return (
          <span
            key={s.key || i}
            className="bar h-full"
            style={{
              width: `${pct}%`,
              background: s.fill,
              // 데이터 끝만 둥글게. 바탕에 닿는 쪽은 각지게 둔다
              borderTopRightRadius: last ? 4 : 0,
              borderBottomRightRadius: last ? 4 : 0,
              // 맞닿은 조각을 가르는 흰 틈. 테두리를 그리지 않는다
              marginRight: last ? 0 : 2,
            }}
          />
        );
      })}
    </span>
  );
}

function Row({ name, note, segments, scale, value }) {
  return (
    <li className="grid grid-cols-[6.5rem_1fr_4.5rem] items-center gap-x-3 gap-y-0.5 sm:grid-cols-[9rem_1fr_5.5rem]">
      <span className="truncate text-[13px] text-slate-700">{name}</span>
      <Bar segments={segments} scale={scale} title={`${name} ${value}`} />
      <span className="text-right text-[13px] tabular-nums text-slate-600">{value}</span>
      {note && (
        <span className="col-start-2 -mt-0.5 text-[11px] leading-snug text-slate-400 sm:col-start-2">
          {note}
        </span>
      )}
    </li>
  );
}

function Key({ items }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-slate-600">
      {items.map((x) => (
        <li key={x.label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ background: x.fill }} />
          {x.label}
        </li>
      ))}
    </ul>
  );
}

/**
 * 뚫림에서 회수까지의 흐름.
 * 모든 비율은 처리한 보고 수를 분모로 한다. 분모가 같아야 세 줄을 겹쳐 읽을 수 있다.
 */
export function BreachFunnel({ c }) {
  if (!c) return null;
  const n = c.reports;
  return (
    <figure className="mt-4">
      <figcaption className="text-[13px] font-semibold text-slate-700">
        뚫림에서 회수까지 — 세 줄 모두 처리한 보고 {n}건을 분모로 합니다
      </figcaption>
      <ul className="mt-2.5 space-y-2">
        <Row name="처리한 보고" scale={n} value={`${n}건`}
             segments={[{ n, fill: FILL.whole }]} />
        <Row name="뚫린 방어 기록" scale={n} value={`${c.breached_reports}건`}
             note={`${Math.round((c.breached_reports / n) * 100)}% — 나머지는 뚫린 방어가 기록되지 않았습니다`}
             segments={[{ n: c.breached_reports, fill: FILL.breach }]} />
        <Row name="그 뒤의 결말" scale={n} value={`${c.caught}·${c.not_caught}건`}
             note={`위 줄의 뚫린 ${c.breached_reports}건이 갈리는 지점입니다. 받아냄 ${c.caught}건은 `
               + `전체가 아니라 그 ${c.breached_reports}건의 ${c.caught_rate}% 입니다`}
             segments={[
               { key: "caught", n: c.caught, fill: FILL.caught },
               { key: "not", n: c.not_caught, fill: FILL.breach },
             ]} />
      </ul>
      {/* 자료 계열 둘만 범례에 올린다. 첫 줄의 흐린 막대는 분모여서 줄 이름이 이미 말해 준다 */}
      <Key items={[
        { label: `받아냄 ${c.caught}건`, fill: FILL.caught },
        { label: `뚫렸고 받아내지 못함 ${c.not_caught}건`, fill: FILL.breach },
      ]} />
    </figure>
  );
}

/**
 * 받아낸 보고에서 어느 층위가 등장했는가.
 *
 * 주의. 한 보고를 여러 층위가 함께 받아낸다. 그래서 이 값들의 합은 분모보다 크다.
 * 누적 막대로 그리면 거짓이 되므로 층위마다 독립된 막대로 그리고, 합이 분모를
 * 넘는다는 사실을 그림 아래에 적는다.
 */
export function CatchByLayer({ rows, scale, label, note, order }) {
  if (!rows?.length) return null;
  const sorted = order
    ? [...rows].sort((a, b) => order.indexOf(a.layer) - order.indexOf(b.layer))
    : rows;
  const sum = sorted.reduce((a, x) => a + x.n, 0);
  return (
    <figure className="mt-4">
      <figcaption className="text-[13px] font-semibold text-slate-700">{label}</figcaption>
      <ul className="mt-2.5 space-y-2">
        {sorted.map((x) => (
          <Row key={x.layer} name={`${x.layer} 층위`} scale={scale}
               value={`${x.n}건`}
               segments={[{ n: x.n, fill: FILL.caught }]} />
        ))}
      </ul>
      <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
        {note} 한 보고를 여러 층위가 함께 받아내므로 위 값의 합 {sum}건은 분모 {scale}건보다 큽니다.
        <b> 겹치는 수이니 더하지 말고 각각으로 읽으십시오.</b> 막대 길이는 {scale}건 대비입니다.
      </p>
    </figure>
  );
}
