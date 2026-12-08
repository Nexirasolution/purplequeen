// Visual "insight cards" the AI cofounder can put on the owner's screen while it talks.
// This tool is display-only: it never touches the database.

const ICONS = ['money', 'tag', 'trend', 'stock', 'alert', 'star', 'box'];
const TONES = ['bad', 'good', 'neutral'];
const MAX_INSIGHTS_PER_RUN = 4;

// Plain text only, clipped, no HTML characters.
const clean = (v, n) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, n);

export const insightToolDefinition = {
  name: 'show_insight',
  description:
    'Put one visual insight card on the owner\'s screen. Use it for your 1-4 most important findings, BEFORE your final answer. The value must come from tool data, never a guess. If the finding is about one product, pass its slug and the owner will see that product\'s storefront page next to the card.',
  input_schema: {
    type: 'object',
    properties: {
      icon: { type: 'string', enum: ICONS },
      headline: { type: 'string', description: 'Short, plain: "Profit you are giving away" (max 60 chars)' },
      value: { type: 'string', description: 'The big figure with its unit: "₹18,000", "6 sizes", "42%" (max 20 chars)' },
      caption: { type: 'string', description: 'One short line under the headline: "On one product, last month" (max 80 chars)' },
      tone: { type: 'string', enum: TONES, description: 'bad = a leak or risk, good = a win, neutral = information' },
      product: { type: 'string', description: 'Optional: the product slug or SKU exactly as returned by a tool, to show its storefront page' }
    },
    required: ['headline', 'value']
  }
};

export function makeInsight(input, ctx) {
  if (ctx.insightCount >= MAX_INSIGHTS_PER_RUN) {
    throw new Error(`At most ${MAX_INSIGHTS_PER_RUN} insight cards per answer. Put the rest in words.`);
  }
  const headline = clean(input.headline, 60);
  const value = clean(input.value, 20);
  if (!headline || !value) throw new Error('headline and value are required.');

  const ref = String(input.product || '').trim().slice(0, 80);
  ctx.insightCount += 1;

  return {
    id: `${Date.now()}-${ctx.insightCount}`,
    icon: ICONS.includes(input.icon) ? input.icon : 'trend',
    headline,
    value,
    caption: clean(input.caption, 80),
    tone: TONES.includes(input.tone) ? input.tone : 'neutral',
    // A slug or SKU. The agent swaps it for the real slug, or drops it if no product matches.
    product: /^[A-Za-z0-9_-]{1,80}$/.test(ref) ? ref : null
  };
}