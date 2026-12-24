import { Linter, RuleTester } from "eslint";
import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { parser as typescriptParser } from "typescript-eslint";

import rule from "../src/rules/no-zod-default.js";

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: "module",
  },
});

const persistedFile = path.join(process.cwd(), "src", "documents", "game.ts");

const booleanDefault = "z.boolean().default(false);";

ruleTester.run("no-zod-default", rule, {
  valid: [
    "messages.default;",
    "const locale = translations.default ?? 'en';",
    "mod.default();",
    "(await import('./config.js')).default();",
    "fetch(url).catch(handleError);",
    "promise.then(handle).catch(() => null);",
    "fetchSchema().catch(report);",
    "api.loadSchema().catch(report);",
    "userSchema.parseAsync(input).catch(() => null);",
    "z.string().safeParseAsync(input).then(handle).catch(report);",
    "const client = createClient();\nclient.default();",
    "import { z } from 'zod';\nlet base = z.string();\nbase = other;\nbase.default('');",
    "import { z } from 'zod';\nconst read = z.boolean().default;",
    "import { z } from 'zod';\nconst blockUserSchema = z.object({ also_mute_all: z.boolean() });",
    "import { z } from 'zod';\nconst pauseSchema = z.object({\n  length_seconds: z.int().positive().nullable(),\n});",
    "const drawOfferSchema = drawOfferViewSchema;",
    {
      code: booleanDefault,
      options: [{ methods: ["catch"] }],
    },
    {
      code: booleanDefault,
      options: [{ methods: [] }],
    },
    {
      code: booleanDefault,
      filename: persistedFile,
      options: [{ exclude: ["src/documents/**"] }],
    },
    {
      code: booleanDefault,
      filename: persistedFile,
      options: [{ exclude: ["**/documents/*.ts"] }],
    },
  ],
  invalid: [
    {
      code: "import { z } from 'zod';\nconst pauseSchema = z.object({\n  length_seconds: z.int().positive().nullable().default(null),\n});",
      errors: [
        {
          messageId: "schemaFallback",
          data: { method: "default" },
          line: 3,
          column: 49,
        },
      ],
    },
    {
      code: "import { z } from 'zod';\nconst blockUserSchema = z.object({ also_mute_all: z.boolean().default(false) });",
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
    {
      code: "const drawOfferSchema = drawOfferViewSchema.default(null);",
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
    {
      code: "drawOfferViewSchema.nullable().default(null);",
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
    {
      code: "z.string().prefault('');",
      errors: [{ messageId: "schemaFallback", data: { method: "prefault" } }],
    },
    {
      code: "z.number().catch(0);",
      errors: [{ messageId: "schemaFallback", data: { method: "catch" } }],
    },
    {
      code: "z.string().catch((ctx) => ctx.input);",
      errors: [{ messageId: "schemaFallback", data: { method: "catch" } }],
    },
    {
      code: "z.string().catch('').default('');",
      errors: [
        { messageId: "schemaFallback", data: { method: "catch" } },
        { messageId: "schemaFallback", data: { method: "default" } },
      ],
    },
    {
      code: "import { z as v } from 'zod';\nv.boolean().default(false);",
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
    {
      code: "import * as v from 'zod/v4';\nv.string().default('');",
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
    {
      code: "import { boolean } from 'zod';\nboolean().default(false);",
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
    {
      code: "import { z } from '@/lib/zod';\nz.boolean().default(false);",
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
    {
      code: "import { z } from 'zod';\nconst base = z.string();\nconst trimmed = base.trim();\ntrimmed.catch('');",
      errors: [{ messageId: "schemaFallback", data: { method: "catch" } }],
    },
    {
      code: "class Form {\n  field() {\n    return this.schema.default(null);\n  }\n}",
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
    {
      code: "z.string()['default']('');",
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
    {
      code: "z.string()?.default('');",
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
    {
      code: "(userSchema as z.ZodString).default('');",
      languageOptions: {
        parser: typescriptParser,
      },
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
    {
      code: "userSchema!.default('');",
      languageOptions: {
        parser: typescriptParser,
      },
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
    {
      code: "z.string().catch('').default('');",
      options: [{ methods: ["default"] }],
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
    {
      code: "z.string().nullish();",
      options: [{ methods: ["nullish"] }],
      errors: [{ messageId: "schemaFallback", data: { method: "nullish" } }],
    },
    {
      code: booleanDefault,
      filename: persistedFile,
      options: [{ exclude: ["src/legacy/**"] }],
      errors: [{ messageId: "schemaFallback", data: { method: "default" } }],
    },
  ],
});

void test("no-zod-default validates options", () => {
  const linter = new Linter();
  const plugin = {
    rules: {
      "no-zod-default": rule,
    },
  };

  for (const options of [
    { methods: "default" },
    { methods: [""] },
    { methods: ["default", "default"] },
    { exclude: [1] },
    { exclude: [""] },
    { unknown: true },
  ]) {
    assert.throws(() => {
      linter.verify(booleanDefault, [
        {
          plugins: {
            test: plugin,
          },
          rules: {
            "test/no-zod-default": ["error", options],
          },
        },
      ]);
    });
  }
});
