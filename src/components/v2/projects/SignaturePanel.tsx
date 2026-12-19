// The dark panel on a case study's cover that acts out what the product does.
// data-b / data-d / data-t drive motion.ts's playBuild; the panel stays dark in
// both themes.
import type { CSSProperties, JSX } from 'react';
import type { Signature } from '../../../data/projectsV2';

interface Props {
  signature: Signature;
  at: 'top' | 'bottom';
}

const heading: CSSProperties = {
  margin: 0,
  fontSize: 12,
  fontWeight: 500,
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  color: '#aaa59c',
};

const tick = (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="m2.5 7.5 3 3 6-7"></path>
  </svg>
);

const crumbRow: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '40px 1fr',
  padding: '11px 0',
  borderBottom: '1px solid #26261f',
  fontSize: 15,
};
const crumbNum: CSSProperties = { fontFamily: "'Bodoni Moda', serif", fontStyle: 'italic', color: '#6fd0c2' };

function Crumb() {
  const rows: Array<[string, string, string]> = [
    ['01', 'Crust', '820'],
    ['02', 'Alveoli', '1040'],
    ['03', 'Cell walls', '1260'],
    ['04', 'Air pockets', '1480'],
  ];
  return (
    <>
      <p style={heading}>Reading the crumb</p>
      <div style={{ position: 'relative', marginTop: 14, borderTop: '1px solid #3d3d36' }}>
        {rows.map(([n, label, d]) => (
          <div key={n} data-b="fade" data-d={d} style={crumbRow}>
            <span style={crumbNum}>{n}</span>
            {label}
          </div>
        ))}
        <div
          data-b="scan"
          data-d="760"
          data-t="1000"
          aria-hidden="true"
          style={{ position: 'absolute', left: -26, right: -26, top: '100%', height: 2, background: '#6fd0c2', opacity: 0 }}
        ></div>
      </div>
      <p
        data-b="pop"
        data-d="1780"
        style={{
          margin: '16px 0 0',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 12,
          fontWeight: 500,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          color: '#6fd0c2',
          transformOrigin: 'left center',
        }}
      >
        {tick}Verdict ready
      </p>
    </>
  );
}

function Sizer() {
  const pop: CSSProperties = { transformBox: 'fill-box', transformOrigin: 'center' };
  return (
    <>
      <p style={heading}>Your bag, their frame</p>
      <svg
        viewBox="0 0 260 226"
        width="100%"
        role="img"
        aria-label="A carry-on bag drawn inside an airline's cabin size limit, with width and height marked."
        style={{ display: 'block', marginTop: 12 }}
        fill="none"
      >
        <path data-b="draw" data-d="760" data-t="700" d="M60 20 H210 V190 H60 Z" stroke="#f4f2ec" strokeWidth="1.5"></path>
        <path
          data-b="draw"
          data-d="1120"
          data-t="800"
          d="M84 44 H186 Q194 44 194 52 V168 Q194 176 186 176 H84 Q76 176 76 168 V52 Q76 44 84 44 Z"
          stroke="#6fd0c2"
          strokeWidth="2"
        ></path>
        <path data-b="draw" data-d="1700" data-t="320" d="M118 44 V30 H152 V44" stroke="#6fd0c2" strokeWidth="2"></path>
        <circle data-b="pop" data-d="1900" cx="92" cy="182" r="6" stroke="#6fd0c2" strokeWidth="2" style={pop}></circle>
        <circle data-b="pop" data-d="1980" cx="178" cy="182" r="6" stroke="#6fd0c2" strokeWidth="2" style={pop}></circle>
        <path data-b="draw" data-d="2100" data-t="420" d="M226 44 V188 M222 44 H230 M222 188 H230" stroke="#aaa59c" strokeWidth="1"></path>
        <path data-b="draw" data-d="2200" data-t="420" d="M76 206 H194 M76 202 V210 M194 202 V210" stroke="#aaa59c" strokeWidth="1"></path>
        <text data-b="fade" data-d="2380" x="236" y="120" fill="#aaa59c" fontFamily="Archivo" fontSize="12">
          H
        </text>
        <text data-b="fade" data-d="2440" x="131" y="224" fill="#aaa59c" fontFamily="Archivo" fontSize="12">
          W
        </text>
      </svg>
      <p data-b="fade" data-d="2500" style={{ margin: '10px 0 0', fontSize: 15, lineHeight: 1.5, color: '#b0aba0' }}>
        Wheels included — the part a gate agent measures.
      </p>
    </>
  );
}

