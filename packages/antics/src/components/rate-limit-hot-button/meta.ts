import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'rate-limit-hot-button',
  name: 'RateLimitHotButton',
  title: 'Hot Button Cooldown',
  category: 'downtime',
  catalogId: 'M0440',
  description:
    'A rate-limited button glows red-hot, shimmers with heat and shows the real time left. Swipe across it to fan off puffs of steam, but it cools strictly on the Retry-After schedule and re-enables the moment the wait is over.',
  tags: ['rate limit', '429', 'retry-after', 'countdown', 'button', 'steam'],
  tech: 'canvas',
  interaction: ['swipe', 'click'],
  reducedMotion: 'No shimmer or steam. The button still fades from hot to its normal colour and shows the countdown.',
  maxObjects: 36,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The button label. The time left is added after it while waiting.' },
    { name: 'retryAfter', type: 'number', default: '0', description: 'Seconds until the next request is allowed, from the Retry-After header. Counted from the moment the value is set.' },
    { name: 'resetAt', type: 'number | Date', description: 'Or the moment the limit resets. Wins over `retryAfter`; pass a new value for each new limit.' },
    { name: 'onRetry', type: '() => void', description: 'Called when the cooled button is pressed.' },
    { name: 'autoRetry', type: 'boolean', default: 'false', description: 'Call `onRetry` by itself the moment the wait is over.' },
    { name: 'hot', type: 'string', default: '"#ff5a1f"', description: 'Red-hot colour.' },
    { name: 'color', type: 'string', default: '"#2f3646"', description: "The button's normal colour." },
    { name: 'text', type: 'string', default: '"#fff"', description: 'Label colour.' },
    { name: 'steam', type: 'string', default: '"#dfe6f2"', description: 'Steam colour. Pass a grey on light pages.' },
    ...COMMON_PROPS,
  ],
  usage: `<RateLimitHotButton retryAfter={Number(res.headers.get('Retry-After'))} onRetry={resend}>
  Send again
</RateLimitHotButton>`,
  tryIt: 'Swipe the pointer quickly back and forth over the hot button to fan steam off it. It cools in exactly 12 seconds either way; the outline button simulates a new 429.',
  since: '0.2.0',
}
