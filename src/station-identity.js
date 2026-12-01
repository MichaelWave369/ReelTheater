// Original REEL visual identity, not a media source or scheduled program.
export const STATION_IDENTITIES = Object.freeze([
  {
    "channel": 51,
    "wordmark": "RETRO",
    "tagline": "Yesterday, rediscovered.",
    "accent": "#f6cc93",
    "symbol": "▤"
  },
  {
    "channel": 52,
    "wordmark": "SATURDAY",
    "tagline": "A little Saturday, every day.",
    "accent": "#f9dc68",
    "symbol": "✿"
  },
  {
    "channel": 53,
    "wordmark": "MIDNIGHT",
    "tagline": "The strange side of cinema.",
    "accent": "#d8b7ff",
    "symbol": "◐"
  },
  {
    "channel": 54,
    "wordmark": "SILICON",
    "tagline": "Where the future began.",
    "accent": "#baff95",
    "symbol": "▦"
  },
  {
    "channel": 55,
    "wordmark": "ARCADE",
    "tagline": "Press start on the past.",
    "accent": "#ffb5df",
    "symbol": "◇"
  },
  {
    "channel": 56,
    "wordmark": "UNDERGROUND",
    "tagline": "Outside the usual frame.",
    "accent": "#ffbc9e",
    "symbol": "◈"
  },
  {
    "channel": 57,
    "wordmark": "COSMOS",
    "tagline": "Beyond the familiar sky.",
    "accent": "#a9d9ff",
    "symbol": "✧"
  },
  {
    "channel": 58,
    "wordmark": "TIME MACHINE",
    "tagline": "History in motion.",
    "accent": "#ebd0a3",
    "symbol": "◷"
  },
  {
    "channel": 59,
    "wordmark": "GROOVE",
    "tagline": "Find your frequency.",
    "accent": "#f5aad6",
    "symbol": "♫"
  },
  {
    "channel": 60,
    "wordmark": "MYSTERY",
    "tagline": "Questions after dark.",
    "accent": "#b2dedb",
    "symbol": "?"
  },
  {
    "channel": 61,
    "wordmark": "CINEMA CLASSICS",
    "tagline": "Stories worth returning to.",
    "accent": "#f5e2ba",
    "symbol": "▣"
  },
  {
    "channel": 62,
    "wordmark": "RANDOM",
    "tagline": "See where the signal takes you.",
    "accent": "#a1ebd4",
    "symbol": "↝"
  }
].map(identity => Object.freeze(identity)))
export function stationIdentity(channel) {
  return STATION_IDENTITIES.find(identity => identity.channel === channel) ?? null
}
