interface Props {
  url: string;
  cta: string;
  tone: 'on-dark' | 'on-light';
}

export default function VisitLink({ url, cta, tone }: Props) {
  return (
    <a className={`vis ${tone}`} href={url} target="_blank" rel="noopener">
      {cta} <span className="ar" aria-hidden="true">↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
