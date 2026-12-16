import { DIM, FONT, INK, LINE, TAU, label } from './kit/draw.js';
import { seeded, seedOf } from './kit/seeded.js';

export const about = {
  label: 'Three stages in three cities showing the same sentence at the same moment',
  caption:
    'Each stage works out the line from the clock alone, with no message passed between them. Scenes and their lengths follow the project, and a new line starts every seven seconds here.',
  controls: [{ id: 'shift', type: 'range', label: 'Minutes from now', min: -60, max: 60, value: 0 }],
};

const EPOCH = Date.UTC(2025, 0, 1);
const INTRO = 9000;
const APPLAUSE = 3500;
const OUTRO = 7000;
const LINE_MS = 7000;
const CITIES = [
  ['Lagos', 1],
  ['Lima', -5],
  ['Osaka', 9],
];
const TOPICS = {
  ai: {
    templates: [
      "This isn't just a #noun#, it's a #adjective# #noun# for the agentic enterprise.",
      "With #product#, we're not #verbing# software, we're #verbing# intelligence itself.",
      'We #verb# #nounPlural# so #audience# can finally #verb# at the speed of thought.',
      'Our #adjective# #noun# is how #audience# finally #verb# the #noun#.',
      "Today we're #verbing# the #adjective# #noun# that powers #buzzphrase#.",
      'Imagine a #noun# that can #verb#, #verb#, and #verb# without a human in the loop.',
      'Our #adjective# #noun# is how #audience# finally #verb# the #noun#.',
      'From #noun# to #noun#, #product# is the #adjective# layer your stack has been missing.',
    ],
    nouns: [
      'large language model',
      'foundation model',
      'frontier model',
      'reasoning model',
      'reasoning engine',
      'reasoning substrate',
      'neural network',
      'transformer',
      'attention mechanism',
      'embedding',
    ],
    adjectives: [
      'agentic',
      'generative',
      'autonomous',
      'intelligent',
      'cognitive',
      'self-improving',
      'self-healing',
      'self-supervised',
      'multimodal',
      'frontier',
    ],
    verbs: [
      'orchestrate',
      'automate',
      'accelerate',
      'supercharge',
      'democratize',
      'operationalize',
      'productionize',
      'train',
      'generate',
    ],
    buzzphrases: [
      'agentic enterprise',
      'agentic workflow',
      'agentic AI',
      'the agentic era',
      'year of the agent',
      'human in the loop',
    ],
    prefixes: ['Hyper', 'Neura', 'Cogni', 'Synth', 'Auto', 'Omni', 'Infini', 'Sentio'],
    stems: ['Mind', 'Brain', 'Synapse', 'Cortex', 'Forge', 'Flow', 'Grid', 'Spark', 'Pulse', 'Loop'],
  },
  cloud: {
    templates: [
      "We're abstracting away #buzzphrase# so your teams can #verb# at the speed of thought.",
      'With #product#, every developer gets a #adjective# #noun# out of the box.',
      '#product# lets you #verb# #nounPlural# without ever touching a #noun#.',
      'Imagine a world where your #nounPlural# #verb# themselves while you sleep.',
      'We took #buzzphrase# out of #noun# so you can focus on what matters.',
      "This isn't just another #noun#, it's a #adjective# #noun# for the #adjective# era.",
      'We believe the future is #adjective#, #adjective#, and fully #adjective#.',
      'Stop #verbing# #nounPlural# by hand and let #product# #verb# them for you.',
    ],
    nouns: [
      'cloud',
      'hyperscaler',
      'Kubernetes',
      'cluster',
      'node',
      'pod',
      'container',
      'container runtime',
      'container image',
      'registry',
    ],
    adjectives: [
      'cloud-native',
      'cloud-first',
      'serverless',
      'containerized',
      'Kubernetes-native',
      'declarative',
      'immutable',
      'ephemeral',
      'stateless',
      'stateful',
    ],
    verbs: [
      'orchestrate',
      'containerize',
      'deploy',
      'ship',
      'autoscale',
      'automate',
      'decouple',
      'modernize',
      'migrate',
    ],
    buzzphrases: [
      'digital transformation',
      'single pane of glass',
      'single source of truth',
      'developer self-service',
      'golden path',
      'paved road',
    ],
    prefixes: ['Hyper', 'Auto', 'Edge', 'Flux', 'Octo', 'Nimbus', 'Strato'],
    stems: ['Flow', 'Forge', 'Mesh', 'Grid', 'Scale', 'Stack', 'Deck', 'Helm', 'Pilot', 'Drift'],
  },
};
const AUDIENCE = [
  'builders',
  'operators',
  'leaders',
  'founders',
  'innovators',
  'developers',
  'engineers',
  'teams',
];
const SUFFIXES = ['Labs', 'Systems', 'Technologies', 'Dynamics', 'Works', 'Networks', 'Studio', 'Protocol'];

