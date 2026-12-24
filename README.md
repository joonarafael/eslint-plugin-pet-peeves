# eslint-plugin-pet-peeves

[![npm version](https://img.shields.io/npm/v/eslint-plugin-pet-peeves)](https://www.npmjs.com/package/eslint-plugin-pet-peeves)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Opinionated ESLint rules for JavaScript and JSX readability. Some rules might split opinions.

These are not best practices or correctness checks.

They are purely opinionated readability preferences that concern me. If you or your teammates disagree, that's expected. Don't enable the rule.

Pick the peeves you actually have.

> [!WARNING]
> This plugin is still in development and the rules are not yet considered stable.
>
> Breaking changes may occur in minor and patch releases, so use with caution.
>
> Feedback is welcome; please report any issues or suggestions.

## Install

Requires [ESLint](https://eslint.org) 9 or 10 (flat config), or [Oxlint](https://oxc.rs/docs/guide/usage/linter) with JS plugins.

```sh
npm install --save-dev eslint-plugin-pet-peeves
```

## Usage

### ESLint

```js
import petPeeves from "eslint-plugin-pet-peeves";

export default [
  {
    plugins: {
      "pet-peeves": petPeeves,
    },
    rules: {
      "pet-peeves/max-components-per-directory": ["error", { max: 1 }],
      "pet-peeves/max-operands": ["error", { max: 8 }],
      "pet-peeves/max-same-operator-operands": ["error", { max: 4 }],
      "pet-peeves/no-internal-re-exports": "error",
      "pet-peeves/no-interpolated-tailwind-class": "error",
      "pet-peeves/no-orphan-tailwind-group-peer": [
        "error",
        { kinds: ["group", "peer"] },
      ],
      "pet-peeves/no-unnamed-tailwind-group-peer": [
        "error",
        { kinds: ["group", "peer"] },
      ],
      "pet-peeves/no-zod-default": "error",
      "pet-peeves/padding-between-large-jsx-elements": [
        "error",
        { minLines: 8 },
      ],
    },
  },
];
```

### Oxlint

Oxlint can load this package as a [JS plugin](https://oxc.rs/docs/guide/usage/linter/js-plugins) (alpha). Add the package to `jsPlugins` and enable the rules you want.

`.oxlintrc.json`:

```json
{
  "jsPlugins": ["eslint-plugin-pet-peeves"],
  "rules": {
    "pet-peeves/max-components-per-directory": ["error", { "max": 1 }],
    "pet-peeves/max-operands": ["error", { "max": 8 }],
    "pet-peeves/max-same-operator-operands": ["error", { "max": 4 }],
    "pet-peeves/no-internal-re-exports": "error",
    "pet-peeves/no-interpolated-tailwind-class": "error",
    "pet-peeves/no-orphan-tailwind-group-peer": [
      "error",
      { "kinds": ["group", "peer"] }
    ],
    "pet-peeves/no-unnamed-tailwind-group-peer": [
      "error",
      { "kinds": ["group", "peer"] }
    ],
    "pet-peeves/no-zod-default": "error",
    "pet-peeves/padding-between-large-jsx-elements": [
      "error",
      { "minLines": 8 }
    ]
  }
}
```

`oxlint.config.ts`:

```ts
import { defineConfig } from "oxlint";

export default defineConfig({
  jsPlugins: ["eslint-plugin-pet-peeves"],
  rules: {
    "pet-peeves/max-components-per-directory": ["error", { max: 1 }],
    "pet-peeves/max-operands": ["error", { max: 8 }],
    "pet-peeves/max-same-operator-operands": ["error", { max: 4 }],
    "pet-peeves/no-internal-re-exports": "error",
    "pet-peeves/no-interpolated-tailwind-class": "error",
    "pet-peeves/no-orphan-tailwind-group-peer": [
      "error",
      { kinds: ["group", "peer"] },
    ],
    "pet-peeves/no-unnamed-tailwind-group-peer": [
      "error",
      { kinds: ["group", "peer"] },
    ],
    "pet-peeves/no-zod-default": "error",
    "pet-peeves/padding-between-large-jsx-elements": ["error", { minLines: 8 }],
  },
});
```

## Rules

- [`max-components-per-directory`](docs/rules/max-components-per-directory.md) — too many distinct component files in one directory
- [`max-operands`](docs/rules/max-operands.md) — too many operands in one connected logical expression
- [`max-same-operator-operands`](docs/rules/max-same-operator-operands.md) — too many operands in a single same-operator logical chain
- [`no-internal-re-exports`](docs/rules/no-internal-re-exports.md) — re-exporting from internal modules instead of importing from the defining file
- [`no-interpolated-tailwind-class`](docs/rules/no-interpolated-tailwind-class.md) — interpolated template strings in Tailwind class names
- [`no-orphan-tailwind-group-peer`](docs/rules/no-orphan-tailwind-group-peer.md) — Tailwind `group-*` / `peer-*` variants without a matching marker in the JSX tree
- [`no-unnamed-tailwind-group-peer`](docs/rules/no-unnamed-tailwind-group-peer.md) — require named Tailwind `group` / `peer` markers and variants
- [`no-zod-default`](docs/rules/no-zod-default.md) — Zod schema fallbacks such as `.default()`, `.prefault()`, and `.catch()`
- [`padding-between-large-jsx-elements`](docs/rules/padding-between-large-jsx-elements.md) — adjacent large JSX elements with no blank line (autofix)

Options, examples, and when _not_ to use a rule live in each doc.

## License

[MIT](LICENSE)

## Contributing

Local setup and versioning: [Development](docs/development.md).
