// A product's palette and type, set on that product's own ground. The plate
// fonts are loaded by the case-study page head (PLATE_FONTS).
import type { Identity } from '../../../data/projectsV2';

export const PLATE_FONTS =
  'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;1,9..144,400&family=Instrument+Sans:wght@400;500;600&family=Instrument+Serif&family=Inter:wght@400;500;600&family=Manrope:wght@500;800&family=Playfair+Display:ital@0;1&display=swap';

interface Props {
  identity: Identity;
}

export default function IdentityPlate({ identity: idn }: Props) {
  return (
    <section aria-label="Palette and type" className="mt-[140px]">
      <div className="lvi border-t border-ink pt-7" data-in="rise">
        <p className="m-0 text-meta font-medium tracking-[0.16em] uppercase text-muted">Palette &amp; type</p>
        <p className="m-0 text-[18px]/[1.78] text-ink-2">{idn.lead}</p>
      </div>
      <div
        data-in="fig"
        style={{
          marginTop: 56,
          padding: 'clamp(28px, 5vw, 72px)',
          background: idn.bg,
          color: idn.ink,
          border: `1px solid ${idn.rule}`,
        }}
      >
        <div className="idt">
          {idn.type.map((t, i) => (
            <div key={t.name} data-specimen={t.role} data-in="rise" data-dl={i * 140}>
              <p
                aria-hidden="true"
                style={{
                  margin: 0,
                  fontFamily: t.family,
                  fontWeight: t.weight,
                  letterSpacing: t.track,
                  fontSize: 'clamp(96px, 12vw, 168px)',
                  lineHeight: 0.9,
                  color: t.glyphColor,
                }}
              >
                Aa
              </p>
              <div
                style={{
                  marginTop: 28,
                  paddingTop: 16,
                  borderTop: `1px solid ${idn.rule}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 16,
                  alignItems: 'baseline',
                }}
              >
                <p style={{ margin: 0, fontFamily: t.family, fontWeight: t.weight, fontSize: 26, letterSpacing: t.track }}>
                  {t.name}
                </p>
                <p
                  style={{ margin: 0, fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', color: idn.muted }}
                >
                  {t.role}
                </p>
              </div>
              <p style={{ margin: '10px 0 0', fontSize: 15, lineHeight: 1.6, color: idn.muted }}>{t.use}</p>
              <p
                style={{
                  margin: '24px 0 0',
                  fontFamily: t.family,
                  fontWeight: t.weight,
                  fontStyle: t.sampleStyle,
                  letterSpacing: t.track,
                  fontSize: t.sampleSize,
                  lineHeight: 1.2,
                }}
              >
                {t.sample}
              </p>
            </div>
          ))}
        </div>
        <div className="idc" style={{ marginTop: 64 }}>
          {idn.colors.map((c, i) => (
            <div key={c.hex + c.name} data-in="rise" data-dl={i * 70}>
              <div
                data-swatch={c.hex}
                style={{ aspectRatio: '3 / 4', background: c.hex, boxShadow: `inset 0 0 0 1px ${idn.rule}` }}
              ></div>
              <p style={{ margin: '14px 0 0', fontSize: 14, fontWeight: 500 }}>{c.name}</p>
              <p style={{ margin: '2px 0 0', fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 12, color: idn.muted }}>
                {c.hex}
              </p>
              <p style={{ margin: '8px 0 0', fontSize: 13, lineHeight: 1.45, color: idn.muted }}>{c.role}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
