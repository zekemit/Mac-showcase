// file: stylelint.config.mjs
const EASE = /^var\(--ease-(out|exit|sheet)\)(,\s*var\(--ease-(out|exit|sheet)\))*$/;
const DUR = /^(var\(--dur-[a-z-]+\)|0s)(,\s*(var\(--dur-[a-z-]+\)|0s))*$/;
const LAYOUT = /(?<![-\w])(width|height|min-width|max-width|min-height|max-height|block-size|inline-size|top|right|bottom|left|inset(-[a-z-]+)?|margin(-[a-z-]+)?|padding(-[a-z-]+)?|grid-template(-[a-z-]+)?|font-size|all)(?![-\w])/;
const KEYWORD_EASE = /(?<![-\w])(ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end)(?![-\w(])/;
const KEYWORD_EASE_SCROLL = /(?<![-\w])(ease|ease-in|ease-out|ease-in-out|step-start|step-end)(?![-\w(])/;
const RAW_TIME = /(?<![-\w.])(?!0+(\.0+)?m?s(?![-\w]))\d*\.?\d+m?s(?![-\w])/;

/** @type {import("stylelint").Config} */
export default {
  plugins: ["./stylelint-plugins/keyframes-gpu-only.mjs"],
  ignoreFiles: ["app/styles/tokens.css", "app/styles/*.tokens.css", "out/**", ".astro/**", "node_modules/**"],
  rules: {
    "studio/keyframes-gpu-only": [true],
    // R-MOTION-01 / R-MOTION-02 / R-BAN-03: longhands must be tokens
    "declaration-property-value-allowed-list": {
      "transition-timing-function": [EASE],
      "animation-timing-function": [EASE],
      "transition-duration": [DUR],
      "animation-duration": [DUR],
      "font-size": [/^var\(--step-(-1|[0-6])\)$/, /^max\(16px, var\(--step-0\)\)$/], // R-TYPE-01, R-MOBILE-06 inputs
      "z-index": [/^var\(--z-[a-z-]+\)$/, "auto"], // R-GRID-10
      "border-radius": [/^var\(--radius-[a-z0-9]+\)$/, "0"], // R-GRID-09
    },
    // R-BAN-08 / R-MOTION-09 + R-BAN-03 on shorthands
    "declaration-property-value-disallowed-list": {
      transition: [LAYOUT, KEYWORD_EASE, RAW_TIME],
      "transition-property": [LAYOUT],
      animation: [KEYWORD_EASE, RAW_TIME],
      "will-change": [LAYOUT],
    },
    // R-COLOR-01: colour literals live only in tokens.css
    "color-no-hex": true,
    "function-disallowed-list": ["rgb", "rgba", "hsl", "hsla", "oklch", "oklab", "lab", "lch"],
    "color-named": "never",
  },
  overrides: [
    {
      // Scroll-driven files: scroll position is the easing, so `linear` is required (R-MOTION-01 exemption); no filter in scrubs.
      files: ["**/*.scroll.css"],
      rules: {
        "studio/keyframes-gpu-only": [true, { allowFilter: false }],
        "declaration-property-value-allowed-list": {
          "animation-timing-function": [/^linear$/],
          "font-size": [/^var\(--step-(-1|[0-6])\)$/],
          "z-index": [/^var\(--z-[a-z-]+\)$/, "auto"],
          "border-radius": [/^var\(--radius-[a-z0-9]+\)$/, "0"],
        },
        "declaration-property-value-disallowed-list": {
          transition: [LAYOUT, KEYWORD_EASE, RAW_TIME],
          "transition-property": [LAYOUT],
          animation: [KEYWORD_EASE_SCROLL, RAW_TIME],
          "will-change": [LAYOUT],
        },
      },
    },
  ],
};
