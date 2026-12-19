import s from './Skeleton.module.css';

export type SkeletonShape = 'rows' | 'cards' | 'stats' | 'table' | 'form';

const Bar = ({w = '100%', h = 14, r = 8}: {w?: string | number; h?: number; r?: number}) =>
  <i className={s.bar} style={{width: w, height: h, borderRadius: r}} />;

/**
 * A shimmering placeholder shaped like the page that is loading, so the layout does not jump when the data arrives.
 * Pick the shape that matches the page: rows (lists), cards (course grids), stats (dashboards), table, form.
 */
export function Skeleton({shape = 'rows', count}: {shape?: SkeletonShape; count?: number}) {
  const n = (d: number) => Array.from({length: count ?? d}, (_, i) => i);
  return <div className={s.root} role="status" aria-busy="true" aria-live="polite">
    <span className={s.sr}>Loading…</span>
    {shape === 'rows' && <div className={s.rows}>{n(5).map(i => <div key={i} className={s.row}>
      <Bar w={46} h={46} r={14} />
      <div className={s.lines}><Bar w={`${58 - (i % 3) * 9}%`} h={16} /><Bar w={`${34 + (i % 2) * 14}%`} h={12} /></div>
      <Bar w={72} h={30} r={99} />
    </div>)}</div>}
    {shape === 'cards' && <div className={s.cards}>{n(6).map(i => <div key={i} className={s.card}>
      <Bar h={130} r={14} />
      <Bar w="78%" h={18} /><Bar w="46%" h={12} />
      <div className={s.cardFoot}><Bar w={80} h={12} /><Bar w={56} h={28} r={99} /></div>
    </div>)}</div>}
    {shape === 'stats' && <>
      <div className={s.stats}>{n(4).map(i => <div key={i} className={s.stat}><Bar w={36} h={36} r={12} /><Bar w="55%" h={30} r={10} /><Bar w="70%" h={12} /></div>)}</div>
      <div className={s.panel}><Bar w="30%" h={18} /><div className={s.chart}>{[40, 65, 50, 85, 60, 95, 70].map((h, i) => <Bar key={i} w="100%" h={h} r={8} />)}</div></div>
    </>}
    {shape === 'table' && <div className={s.table}>
      <div className={s.thead}>{[22, 14, 14, 10].map((w, i) => <Bar key={i} w={`${w}%`} h={12} />)}</div>
      {n(6).map(i => <div key={i} className={s.tr}><Bar w="26%" h={14} /><Bar w="14%" h={14} /><Bar w="12%" h={14} /><Bar w={64} h={26} r={99} /></div>)}
    </div>}
    {shape === 'form' && <div className={s.form}>{n(4).map(i => <div key={i} className={s.field}><Bar w={`${18 + (i % 2) * 8}%`} h={12} /><Bar h={i === 3 ? 110 : 48} r={14} /></div>)}<Bar w={170} h={48} r={14} /></div>}
  </div>;
}

export function PageSpinner() {
  return (
    <div className={s.spinnerWrap} role="status" aria-busy="true" aria-label="Loading">
      <span className={s.spinnerRing} aria-hidden="true" />
    </div>
  );
}
