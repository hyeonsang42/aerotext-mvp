/* 검증 현황.

   개발 조건이 "채점된 항목(탐지 주체)과 채점되지 않은 항목(뚫린 방어, 순서)을
   구분해 표시" 하라고 요구한다. 그 구분이 화면마다 흩어져 있어 한자리에 모은다.

   미달 항목을 숨기지 않는다. 성공 기준 3항은 아직 충족되지 않았고, 일반화는
   검증용의 일부에서만 쟀다. 그 사실을 적는 것이 이 화면의 목적이다.
   모든 값은 verification.json / scoring.json / generalization.json 에서 읽는다. */
import { url } from "@/lib/path";
import { getVerification, getScoring, getGeneralization, getBarriers, getSets } from "@/lib/data";
import { setKo } from "@/lib/labels";

export const metadata = { title: "검증 현황 — AeroText" };

const TONE = {
  done: ["확인됨", "border-emerald-200 bg-emerald-50 text-emerald-900", "text-emerald-700"],
  partial: ["일부만 확인", "border-amber-200 bg-amber-50 text-amber-900", "text-amber-700"],
  open: ["아직 검증 안 됨", "border-rose-200 bg-rose-50 text-rose-900", "text-rose-700"],
};

function Row({ state, what, how, detail, href }) {
  const [label, box, ink] = TONE[state];
  return (
    <div className={`rounded-md border px-4 py-3 ${box}`}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ring-current/25 ${ink}`}>
          {label}
        </span>
        <h3 className="text-sm font-bold">{what}</h3>
        {href && (
          <a href={url(href)} className="ml-auto text-[12px] underline decoration-dotted hover:no-underline">
            해당 화면 보기
          </a>
        )}
      </div>
      <p className="mt-1.5 text-[13px] font-medium leading-relaxed">{how}</p>
      {detail && <p className="mt-1 text-xs leading-relaxed opacity-80">{detail}</p>}
    </div>
  );
}

export default function VerificationPage() {
  const v = getVerification();
  const s = getScoring();
  const g = getGeneralization();
  const b = getBarriers();
  if (!v) return null;

  const a = v.annotation || {};
  const r = v.reread;
  // 같은 보고가 두 세트에 들어가 저절로 생긴 재현성 쌍
  const cs = v.crossset?.pairs ? v.crossset : null;
  // 조회 시험 항목이 가리킬 세트 페이지. 세트별 답이 그곳에 있다.
  const sets = getSets();
  const hc = g?.holdout_coverage || [];
  const hcAvail = hc.reduce((n, x) => n + x.available, 0);
  const hcGot = hc.reduce((n, x) => n + x.extracted, 0);

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-[1.35rem] font-bold">검증 현황</h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
          이 시스템이 뽑은 값 가운데 <b>무엇이 검증되었고 무엇이 아직 아닌지</b>를 한자리에 모았습니다.
          여섯 항목 중 탐지 주체만 기관이 답을 적어 두어 자동 채점이 됩니다. 뚫린 방어와 발생 순서는
          대조할 코딩 칸이 없어 사람이 두 번 읽어 맞춰 보아야 하고, <b>그 작업은 아직 끝나지 않았습니다.</b>
          아래에 미달 항목을 그대로 적었습니다.
        </p>
      </section>

      {/* 제목 단계를 건너뛰지 않는다. 아래 항목이 h3 이므로 이 구역에 h2 를 둔다 */}
      <section className="space-y-2.5">
        <h2 className="text-base font-bold">검증 항목</h2>
        <Row
          state="done"
          what="탐지 주체 — 기관 코딩 칸과 대조"
          href="/scoring/"
          how={`${s.scored}건 채점, 일치율 ${s.match_rate}% (최빈값 기준선 ${s.baseline_rate}%, 상승폭 +${s.gain}%p)`}
          detail={`채점 단위는 ${s.unit}. 결측 ${s.missing}건(${s.missing_rate}%)은 제외했습니다.`
            + (s.two_way
              ? ` 사람이냐 기계냐로만 나누면 전부 "사람" 이라고만 답해도`
                + ` ${s.two_way.rate}%(${s.two_way.person}/${s.two_way.n}건)가 나오므로`
                + ` 세부 값까지 맞아야 정답으로 칩니다.`
              : "")}
        />

        <Row
          state="done"
          what="근거 구절 — 원문에 실제로 있는지 전수 검사"
          how={`추출 항목 ${v.evidence.items}개 전부에 근거 구절이 붙어 있고, 없는 항목은 ${v.evidence.missing}개입니다`}
          detail={`${v.evidence.enforced}. 발견 사항에 실은 인용문도 같은 방식으로 해당 보고의 내러티브에 있는지 검사합니다.`}
        />

        <Row
          state="partial"
          what="일반화 — 만들 때 안 본 자료에서도 되는가"
          href="/scoring/"
          how={g ? `검증용 ${g.holdout.scored}건에서 ${g.holdout.match_rate}%. 개발용 대비 ${g.drop}%p 하락으로 목표 10%p 이내 충족`
                 : "검증용 결과가 없습니다"}
          detail={[
            g?.same_rubric === false
              ? `다만 조건 둘이 완전히 맞춰지지 않았습니다. 첫째, 양쪽 기준표가 다릅니다`
                + ` (개발용 ${g.dev_rubric.join(",")} / 검증용 ${g.holdout_rubric.join(",")}).`
                + ` 값 목록은 같지만 채점 대상인 탐지 주체의 기재 규정이 다르고, 일치는 하나만 맞아도`
                + ` 인정하므로 적힌 값이 많은 쪽이 유리합니다. 바뀐 규정은 장치 경고가 나오는 보고에만`
                + ` 걸려 하락폭을 설명하지는 못하지만, 같은 기준표로 다시 뽑아야 완전한 비교가 됩니다.`
              : null,
            hc.length
              ? `둘째, 범위가 세트 전체가 아닙니다. ${hc.map((x) => `${setKo(x.set)} ${x.available}건 중 ${x.extracted}건`).join(", ")}`
                + ` — 합쳐 ${hcAvail}건 가운데 ${hcGot}건만 추출했고 남은 ${hcAvail - hcGot}건은 처리하지 않았습니다.`
              : null,
          ].filter(Boolean).join(" ")}
        />

        <Row
          state="open"
          what="뚫린 방어·발생 순서 — 이중 주석 (성공 기준 3항)"
          how={a.done
            ? "주석지 두 벌이 모여 Cohen's Kappa 를 계산했습니다"
            : a.abandoned
              ? `하지 않기로 했습니다 (${a.abandoned_on}). 본인과 동료 1명이 표본 ${a.sample_n}건을 독립 주석해 Cohen's Kappa ${a.target_kappa} 이상이어야 하는 기준입니다`
              : `아직 하지 않았습니다. 본인과 동료 1명이 표본 ${a.sample_n}건을 독립 주석해 Cohen's Kappa ${a.target_kappa} 이상이어야 합니다`}
          detail={a.done ? null
            : a.abandoned
              ? `${a.abandoned_why} 대신 ${a.instead} `
                + `준비물은 그대로 남겨 두었습니다 — 표본 ${a.sample_n}건(seed ${a.sample_seed}, 기준표 ${a.sample_rubric}), `
                + `주석지 두 벌, 동료용 빈 양식, 안내문. 동료를 구하게 되면 원래 기준으로 되돌립니다. `
                + `아래 재현성 두 자료가 그 대신 재는 값이며, 둘 다 목표 ${a.target_kappa} 에 못 미칩니다.`
              : `준비는 끝나 있습니다 — 표본 ${a.sample_n}건(seed ${a.sample_seed}, 기준표 ${a.sample_rubric}), `
                + `주석지 두 벌${a.sheets_ready ? " 작성됨" : " 없음"}, 동료용 빈 양식${a.blank_form_ready ? " 있음" : " 없음"}, `
                + `안내문${a.guide_ready ? " 있음" : " 없음"}. 받은 답안 ${a.answers_in.length}벌. `
                + `동료 한 사람의 답안이 들어오면 계산은 바로 돌아갑니다.`}
        />

        {v.usability && (
          <Row
            state={v.usability.human_done ? "done" : v.usability.tested ? "partial" : "open"}
            what="조회 시험 — 성공 기준 4항의 후반 조건"
            href={`/set/${sets[0]?.set || "crm"}/`}
            how={!v.usability.tested
              ? `아직 하지 않았습니다. ${v.usability.what}`
              : `서로 모르는 ${v.usability.respondent_kind} ${v.usability.asked}개 세션에 설명 없이 물어 `
                + `${v.usability.correct}개가 답했습니다. 다만 응답자가 사람이 아니므로 `
                + `기준 4항("동료 3명")은 충족되지 않습니다`}
            detail={!v.usability.tested
              ? "4항은 조건이 둘이고 앞쪽(근거 구절 연결 누락 0건)만 빌드가 기계로 강제합니다."
              : [
                  v.usability.first_round_failed
                    ? `1회차에는 3명 중 0명이 답했습니다. 그 실패가 결함 ${v.usability.found_defects.length}개를 드러냈습니다 — `
                      + v.usability.found_defects.join(" / ")
                      + ". 둘을 고친 뒤 2회차에서 전원이 답했습니다."
                    : null,
                  v.usability.caution,
                ].filter(Boolean).join(" ")}
          />
        )}

        {v.translation && (
          <Row
            state={v.translation.rate >= 100 ? "done" : "partial"}
            how={`추출 항목 ${v.translation.items}개 가운데 ${v.translation.done}개(${v.translation.rate}%)에 우리말 옮김이 붙어 있습니다`}
            what="근거 구절의 우리말 옮김 — 손으로 쓴다"
            detail={`원문은 영어이고 옮김은 사람이 따로 씁니다. 보고 ${v.translation.reports}건에 걸쳐 채워져 있고, `
              + `옮김이 없는 구절은 화면에 영어 원문만 나옵니다. 빈 자리를 기계로 메우지 않습니다 — `
              + `원문 뜻을 바꿀 위험이 있기 때문입니다. 추출과 채점에는 영향이 없습니다.`}
          />
        )}

        <Row
          state="partial"
          what="표본 범위 — 같은 보고가 두 세트에 들어감"
          how={`처리 단위가 세트여서 행은 ${b.reports}개이지만 원본 보고는 ${b.unique_reports}건입니다`}
          detail={b.overlap_acns?.length
            ? `겹친 접수번호 ${b.overlap_acns.join(", ")} — 두 세트에 함께 들어 있어 두 번 세어집니다. `
              + `아래 재현성 점검과 달리 의도한 중복이 아니라 자료 자체의 겹침입니다.`
            : null}
        />
      </section>

      {cs && (
        <section className="card p-5">
          <h2 className="font-semibold">
            같은 보고를 두 세트에서 따로 뽑았을 때 — 쌍 {cs.pairs}개
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
            ASRS 는 주제별로 세트를 나누지만 같은 보고가 여러 주제에 들어갑니다. 처리 단위가 세트여서
            그런 보고는 <b>같은 내러티브를 두 번 따로 추출한 쌍</b>이 되었고, 한쪽을 뽑을 때 다른 쪽
            결과를 보지 않았습니다. 의도한 실험이 아니라 자료가 겹쳐 저절로 생긴 재현성 자료입니다.
            {" "}<b>이것도 이중 주석이 아닙니다</b> — 두 번 다 같은 방법이 뽑았고 사람이 둘이 아니므로
            사람 사이 일치도의 상한으로만 읽습니다.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[30rem] text-left text-[13px]">
              <caption className="sr-only">항목별 두 추출의 일치도</caption>
              <thead className="border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th scope="col" className="py-2 pr-4 font-medium">항목</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">자카드 평균</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">완전 일치</th>
                  <th scope="col" className="py-2 font-medium">겹친 정도</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(cs.items).map(([k, v]) => (
                  <tr key={k} className="border-b border-slate-100">
                    <td className="py-2 pr-4">{v.label}</td>
                    <td className={`py-2 pr-4 text-right tabular-nums ${v.jaccard < 0.6 ? "font-semibold text-rose-700" : ""}`}>
                      {v.jaccard.toFixed(3)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {v.exact}/{cs.pairs} ({v.exact_rate}%)
                    </td>
                    <td className="py-2">
                      <span className="flex h-2.5 w-full max-w-[9rem] rounded-sm bg-slate-100">
                        <span className="bar h-full rounded-r-[4px]"
                              style={{ width: `${Math.round(v.jaccard * 100)}%`,
                                       background: v.jaccard < 0.6 ? "#f43f5e" : "#059669" }} />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-[13px] leading-relaxed text-slate-600">
            읽히는 바는 분명합니다. <b>위협은 잘 재현되지만({cs.items.threats?.jaccard.toFixed(2)}),
            작동한 방어는 절반쯤만 겹칩니다({cs.items.barriers_worked?.jaccard.toFixed(2)},
            완전히 같았던 쌍 {cs.items.barriers_worked?.exact}/{cs.pairs}).</b> 원문에 여러 번 나오는
            방어 가운데 어디까지를 항목으로 적는지가 흔들리기 때문입니다. 채점 대상인 탐지 주체는
            {" "}{cs.items.detectors?.jaccard.toFixed(2)} 이고, 다른 쌍은 대개 한쪽이 값을 더 많이
            적은 형태입니다. 일치 판정이 교집합 1개 이상이므로 더 적은 쪽도 맞을 수는 있지만,
            <b> 같은 방법을 두 번 돌려 얻는 숫자가 이만큼 흔들린다는 사실은 그대로 밝혀 둡니다.</b>
          </p>

          {cs.kappa && (
            <div className="mt-4 rounded-md border border-slate-300 bg-slate-50 px-4 py-3">
              <h3 className="text-[13px] font-bold text-slate-800">
                Cohen's Kappa — 두 재현성 자료를 나란히
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                <b>둘 다 사람 둘이 아니라 같은 방법을 두 번 돌린 것입니다.</b> 기준 3항이 요구하는
                사람 사이 일치도가 아니라 그 상한입니다. 이 숫자를 이중 주석 결과로 인용하면 안 됩니다.
              </p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[28rem] text-left text-[13px]">
                  <caption className="sr-only">두 재현성 자료의 Cohen's Kappa 비교</caption>
                  <thead className="border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      <th scope="col" className="py-1.5 pr-4 font-medium">자료</th>
                      <th scope="col" className="py-1.5 pr-4 text-right font-medium">표본</th>
                      <th scope="col" className="py-1.5 pr-4 text-right font-medium">뚫림 유무 (이진)</th>
                      <th scope="col" className="py-1.5 text-right font-medium">값별 (macro, 대표값)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r && (
                      <tr className="border-b border-slate-100">
                        <td className="py-1.5 pr-4">같은 표본 다시 읽기</td>
                        <td className="py-1.5 pr-4 text-right tabular-nums">{r.n}건</td>
                        <td className="py-1.5 pr-4 text-right tabular-nums text-emerald-700">{r.binary_kappa}</td>
                        <td className="py-1.5 text-right font-semibold tabular-nums text-rose-700">{r.macro_kappa}</td>
                      </tr>
                    )}
                    <tr>
                      <td className="py-1.5 pr-4">두 세트에 겹친 보고</td>
                      <td className="py-1.5 pr-4 text-right tabular-nums">{cs.pairs}쌍</td>
                      <td className={`py-1.5 pr-4 text-right tabular-nums ${cs.kappa.binary_breached >= cs.kappa.target ? "text-emerald-700" : "text-rose-700"}`}>
                        {cs.kappa.binary_breached ?? "계산 불가"}
                      </td>
                      <td className="py-1.5 text-right font-semibold tabular-nums text-rose-700">
                        {cs.kappa.macro_breached}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                읽는 법은 하나입니다. <b>무언가 뚫렸는지 아닌지는 목표 {cs.kappa.target} 를 넘지만
                ({r?.binary_kappa}, {cs.kappa.binary_breached}), 뚫린 것이 어느 방어인지는 두 자료
                모두 넘지 못합니다 ({r?.macro_kappa}, {cs.kappa.macro_breached}).</b> 성공 기준 3항의
                대표값은 값별 지표이므로, 사람 둘로 쟀을 때도 넘기기 어려울 것으로 봅니다. 상한이
                이 수준이면 사람 사이는 더 낮습니다. 표본이 {cs.pairs}쌍·{r?.n}건으로 작다는 점도
                함께 읽어야 합니다.
              </p>
            </div>
          )}

          {cs.barrier_instability?.length > 0 && (
            <div className="mt-5 rounded-md border border-rose-200 bg-rose-50 px-4 py-3">
              <h3 className="text-[13px] font-bold text-rose-900">
                어느 방어 값이 흔들리는가 — 한쪽에만 적힌 것 {cs.one_side_total}건 대
                양쪽에 적힌 것 {cs.both_total}건
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-rose-900/90">
                방어 값에서는 <b>일치보다 불일치가 많습니다.</b> 아래는 값마다 얼마나 흔들리는지입니다.
                관측이 5번 미만인 값은 비율로 읽지 않습니다.
              </p>
              <ul className="mt-3 space-y-1 text-[12px]">
                {cs.barrier_instability.filter((x) => x.observed >= 5).map((x) => (
                  <li key={x.label_ko} className="grid grid-cols-[9rem_1fr_6.5rem] items-center gap-2">
                    <span className="truncate text-rose-900">{x.label_ko}</span>
                    <span className="flex h-2.5 rounded-sm bg-white/70">
                      <span className="bar h-full rounded-r-[4px]"
                            style={{ width: `${x.unstable_rate}%`, background: "#f43f5e" }} />
                    </span>
                    <span className="text-right tabular-nums text-rose-900/80">
                      {x.unstable_rate}% <span className="text-rose-900/50">({x.observed}번)</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs leading-relaxed text-rose-900/90">
                가장 흔들리는 값이 <b>승무원 교차 확인</b>입니다. 승무원이 서로 확인했다는 서술은
                거의 모든 보고에 있어서, 어디까지를 방어로 적을지가 적는 사람의 문턱에 달려 있습니다.
                {" "}<b>발견 사항의 「지적은 나왔는데 받아들여지지 않았다」가 바로 이 값에 기대고 있으므로,
                그 글의 109번·38번은 다른 수치보다 폭을 넓게 읽어야 합니다.</b> 그 사실을 해당 발견
                본문에도 적어 두었습니다. 원인 분류와 기준표에 더할 규정은
                {" "}<code className="rounded bg-white/70 px-1">08_development/disagreement_causes.md</code>
                {" "}에 기록했습니다.
              </p>
            </div>
          )}

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-[13px]">
              <caption className="pb-2 text-left text-xs text-slate-500">
                쌍별 탐지 주체. 채점 대상 항목이라 따로 싣습니다.
              </caption>
              <thead className="border-b hair text-left text-xs text-slate-500">
                <tr>
                  <th scope="col" className="py-1.5 pr-3 font-medium">접수번호</th>
                  <th scope="col" className="py-1.5 pr-3 font-medium">한쪽</th>
                  <th scope="col" className="py-1.5 pr-3 font-medium">다른 쪽</th>
                  <th scope="col" className="py-1.5 font-medium">같은가</th>
                </tr>
              </thead>
              <tbody>
                {cs.detail.map((d) => (
                  <tr key={`${d.acn}-${d.a_set}-${d.b_set}`} className="border-b border-slate-100 align-top">
                    <td className="py-1.5 pr-3 tabular-nums">{d.acn}</td>
                    {/* 세트 이름 "객실 승무원" 과 탐지 주체 값 "객실 승무원" 이 같은 글자라
                        "세트" 를 붙여 구분한다. 색만으로는 흑백 인쇄에서 섞인다 */}
                    <td className="py-1.5 pr-3 text-slate-700">
                      <span className="block text-[11px] text-slate-400">{setKo(d.a_set)} 세트</span>
                      {d.a.join(", ") || "없음"}
                    </td>
                    <td className="py-1.5 pr-3 text-slate-700">
                      <span className="block text-[11px] text-slate-400">{setKo(d.b_set)} 세트</span>
                      {d.b.join(", ") || "없음"}
                    </td>
                    <td className={`py-1.5 ${d.same ? "text-emerald-700" : "font-semibold text-rose-700"}`}>
                      {d.same ? "같음" : "다름"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {r && (
        <section className="card p-5">
          <h2 className="font-semibold">사전 점검 — 같은 방법으로 다시 읽으면 같게 나오는가</h2>
          <div className="mt-2 rounded-md border border-slate-300 bg-slate-50 px-4 py-3 text-[13px] leading-relaxed text-slate-700">
            <b>이것은 이중 주석이 아닙니다.</b> 이중 주석은 서로 모르는 두 사람이 같은 글을 읽고 같은 라벨을
            붙이는지 재는 것이고, 그 자리는 위의 미달 항목입니다. 여기서 재는 것은 하나뿐입니다 —
            배포본 라벨을 만든 것과 <b>같은 방법으로 같은 표본 {r.n}건을 라벨을 보지 않고 다시 읽었을 때</b>
            {" "}결과가 재현되는가. 재현조차 되지 않으면 사람 사이의 일치도는 더 낮을 수밖에 없으므로
            <b> 상한을 보는 용도</b>입니다. 이 숫자를 Kappa 나 이중 주석 결과로 인용하면 안 됩니다.
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["뚫림 있음·없음", r.binary_kappa, `있는지 없는지만 보면 잘 재현됩니다`, true],
              ["어느 방어인지", r.macro_kappa, `값별 Kappa 평균. 목표 ${a.target_kappa} 에 못 미칩니다`, false],
              ["고른 집합 겹침", r.jaccard, "자카드 지수 평균", null],
              ["완전히 같았던 보고", `${r.exact}/${r.n}`, `${Math.round((r.exact / r.n) * 100)}%`, null],
            ].map(([k, val, sub, good]) => (
              <div key={k} className="rounded-md border hair px-3 py-2.5">
                <div className="text-xs text-slate-500">{k}</div>
                <div className={`mt-0.5 stat text-xl ${good === false ? "text-rose-700" : good ? "text-emerald-700" : ""}`}>
                  {val}
                </div>
                <div className="text-xs text-slate-400">{sub}</div>
              </div>
            ))}
          </div>

          <p className="mt-4 text-[13px] leading-relaxed text-slate-600">
            읽히는 바는 분명합니다. <b>무언가 뚫렸는지 아닌지는 안정적으로 재현되지만
            ({r.binary_kappa}), 뚫린 것이 어느 방어인지는 그렇지 않습니다 ({r.macro_kappa}).</b>
            {" "}값을 고르는 단계가 어려운 자리이고, 따라서 성공 기준 3항의 {a.target_kappa} 를
            값별 지표로 넘기는 것은 쉽지 않을 수 있습니다. 미달하면 기준 3항이 요구하는 대로
            불일치 사례와 원인을 기록합니다. 아래가 그 사례 전부입니다.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-[13px]">
              <caption className="pb-2 text-left text-xs text-slate-500">
                다르게 읽은 보고 {r.diff.length}건. 접수번호를 누르면 원문으로 갑니다.
              </caption>
              <thead>
                <tr className="border-b hair text-left text-xs text-slate-500">
                  <th scope="col" className="py-1.5 pr-3 font-medium">접수번호</th>
                  <th scope="col" className="py-1.5 pr-3 font-medium">다시 읽음</th>
                  <th scope="col" className="py-1.5 font-medium">배포본</th>
                </tr>
              </thead>
              <tbody>
                {r.diff.map((d) => (
                  <tr key={d.acn} className="border-b border-slate-100 align-top last:border-0">
                    <td className="py-1.5 pr-3 tabular-nums">
                      {d.set ? (
                        <a href={url(`/set/${d.set}/report/${d.acn}/`)}
                           className="underline decoration-dotted hover:no-underline">{d.acn}</a>
                      ) : d.acn}
                    </td>
                    <td className="py-1.5 pr-3 text-slate-700">
                      {d.reread_ko?.length ? d.reread_ko.join(", ") : <span className="text-slate-400">없음</span>}
                    </td>
                    <td className="py-1.5 text-slate-700">
                      {d.shipped_ko?.length ? d.shipped_ko.join(", ") : <span className="text-slate-400">없음</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="card p-5">
        <h2 className="font-semibold">그래서 이 화면의 숫자를 어떻게 읽어야 하는가</h2>
        <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-slate-600">
          <li>
            <b>탐지 주체 {s.match_rate}%</b> 는 기관이 적어 둔 답과 맞춰 본 값입니다. 기준선 {s.baseline_rate}% 와
            건당 추출 {s.avg_predicted}개를 함께 보아야 합니다.
          </li>
          <li>
            <b>뚫린 방어와 순서</b> 는 대조할 답이 없습니다. 지금 화면에 보이는 그 값들은
            <b> 검증된 수치가 아니라 이 시스템이 읽은 결과</b>입니다. 근거 구절은 전부 붙어 있으니
            원문을 눌러 직접 확인하실 수 있습니다.
          </li>
          <li>
            <b>일반화 {g ? `${g.holdout.match_rate}%` : "—"}</b> 는 검증용 {hcAvail}건 중 {hcGot}건에서 잰 값입니다.
          </li>
        </ul>
      </section>
    </div>
  );
}