const hash32 = (n) => {
  let x = (n ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return (x ^ (x >>> 15)) >>> 0;
};
const speakingMs = (index) => 8 * 60000 + (hash32(index) % (4 * 60000));
const unitMs = (index) => INTRO + APPLAUSE + OUTRO + speakingMs(index);

let anchor = { index: 0, start: EPOCH };
/* The scene live at a wall-clock instant: its index and start, walking from a cached anchor. */
function locate(now) {
  let { index, start } = anchor;
  while (start > now && index > 0) start -= unitMs(--index);
  while (start + unitMs(index) <= now) start += unitMs(index++);
  anchor = { index, start };
  return { index, start };
}

const plural = (w) =>
  /(s|x|ch|sh)$/.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : `${w}s`;
const third = (w) => plural(w);
const gerund = (w) =>
  /e$/.test(w)
    ? `${w.slice(0, -1)}ing`
    : /^[^aeiou]*[aeiou][^aeiouwxy]$/.test(w)
      ? `${w}${w.at(-1)}ing`
      : `${w}ing`;

/* The sentence for a scene and line number, the same wherever and whenever it is asked. */
function sentence(index, line) {
  const scene = seeded(seedOf(`keynote:${index}`));
  const topic = TOPICS[scene.pick(['ai', 'cloud'])];
  const product = scene.pick(topic.prefixes) + scene.pick(topic.stems);
  const rng = seeded(seedOf(`keynote:${index}:${line}`));
  const slots = {
    noun: () => rng.pick(topic.nouns),
    nounPlural: () => plural(rng.pick(topic.nouns)),
    adjective: () => rng.pick(topic.adjectives),
    verb: () => rng.pick(topic.verbs),
    verbs: () => third(rng.pick(topic.verbs)),
    verbing: () => gerund(rng.pick(topic.verbs)),
    audience: () => rng.pick(AUDIENCE),
    buzzphrase: () => rng.pick(topic.buzzphrases),
    product: () => product,
  };
  const text = rng.pick(topic.templates).replace(/#(\w+)#/g, (_, name) => slots[name]());
  return { text, product };
}

/* What a stage shows at an instant: the live line, or a short note for the intro and applause. */
function moment(now) {
  const { index, start } = locate(now);
  const into = now - start;
  const speaking = into - INTRO - APPLAUSE;
  if (speaking < 0)
    return { index, text: into < INTRO ? 'Please welcome our next speaker.' : 'Applause.', line: 0 };
  if (speaking > speakingMs(index)) return { index, text: 'Thank you, everyone.', line: 0 };
  const line = Math.floor(speaking / LINE_MS);
  return { index, line: line + 1, ...sentence(index, line) };
}

const clock = (now, hours) => new Date(now + hours * 3600000).toISOString().slice(11, 19);

export default ({ card }) => {
  let shift = 0;
  const now = () => Date.now() + shift * 60000;
  return {
    set(id, value) {
      shift = value;
    },
    read() {
      const m = moment(now());
      return m.line
        ? `Scene ${m.index.toLocaleString('en-US')}, line ${m.line}`
        : `Scene ${m.index.toLocaleString('en-US')}`;
    },
    draw(g, w, h, t, accent) {
      const frame = now();
      const rowHeight = h / 3;
      const small = w < 500;
      const size = card ? 0 : small ? 15 : 20;
      CITIES.forEach(([city, hours], row) => {
        const m = moment(frame);
        const top = row * rowHeight;
        const cy = top + rowHeight / 2;
        const gx = card ? 28 : small ? 34 : 56;
        const wave = Math.sin(t * 2.4 + row * 1.7) * 0.5;
        g.strokeStyle = INK;
        g.lineWidth = card ? 1.6 : 2;
        const s = card ? 0.7 : small ? 0.8 : 1;
        g.beginPath();
        g.arc(gx, cy - 18 * s, 7 * s, 0, TAU);
        g.moveTo(gx, cy - 11 * s);
        g.lineTo(gx, cy + 10 * s);
        g.moveTo(gx, cy - 6 * s);
        g.lineTo(gx - 14 * s, cy + 4 * s);
        g.moveTo(gx, cy - 6 * s);
        g.lineTo(gx + 15 * s * Math.cos(wave), cy - 8 * s + 12 * s * Math.sin(wave));
        g.stroke();
        g.strokeStyle = LINE;
        g.beginPath();
        g.moveTo(gx - 24 * s, cy + 22 * s);
        g.lineTo(gx + 24 * s, cy + 22 * s);
        g.stroke();
        if (card) {
          const words = m.text.split(' ');
          let x = 56;
          let y = cy - 8;
          for (const word of words) {
            const span = word.length * 4.2;
            if (x + span > w - 10) ((x = 56), (y += 10));
            g.strokeStyle = m.product && word.includes(m.product.slice(0, 4)) ? accent : DIM;
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + span - 2.5, y);
            g.stroke();
            x += span + 2;
          }
          return;
        }
        const x = gx + (small ? 32 : 48);
        label(g, `${city}  ${clock(frame, hours)}`, x, top + 22, { size: 14, color: DIM, align: 'left' });
        const at = m.product ? m.text.indexOf(m.product) : -1;
        let line = '';
        let y = top + 22 + size * 1.5;
        let offset = 0;
        const maxWidth = w - x - 12;
        g.font = `500 ${size}px ${FONT}`;
        const run = (text, color, x0) => label(g, text, x0, y, { size, color, align: 'left' });
        const place = [];
        for (const word of m.text.split(' ')) {
          const next = line ? `${line} ${word}` : word;
          if (line && g.measureText(next).width > maxWidth)
            (place.push([line, offset]), (offset += line.length + 1), (line = word));
          else line = next;
        }
        place.push([line, offset]);
        for (const [text, start] of place) {
          const [a, b] = [at - start, at - start + (m.product?.length ?? 0)];
          if (at < 0 || b <= 0 || a >= text.length) run(text, INK, x);
          else {
            const before = text.slice(0, Math.max(a, 0));
            const mid = text.slice(Math.max(a, 0), Math.min(b, text.length));
            const after = text.slice(Math.min(b, text.length));
            const wb = g.measureText(before).width;
            run(before, INK, x);
            run(mid, accent, x + wb);
            run(after, INK, x + wb + g.measureText(mid).width);
          }
          y += size * 1.4;
        }
      });
    },
  };
};
