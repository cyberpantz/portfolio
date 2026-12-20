// "How it fits": one hand-drawn diagram per product, in a 1000-wide viewBox.
// Boxes drawn in currentColor take the product's accent from the wrapper.
// Marker ids carry the project id because every case study shares one page.
import type { Signature } from '../../../data/projectsV2';

interface Props {
  signature: Signature;
  /** Unique per page; used for the arrowhead marker. */
  id: string;
}

export default function EngineeringDiagram({ signature, id }: Props) {
  if (signature === 'vittles')
    return (
      <svg viewBox="0 0 1000 290" role="img" aria-label="Every model call passes through the API: the job’s model is looked up, the budget checked and names removed before Claude, GPT or Gemini is called, and the cost is recorded after.">
        <defs>
          <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="#0d0d0c" />
          </marker>
        </defs>
        <rect x="20" y="115" width="120" height="60" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="80" y="150" textAnchor="middle" fontSize="15" fill="#0d0d0c">
          Browser
        </text>
        <line x1="140" y1="145" x2="188" y2="145" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <text x="164" y="134" textAnchor="middle" fontSize="12" fill="#6b675e">
          page
        </text>
        <rect x="190" y="115" width="150" height="60" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="265" y="141" textAnchor="middle" fontSize="15" fill="#0d0d0c">
          Web server
        </text>
        <text x="265" y="161" textAnchor="middle" fontSize="12" fill="#6b675e">
          never calls a model
        </text>
        <line x1="340" y1="145" x2="393" y2="145" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <text x="367" y="134" textAnchor="middle" fontSize="12" fill="#6b675e">
          session
        </text>
        <rect x="395" y="30" width="385" height="245" fill="none" stroke="currentColor" strokeWidth="2" />
        <text x="415" y="58" fontSize="15" fontWeight="500" fill="currentColor">
          API
        </text>
        <rect x="415" y="80" width="105" height="56" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="467" y="103" textAnchor="middle" fontSize="14" fill="#0d0d0c">
          Job
        </text>
        <text x="467" y="122" textAnchor="middle" fontSize="12" fill="#6b675e">
          model, price cap
        </text>
        <line x1="520" y1="108" x2="533" y2="108" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <rect x="535" y="80" width="105" height="56" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="587" y="103" textAnchor="middle" fontSize="14" fill="#0d0d0c">
          Budget
        </text>
        <text x="587" y="122" textAnchor="middle" fontSize="12" fill="#6b675e">
          or paused
        </text>
        <line x1="640" y1="108" x2="653" y2="108" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <rect x="655" y="80" width="105" height="56" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="707" y="103" textAnchor="middle" fontSize="14" fill="#0d0d0c">
          Scrub
        </text>
        <text x="707" y="122" textAnchor="middle" fontSize="12" fill="#6b675e">
          names, contacts
        </text>
        <rect x="415" y="190" width="345" height="56" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="587" y="213" textAnchor="middle" fontSize="14" fill="#0d0d0c">
          Cost ledger
        </text>
        <text x="587" y="232" textAnchor="middle" fontSize="12" fill="#6b675e">
          tokens, dollars, prompt version
        </text>
        <line x1="587" y1="190" x2="587" y2="138" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <text x="596" y="168" fontSize="12" fill="#6b675e">
          spend so far
        </text>
        <path d="M760 108H812M812 82V202" fill="none" stroke="#0d0d0c" />
        <line x1="812" y1="82" x2="828" y2="82" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <line x1="812" y1="142" x2="828" y2="142" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <line x1="812" y1="202" x2="828" y2="202" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <rect x="830" y="60" width="150" height="44" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="905" y="87" textAnchor="middle" fontSize="14" fill="#0d0d0c">
          Claude
        </text>
        <rect x="830" y="120" width="150" height="44" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="905" y="147" textAnchor="middle" fontSize="14" fill="#0d0d0c">
          GPT
        </text>
        <rect x="830" y="180" width="150" height="44" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="905" y="207" textAnchor="middle" fontSize="14" fill="#0d0d0c">
          Gemini
        </text>
        <path d="M905 224V262H600V248" fill="none" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <text x="790" y="256" fontSize="12" fill="#6b675e">
          tokens used
        </text>
      </svg>
    );
  if (signature === 'crumb')
    return (
      <svg viewBox="0 0 1000 310" role="img" aria-label="A reply from Claude is parsed by the API with the same steps the browser uses, from one shared package, so the browser only receives replies it can draw.">
        <defs>
          <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="#0d0d0c" />
          </marker>
        </defs>
        <rect x="20" y="95" width="120" height="60" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="80" y="121" textAnchor="middle" fontSize="15" fill="#0d0d0c">
          Claude
        </text>
        <text x="80" y="141" textAnchor="middle" fontSize="12" fill="#6b675e">
          as Lev
        </text>
        <line x1="140" y1="125" x2="188" y2="125" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <text x="164" y="114" textAnchor="middle" fontSize="12" fill="#6b675e">
          reply
        </text>
        <rect x="190" y="40" width="330" height="170" fill="none" stroke="#0d0d0c" />
        <text x="210" y="66" fontSize="15" fontWeight="500" fill="#0d0d0c">
          API
        </text>
        <rect x="210" y="90" width="66" height="44" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="243" y="117" textAnchor="middle" fontSize="12" fill="#0d0d0c">
          remark
        </text>
        <rect x="286" y="90" width="66" height="44" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="319" y="117" textAnchor="middle" fontSize="12" fill="#0d0d0c">
          rehype
        </text>
        <rect x="362" y="90" width="66" height="44" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="395" y="117" textAnchor="middle" fontSize="12" fill="#0d0d0c">
          sanitise
        </text>
        <rect x="438" y="90" width="66" height="44" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="471" y="117" textAnchor="middle" fontSize="12" fill="#0d0d0c">
          parse
        </text>
        <text x="210" y="172" fontSize="12" fill="#6b675e">
          Each reply logged as valid or not
        </text>
        <line x1="520" y1="125" x2="598" y2="125" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <text x="559" y="114" textAnchor="middle" fontSize="12" fill="#6b675e">
          streamed
        </text>
        <rect x="600" y="40" width="380" height="170" fill="none" stroke="#0d0d0c" />
        <text x="620" y="66" fontSize="15" fontWeight="500" fill="#0d0d0c">
          Browser
        </text>
        <rect x="620" y="90" width="66" height="44" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="653" y="117" textAnchor="middle" fontSize="12" fill="#0d0d0c">
          remark
        </text>
        <rect x="696" y="90" width="66" height="44" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="729" y="117" textAnchor="middle" fontSize="12" fill="#0d0d0c">
          rehype
        </text>
        <rect x="772" y="90" width="66" height="44" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="805" y="117" textAnchor="middle" fontSize="12" fill="#0d0d0c">
          sanitise
        </text>
        <rect x="848" y="90" width="66" height="44" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="881" y="117" textAnchor="middle" fontSize="12" fill="#0d0d0c">
          parse
        </text>
        <text x="620" y="172" fontSize="12" fill="#6b675e">
          Then draws the chart, schedule or recipe
        </text>
        <rect x="190" y="250" width="790" height="48" fill="none" stroke="currentColor" strokeWidth="2" />
        <text x="585" y="279" textAnchor="middle" fontSize="14" fill="currentColor">
          Shared package: one list of blocks, one parser
        </text>
        <line x1="355" y1="250" x2="355" y2="212" stroke="currentColor" markerEnd={`url(#${id})`} />
        <text x="365" y="236" fontSize="12" fill="#6b675e">
          imported by both
        </text>
        <line x1="790" y1="250" x2="790" y2="212" stroke="currentColor" markerEnd={`url(#${id})`} />
      </svg>
    );
  if (signature === 'sizer')
    return (
      <svg viewBox="0 0 1000 300" role="img" aria-label="Cited airline records feed one fit engine, which runs at build time for every bag page and in the browser for the traveller’s own trip, with saved verdicts replayed against it on every change.">
        <defs>
          <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="#0d0d0c" />
          </marker>
        </defs>
        <rect x="20" y="110" width="150" height="64" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="95" y="137" textAnchor="middle" fontSize="15" fill="#0d0d0c">
          Research
        </text>
        <text x="95" y="157" textAnchor="middle" fontSize="12" fill="#6b675e">
          airline pages, cited
        </text>
        <line x1="170" y1="142" x2="213" y2="142" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <rect x="215" y="110" width="170" height="64" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="300" y="137" textAnchor="middle" fontSize="15" fill="#0d0d0c">
          Records
        </text>
        <text x="300" y="157" textAnchor="middle" fontSize="12" fill="#6b675e">
          no source, no publish
        </text>
        <line x1="385" y1="142" x2="428" y2="142" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <rect x="430" y="96" width="190" height="92" fill="#fcfbf9" stroke="currentColor" strokeWidth="2" />
        <text x="525" y="135" textAnchor="middle" fontSize="15" fontWeight="500" fill="currentColor">
          Fit engine
        </text>
        <text x="525" y="157" textAnchor="middle" fontSize="12" fill="#6b675e">
          no pages, files or units
        </text>
        <rect x="430" y="236" width="190" height="52" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="525" y="267" textAnchor="middle" fontSize="13" fill="#0d0d0c">
          Saved verdicts
        </text>
        <line x1="525" y1="236" x2="525" y2="190" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <text x="534" y="217" fontSize="12" fill="#6b675e">
          replayed on every change
        </text>
        <line x1="620" y1="125" x2="698" y2="94" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <line x1="620" y1="160" x2="698" y2="200" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <rect x="700" y="60" width="280" height="64" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="720" y="87" fontSize="15" fill="#0d0d0c">
          At build
        </text>
        <text x="720" y="107" fontSize="12" fill="#6b675e">
          a verdict on every bag page
        </text>
        <rect x="700" y="170" width="280" height="64" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="720" y="197" fontSize="15" fill="#0d0d0c">
          In the browser
        </text>
        <text x="720" y="217" fontSize="12" fill="#6b675e">
          the same engine, on your trip
        </text>
      </svg>
    );
  if (signature === 'mealtrip')
    return (
      <svg viewBox="0 0 1000 300" role="img" aria-label="Three facts about each food, its USDA food group, its allergens and its animal products, go through one set of rules that gives six diet tags, which the food and recipe cards and the diet filters in search read.">
        <defs>
          <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="#0d0d0c" />
          </marker>
        </defs>
        <rect x="20" y="40" width="180" height="60" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="110" y="66" textAnchor="middle" fontSize="15" fill="#0d0d0c">
          Food group
        </text>
        <text x="110" y="86" textAnchor="middle" fontSize="12" fill="#6b675e">
          USDA
        </text>
        <line x1="200" y1="70" x2="268" y2="150" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <rect x="20" y="120" width="180" height="60" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="110" y="146" textAnchor="middle" fontSize="15" fill="#0d0d0c">
          Allergens
        </text>
        <text x="110" y="166" textAnchor="middle" fontSize="12" fill="#6b675e">
          coconut on its own
        </text>
        <line x1="200" y1="150" x2="268" y2="150" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <rect x="20" y="200" width="180" height="60" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="110" y="226" textAnchor="middle" fontSize="15" fill="#0d0d0c">
          Animal products
        </text>
        <text x="110" y="246" textAnchor="middle" fontSize="12" fill="#6b675e">
          meat, pork, fish, dairy
        </text>
        <line x1="200" y1="230" x2="268" y2="150" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <rect x="270" y="100" width="200" height="100" fill="#fcfbf9" stroke="currentColor" strokeWidth="2" />
        <text x="370" y="146" textAnchor="middle" fontSize="15" fontWeight="500" fill="currentColor">
          Diet rules
        </text>
        <text x="370" y="166" textAnchor="middle" fontSize="12" fill="#6b675e">
          one set, per food group
        </text>
        <line x1="470" y1="150" x2="528" y2="150" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <rect x="530" y="56" width="270" height="188" fill="none" stroke="#0d0d0c" />
        <rect x="545" y="78" width="115" height="36" rx="18" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="602" y="101" textAnchor="middle" fontSize="13" fill="#0d0d0c">
          Vegan
        </text>
        <rect x="670" y="78" width="115" height="36" rx="18" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="727" y="101" textAnchor="middle" fontSize="13" fill="#0d0d0c">
          Vegetarian
        </text>
        <rect x="545" y="128" width="115" height="36" rx="18" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="602" y="151" textAnchor="middle" fontSize="13" fill="#0d0d0c">
          Pescatarian
        </text>
        <rect x="670" y="128" width="115" height="36" rx="18" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="727" y="151" textAnchor="middle" fontSize="13" fill="#0d0d0c">
          Gluten-free
        </text>
        <rect x="545" y="178" width="115" height="36" rx="18" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="602" y="201" textAnchor="middle" fontSize="13" fill="#0d0d0c">
          Dairy-free
        </text>
        <rect x="670" y="178" width="115" height="36" rx="18" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="727" y="201" textAnchor="middle" fontSize="13" fill="#0d0d0c">
          Nut-free
        </text>
        <text x="545" y="270" fontSize="12" fill="#6b675e">
          no one tags these by hand
        </text>
        <line x1="800" y1="150" x2="828" y2="105" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <line x1="800" y1="150" x2="828" y2="195" stroke="#0d0d0c" markerEnd={`url(#${id})`} />
        <rect x="830" y="75" width="150" height="60" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="905" y="101" textAnchor="middle" fontSize="14" fill="#0d0d0c">
          Food cards
        </text>
        <text x="905" y="121" textAnchor="middle" fontSize="12" fill="#6b675e">
          and recipes
        </text>
        <rect x="830" y="165" width="150" height="60" fill="#fcfbf9" stroke="#0d0d0c" />
        <text x="905" y="191" textAnchor="middle" fontSize="14" fill="#0d0d0c">
          Search
        </text>
        <text x="905" y="211" textAnchor="middle" fontSize="12" fill="#6b675e">
          filtered by diet
        </text>
      </svg>
    );
  return null;
}
