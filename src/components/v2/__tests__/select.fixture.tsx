import { useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import Select from '../Select';

const WHEN = ['Now', 'Within a month', 'This quarter', 'Exploring for later'];

function Fixture() {
  const [pick, setPick] = useState('b');
  return (
    <form id="f">
      <label htmlFor="when">Starting when</label>
      <Select id="when" name="timeline" options={WHEN} defaultValue="Within a month" />
      <label htmlFor="pick">Share of</label>
      <Select id="pick" options={[{ value: 'a', label: 'Wages' }, { value: 'b', label: 'Payroll' }]} value={pick} onChange={setPick} />
      <output id="picked">{pick}</output>
      <button type="button" id="elsewhere">elsewhere</button>
    </form>
  );
}

const root = document.getElementById('root')!;
root.innerHTML = renderToString(<Fixture />);
(window as unknown as { __ssr: string }).__ssr = root.innerHTML;
if (!location.search.includes('nojs')) hydrateRoot(root, <Fixture />);