const vtRow: CSSProperties = {
  position: 'relative',
  display: 'flex',
  justifyContent: 'space-between',
  padding: '10px 0',
  borderBottom: '1px solid #26261f',
};
const strike: CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  top: '50%',
  height: 1,
  background: '#f4f2ec',
  transformOrigin: 'left',
};

function Vittles() {
  const dupes: Array<[string, string, string]> = [
    ['Ari', '860', '1380'],
    ['Jo', '960', '1520'],
    ['Max', '1060', '1660'],
  ];
  return (
    <>
      <p style={heading}>Group essentials</p>
      <div style={{ marginTop: 14, borderTop: '1px solid #3d3d36', fontSize: 15 }}>
        <div data-b="fade" data-d="760" style={vtRow}>
          <span>Peanut butter</span>
          <span style={{ color: '#b0aba0' }}>Sam</span>
        </div>
        {dupes.map(([who, d, s]) => (
          <div key={who} data-b="fade" data-d={d} style={{ ...vtRow, color: '#b0aba0' }}>
            <span>Peanut butter</span>
            <span>{who}</span>
            <span data-b="rule" data-d={s} aria-hidden="true" style={strike}></span>
          </div>
        ))}
        <div
          data-b="fade"
          data-d="1160"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0' }}
        >
          <span>Coffee</span>
          <span
            data-b="pop"
            data-d="1900"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#6fd0c2', transformOrigin: 'right center' }}
          >
            {tick}Ari
          </span>
        </div>
      </div>
    </>
  );
}

const SCOPE: Array<[string, number]> = [
  ['Weeknights', 760],
  ['Dinner parties', 880],
  ['Road trips', 980],
  ['Backpacking', 1065],
  ['Restrictions', 1135],
  ['Budgets', 1195],
  ['Confetti', 1245],
  ['Animal sounds', 1285],
  ['Gamification', 1320],
];

function MealTrip() {
  return (
    <>
      <p style={heading}>Scope, as it went</p>
      <div style={{ position: 'relative', marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {SCOPE.map(([label, d]) => (
          <span
            key={label}
            data-b="pop"
            data-d={d}
            style={{ border: '1px solid #3d3d36', padding: '6px 10px', fontSize: 13, color: '#dcd8cf' }}
          >
            {label}
          </span>
        ))}
        <span
          data-b="stamp"
          data-d="1500"
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            margin: '-22px 0 0 -110px',
            width: 220,
            boxSizing: 'border-box',
            padding: '10px 0',
            textAlign: 'center',
            background: '#0d0d0c',
            border: '2px solid #6fd0c2',
            color: '#6fd0c2',
            fontSize: 12,
            fontWeight: 500,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            transform: 'rotate(-6deg)',
          }}
        >
          Stopped before launch
        </span>
      </div>
    </>
  );
}

const BODIES: Record<Signature, () => JSX.Element> = {
  crumb: Crumb,
  sizer: Sizer,
  vittles: Vittles,
  mealtrip: MealTrip,
};

export default function SignaturePanel({ signature, at }: Props) {
  const Body = BODIES[signature];
  return (
    <div
      className="sig"
      data-x="1"
      data-b="wipe"
      data-d="560"
      data-at={at}
      style={{
        position: 'absolute',
        right: 40,
        bottom: 40,
        width: 340,
        boxSizing: 'border-box',
        background: '#0d0d0c',
        color: '#f4f2ec',
        padding: '24px 26px 26px',
      }}
    >
      <Body />
    </div>
  );
}
