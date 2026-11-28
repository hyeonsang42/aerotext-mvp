import { url } from "@/lib/path";
import { setKo } from "@/lib/sets";
import { getSets, getIndex } from "@/lib/data";
import { SetIcon } from "@/app/Art";
import { Photo, SET_PHOTO } from "@/app/Photo";

export function generateStaticParams() {
  return getSets().map((s) => ({ set: s.set }));
}

/** 보고서 목록 */
export default function SetPage({ params }) {
  const meta = getSets().find((s) => s.set === params.set);
  const rows = getIndex(params.set);

  // 성공 기준 4항이 묻는 것: "이 세트에서 가장 자주 마지막 차단선이 된 방어".
  // 집계·검색 화면에도 같은 구역이 있지만 그쪽은 세트 필터를 눌러야 바뀌는
  // 클라이언트 집계라 세트별 답에 URL 이 없다. 모델 조회 시험에서 세 번 다
  // "세트별 값을 찾지 못했다" 가 나온 이유가 그것이었다. 서버에서 미리 센다.
  const lastCount = {};
  for (const r of rows) {
    if (r.last_line) lastCount[r.last_line] = (lastCount[r.last_line] || 0) + 1;
  }
  const lastLines = Object.entries(lastCount).sort((a, b) => b[1] - a[1]);
  const withLast = rows.filter((r) => r.last_line).length;

  return (
    <div className="space-y-6">
      <nav className="text-sm text-slate-500">
        <a href={url("/")} className="hover:underline">세트 선택</a>
        <span className="mx-2">/</span>
        <span className="text-slate-900">{setKo(meta.set)}</span>
      </nav>

      <Photo name={SET_PHOTO[meta.set]} className="h-40 rounded-lg border border-slate-200 sm:h-48" />

      <section className="flex items-start gap-4">
        <SetIcon set={meta.set} className="mt-1 h-8 w-8 shrink-0 text-slate-400" />
        <div>
        <h1 className="text-[1.35rem] font-bold">{setKo(meta.set)}</h1>
        <p className="mt-1 text-sm text-slate-600">
          보고 {meta.records}건 · 추출 항목 {meta.items}개 · 기준표 {meta.rubric_version} ·
          프롬프트 {meta.prompt_version} · {meta.extracted_at}
        </p>
        </div>
      </section>

      {lastLines.length > 0 && (
        <section className="card p-5">
          <h2 className="font-semibold">이 세트에서 가장 자주 마지막 차단선이 된 방어</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
            마지막 차단선이란 한 보고의 시퀀스에서 <b>맨 마지막에 작동한 해소·복구 층위 방어</b>입니다.
            그것이 없었다면 뒤에 받아 줄 것이 없었다는 뜻입니다.
            {" "}<b>{setKo(meta.set)} 세트 {meta.records}건만</b> 센 값이고,
            마지막 차단선이 기록된 보고는 {withLast}건입니다.
          </p>
          <ol className="mt-3 space-y-1.5 text-[13px]">
            {lastLines.map(([k, n], i) => (
              <li key={k} className="grid grid-cols-[1.2rem_10rem_1fr_3.5rem] items-center gap-2">
                <span className="tabular-nums text-slate-400">{i + 1}</span>
                <span className={`truncate ${i === 0 ? "font-semibold text-slate-800" : "text-slate-700"}`}>{k}</span>
                <span className="flex h-3 rounded-sm bg-slate-100">
                  <span className="bar h-full rounded-r-[4px]"
                        style={{ width: `${(n / lastLines[0][1]) * 100}%`, background: "#059669" }} />
                </span>
                <span className="text-right tabular-nums text-slate-500">{n}건</span>
              </li>
            ))}
          </ol>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
            세트마다 1위가 다릅니다. 집계·검색 화면의 같은 구역은 조건을 걸지 않으면
            세 세트를 합친 값을 보여주므로 이 세트의 답으로 쓰면 안 됩니다.
          </p>
        </section>
      )}

      <section className="overflow-x-auto card">
        <table className="w-full text-left text-[13px]">
          <caption className="sr-only">이 세트의 보고 목록. 접수번호, 요약, 추출한 방어 수</caption>
          <thead className="thead border-b border-slate-900/10 text-xs">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium">접수번호</th>
              <th scope="col" className="px-4 py-2 font-medium">요약</th>
              <th scope="col" className="px-4 py-2 font-medium">위협</th>
              <th scope="col" className="px-4 py-2 font-medium">탐지 주체</th>
              <th scope="col" className="px-4 py-2 text-center font-medium">방어</th>
              <th scope="col" className="px-4 py-2 text-center font-medium">대조</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.acn} className="border-b hair last:border-0 hover:bg-slate-50">
                <td className="whitespace-nowrap px-4 py-3 align-top">
                  <a
                    href={url(`/set/${params.set}/report/${r.acn}/`)}
                    className="quiet font-medium text-[var(--accent)] underline decoration-1 hover:text-cyan-800"
                  >
                    {r.acn}
                  </a>
                </td>
                <td className="max-w-md px-4 py-3 align-top text-slate-700">{r.synopsis}</td>
                <td className="px-4 py-3 align-top text-slate-600">{r.threats.join(", ") || "서술 없음"}</td>
                <td className="px-4 py-3 align-top text-slate-600">{r.detectors.join(", ") || "서술 없음"}</td>
                <td className="whitespace-nowrap px-4 py-3 text-center align-top tabular-nums">
                  <span className="text-slate-700">{r.n_worked}</span>
                  <span className="mx-1 text-slate-300">/</span>
                  <span className={r.n_breached ? "font-semibold text-rose-700" : "text-slate-400"}>
                    {r.n_breached}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-center align-top">
                  <Status value={r.detector_status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p className="text-xs leading-relaxed text-slate-500">
        방어 칸은 작동한 방어 / 뚫린 방어의 개수입니다. 대조 칸은 추출한 탐지 주체와 기관 코딩
        Detector 필드의 비교 결과이며, 뚫린 방어와 발생 순서는 대조할 코딩 필드가 없어 자동 채점되지
        않습니다.
      </p>
    </div>
  );
}

export function Status({ value }) {
  const style =
    value === "일치"
      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
      : value === "불일치"
      ? "border-rose-300 bg-rose-50 text-rose-800"
      : "border-slate-300 bg-slate-50 text-slate-600";
  return (
    <span className={`inline-block rounded border px-1.5 py-0.5 text-[11px] ${style}`}>{value}</span>
  );
}
