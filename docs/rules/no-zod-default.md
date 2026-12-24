# Disallow Zod schema fallbacks (`no-zod-default`)

Disallows `.default()`, `.prefault()`, and `.catch()` on Zod schemas. Keep schemas limited to validation, and apply fallbacks in the code that uses the parsed value.

## Why

`.default()` makes a key optional on input and fills in a value on output. The parsed object then no longer matches what the caller sent:

```ts
const blockUserSchema = z.object({
  also_mute_all: z.boolean().default(false),
});

blockUserSchema.parse({}); // { also_mute_all: false }
```

The schema now says two things at once: what valid input looks like, and what the program does when something is missing. `.prefault()` does the same kind of silent rewrite, and `.catch()` goes further by replacing input that is present but invalid.

Without the fallback, the schema states the contract and a missing key fails validation:

```ts
const blockUserSchema = z.object({
  also_mute_all: z.boolean(),
});
```

When a fallback is wanted, it sits next to the code that relies on it:

```ts
const blockUserSchema = z.object({
  also_mute_all: z.boolean().optional(),
});

const { also_mute_all = false } = blockUserSchema.parse(body);
```

## Options

```js
{
  "pet-peeves/no-zod-default": [
    "error",
    {
      methods: ["default", "prefault", "catch"],
      exclude: ["src/documents/**"],
    },
  ],
}
```

- `methods` — method names to report. Defaults to `["default", "prefault", "catch"]`. Setting `methods` replaces the default list.
- `exclude` — defaults to `[]`. Files that match a glob may keep schema fallbacks. Use this for versioned persisted documents, where older records omit newly added keys. Globs are matched against the absolute path and the path relative to ESLint's working directory. `*` does not cross `/`. `**` matches across directories.

## What is checked

The rule reports a method call such as `x.default(...)` when `x` is recognizably a Zod schema. Property reads such as `messages.default` are never reported.

The receiver counts as a schema when its chain of calls and property accesses:

- starts at `z` or `zod`, or at a binding imported from `zod`, `zod/*`, or `@zod/*` (`import { boolean } from "zod"; boolean().default(false)`);
- starts at a `const` whose initializer is such a chain (`const base = z.string(); base.default("")`);
- passes through an identifier or property whose name ends with `schema` (case-insensitive) and that is used as a value, not called (`drawOfferViewSchema.default(null)`, `this.schema.catch(null)`).

A chain stops being a schema at `.parse()`, `.parseAsync()`, `.safeParse()`, `.safeParseAsync()`, `.spa()`, `.encode()` / `.decode()` and their `Async` and `safe` variants, `.then()`, and `.finally()`. Those return data or a promise, so the Promise `.catch()` in `userSchema.parseAsync(input).catch(handle)` is allowed. So are `fetch(url).catch(handle)` and `getSchema().catch(handle)`, where the schema-like name belongs to a function that is called.

## Examples

Valid:

```ts
const pauseSchema = z.object({
  length_seconds: z.int().positive().nullable(),
});

const drawOfferSchema = drawOfferViewSchema;
```

```ts
const locale = messages.default;
const response = await fetch(url).catch(() => null);
```

Invalid:

```ts
const pauseSchema = z.object({
  length_seconds: z.int().positive().nullable().default(null),
});

const blockUserSchema = z.object({
  also_mute_all: z.boolean().default(false),
});

const drawOfferSchema = drawOfferViewSchema.default(null);

const retrySchema = z.number().catch(3);
```

The rule does not provide an automatic fix. Removing `.default()` is a contract change: callers that omitted the key must start sending it, or the surrounding code must apply the fallback itself.

## Limitations

The rule reads syntax only and does not use type information. A schema that reaches the call through a binding with an unrelated name is not recognized:

```ts
function withFallback(field: z.ZodString) {
  return field.default("");
}
```

Name the binding `fieldSchema`, or keep the fallback out of the helper.

The reverse also holds: any value whose name ends with `schema` is treated as a schema, so a Yup or Joi schema with `.default()` is reported too.

## When not to use it

Turn it off if your schemas are meant to normalize input, for example config loaders that fill in defaults on purpose. For a handful of such files, use `exclude` instead.
