import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "pull-refresh-slingshot",
  name: "PullRefreshSlingshot",
  title: "Slingshot Refresh",
  category: "waiting",
  goes: ["card", "page"],
  catalogId: "M0610",
  since: "0.4.0",
  description: "A slingshot stands behind the top of your list. Pull the pebble down and the list goes with it; let go and it shoots up and circles above while the refresh runs, then drops back and bounces in the band.",
  tags: ["pull-to-refresh", "slingshot", "physics", "loading", "list"],
  tech: "canvas",
  interaction: ["drag", "keys"],
  reducedMotion: "The pebble moves without flying. Pulling and refreshing work as usual.",
  maxObjects: 33,
  props: [
    { name: "children", type: "ReactNode", description: "The list that gets refreshed." },
    { name: "onRefresh", type: "() => void | Promise<unknown>", description: "Starts the refresh. Return a promise: the pebble stays in orbit until it settles." },
    { name: "stretch", type: "number", default: "120", description: "How far the band can be pulled, in px.", range: [70, 180, 5] },
    { name: "wood", type: "string", default: "\"#c98a4b\"", description: "Colour of the wooden fork." },
    { name: "band", type: "string", default: "\"#ff5a5f\"", description: "Colour of the rubber band." },
    { name: "pebble", type: "string", default: "\"#7fd1ff\"", description: "Colour of the pebble." },
    { name: "size", type: "number", default: "34", description: "Size of the pebble in px.", range: [22, 48, 2] },
    ...COMMON_PROPS,
  ],
  usage: `<PullRefreshSlingshot onRefresh={() => refetch()}>
  <NewsList />
</PullRefreshSlingshot>`,
  tryIt: "Pull the pebble down and let go.",
}
