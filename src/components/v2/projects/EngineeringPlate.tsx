// How a product is built: diagram, stats, decisions, testing, where models are
// used, and the stack. The plate keeps a light ground in both colour schemes,
// so its ink is fixed rather than taken from the page tokens.
import type { EngItem, Engineering } from '../../../data/engineering';
import type { Signature } from '../../../data/projectsV2';
import EngineeringDiagram from './EngineeringDiagram';

interface Props {
  engineering: Engineering;
  signature: Signature;
  /** Prefix for ids that must be unique on the page. */
  idBase: string;
  /** One below the case study's title: h2 on the routed page, h3 in the dialog. */
  heading: 'h2' | 'h3';
}

const INK = '#0d0d0c';
const BODY = '#2e2e2c';
const MUTED = '#51514a';
const LABEL = '#545049';
const RULE = '#dcd7ce';

const label = {
  margin: 0,
  fontSize: 12,
  fontWeight: 500,
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
  color: LABEL,
} as const;

function Item({ x }: { x: EngItem }) {
  return (
    <div data-in="rise" style={{ paddingTop: 18, borderTop: `1px solid ${RULE}` }}>
      <p style={{ margin: 0, fontSize: 16, fontWeight: 500, lineHeight: 1.4 }}>{x.t}</p>
      <p style={{ margin: '8px 0 0', fontSize: 15, lineHeight: 1.65, color: BODY }}>{x.b}</p>
    </div>
  );
}

export default function EngineeringPlate({ engineering: e, signature, idBase, heading: H }: Props) {
  return (
    <section aria-label="Engineering" className="mt-[140px]">
      <div className="lvi border-t border-ink pt-7" data-in="rise">
        <p className="m-0 text-meta font-medium tracking-[0.16em] uppercase text-muted">Engineering</p>
        <p className="m-0 text-[18px]/[1.78] text-ink-2">{e.lead}</p>
      </div>
      <div
        data-in="fig"
        style={{
          marginTop: 56,
          padding: 'clamp(28px, 5vw, 72px)',
          background: '#f4f2ec',
          color: INK,
          border: '1px solid #e2ded5',
        }}
      >
        {e.caption && (
          <figure style={{ margin: 0 }}>
            <div className="eqf" style={{ color: e.accent }}>
              <EngineeringDiagram signature={signature} id={`${idBase}-arrow`} />
            </div>
            <figcaption style={{ marginTop: 14, display: 'flex', gap: 16, fontSize: 15, lineHeight: 1.6, color: MUTED }}>
              <span className="font-display" style={{ flex: 'none', fontStyle: 'italic', color: e.accent }}>
                How it fits
              </span>
              {e.caption}
            </figcaption>
          </figure>
        )}

        {e.stats.length > 0 && (
          <div className="eqs" style={{ marginTop: 56, paddingTop: 32, borderTop: '1px solid #cfcabf' }}>
            {e.stats.map((s, i) => (
              <div key={s.l} data-stat data-in="rise" data-dl={i * 90}>
                <p className="font-display" style={{ margin: 0, fontSize: 'clamp(44px, 5vw, 64px)', lineHeight: 1, color: e.accent }}>
                  {s.v}
                </p>
                <p style={{ margin: '12px 0 0', fontSize: 14, lineHeight: 1.5, color: MUTED }}>{s.l}</p>
              </div>
            ))}
          </div>
        )}

        <p style={{ ...label, marginTop: e.caption || e.stats.length ? 72 : 0 }}>
          Decisions
        </p>
        <div className="eqd" style={{ marginTop: 24 }}>
          {e.decisions.map((x, i) => (
            <div key={x.t} data-decision data-in="rise" data-dl={i * 110}>
              <H className="font-display" style={{ margin: 0, fontWeight: 400, fontSize: 24, lineHeight: 1.25 }}>
                {x.t}
              </H>
              <p style={{ margin: '12px 0 0', fontSize: 15, lineHeight: 1.65, color: BODY }}>{x.b}</p>
            </div>
          ))}
        </div>

        <p style={{ ...label, marginTop: 72 }}>How it’s tested</p>
        <div className="eqd" style={{ marginTop: 24 }}>
          {e.testing.map((x) => (
            <Item key={x.t} x={x} />
          ))}
        </div>

        <div className="eqa" style={{ marginTop: 72 }}>
          <div>
            <p style={label}>Models in the product</p>
            <div style={{ display: 'grid', gap: 20, marginTop: 20 }}>
              {e.inApp.map((x) => (
                <Item key={x.t} x={x} />
              ))}
            </div>
          </div>
          <div>
            <p style={label}>Models in the building</p>
            <div style={{ display: 'grid', gap: 20, marginTop: 20 }}>
              {e.inBuild.map((x) => (
                <Item key={x.t} x={x} />
              ))}
            </div>
          </div>
        </div>

        <p style={{ ...label, marginTop: 72 }}>Built with</p>
        <div style={{ marginTop: 12 }}>
          {e.stack.map((r) => (
            <div key={r.layer} className="eqk" data-layer data-in="rise">
              <p style={{ margin: 0, fontSize: 14, color: MUTED }}>{r.layer}</p>
              <p style={{ margin: 0, fontSize: 16, fontWeight: 500, lineHeight: 1.5 }}>{r.tools}</p>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: MUTED }}>{r.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
