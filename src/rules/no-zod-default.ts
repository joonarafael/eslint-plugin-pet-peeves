import type { Rule, Scope, SourceCode } from "eslint";
import path from "node:path";

const DEFAULT_METHODS = ["default", "prefault", "catch"] as const;

const ZOD_NAMESPACES = new Set(["z", "zod"]);

const ZOD_MODULE_PATTERN = /^(?:zod|@zod\/[^/]+)(?:\/|$)/u;

const SCHEMA_NAME_PATTERN = /schema$/iu;

// These return parsed data or a promise, so a later `.catch()` is not a schema method.
const NON_SCHEMA_METHODS = new Set([
  "parse",
  "parseAsync",
  "safeParse",
  "safeParseAsync",
  "spa",
  "encode",
  "encodeAsync",
  "safeEncode",
  "safeEncodeAsync",
  "decode",
  "decodeAsync",
  "safeDecode",
  "safeDecodeAsync",
  "then",
  "finally",
]);

const TRANSPARENT_WRAPPERS = new Set([
  "ChainExpression",
  "TSAsExpression",
  "TSNonNullExpression",
  "TSSatisfiesExpression",
  "TSTypeAssertion",
]);

const SYNTHETIC_FILENAMES = new Set(["<input>", "<text>"]);

const optionSchema = [
  {
    type: "object",
    properties: {
      methods: {
        type: "array",
        items: {
          type: "string",
          minLength: 1,
        },
        uniqueItems: true,
      },
      exclude: {
        type: "array",
        items: {
          type: "string",
          minLength: 1,
        },
        uniqueItems: true,
      },
    },
    additionalProperties: false,
  },
] as const;

interface RuleOption {
  methods?: readonly string[];
  exclude?: readonly string[];
}

type Options = [RuleOption?];

interface AstNode {
  type: string;
  name?: string;
  value?: unknown;
  computed?: boolean;
  object?: AstNode;
  property?: AstNode;
  callee?: AstNode;
  expression?: AstNode;
}

function toPosix(filePath: string): string {
  return filePath.replaceAll("\\", "/");
}

function escapeRegex(value: string): string {
  return value.replace(/[|\\{}()[\]^$+*?.]/gu, "\\$&");
}

function globToRegExp(pattern: string): RegExp {
  const normalized = toPosix(pattern).replace(/^\.\//u, "");

  let regex = "^";
  let index = 0;

  while (index < normalized.length) {
    if (normalized.startsWith("**/", index)) {
      regex += "(?:.*/)?";
      index += 3;

      continue;
    }

    if (normalized.startsWith("**", index) && index + 2 === normalized.length) {
      regex += ".*";
      index += 2;

      continue;
    }

    const current = normalized[index];

    if (current === "*") {
      regex += "[^/]*";
      index += 1;

      continue;
    }

    if (current === "?") {
      regex += "[^/]";
      index += 1;

      continue;
    }

    regex += escapeRegex(current ?? "");
    index += 1;
  }

  regex += "$";

  return new RegExp(regex, "u");
}

function matchesGlob(filePath: string, pattern: string): boolean {
  return globToRegExp(pattern).test(toPosix(filePath).replace(/^\.\//u, ""));
}

function getCwd(context: Rule.RuleContext): string {
  if (typeof context.cwd === "string" && context.cwd !== "") {
    return context.cwd;
  }

  return process.cwd();
}

function resolveLintFilename(
  filename: string,
  cwd: string,
): string | undefined {
  if (filename === "" || SYNTHETIC_FILENAMES.has(filename)) {
    return undefined;
  }

  return path.resolve(cwd, filename);
}

function pathVariants(filename: string, cwd: string): readonly string[] {
  const variants = new Set<string>([toPosix(filename)]);
  const relativeToCwd = toPosix(path.relative(cwd, filename));

  if (relativeToCwd !== "") {
    variants.add(relativeToCwd);
  }

  return [...variants];
}

function isExcludedFile(
  filename: string | undefined,
  cwd: string,
  exclude: readonly string[],
): boolean {
  if (filename === undefined) {
    return false;
  }

  const variants = pathVariants(filename, cwd);

  return exclude.some((pattern) =>
    variants.some((variant) => matchesGlob(variant, pattern)),
  );
}

function getPropertyName(member: AstNode): string | null {
  const property = member.property;

  if (property === undefined) {
    return null;
  }

  if (member.computed === true) {
    return property.type === "Literal" && typeof property.value === "string"
      ? property.value
      : null;
  }

  return property.type === "Identifier" && typeof property.name === "string"
    ? property.name
    : null;
}

function isSchemaName(name: string | null): boolean {
  return name !== null && SCHEMA_NAME_PATTERN.test(name);
}

function findVariable(
  scope: Scope.Scope,
  name: string,
): Scope.Variable | undefined {
  let current: Scope.Scope | null = scope;

  while (current !== null) {
    const variable = current.set.get(name);

    if (variable !== undefined) {
      return variable;
    }

    current = current.upper;
  }

  return undefined;
}

function isZodImport(variable: Scope.Variable): boolean {
  return variable.defs.some(
    (definition) =>
      definition.type === "ImportBinding" &&
      typeof definition.parent.source.value === "string" &&
      ZOD_MODULE_PATTERN.test(definition.parent.source.value),
  );
}

function getConstInitializer(variable: Scope.Variable): AstNode | undefined {
  if (variable.defs.length !== 1) {
    return undefined;
  }

  const definition = variable.defs[0];

  if (definition?.type !== "Variable" || definition.parent.kind !== "const") {
    return undefined;
  }

  const { id, init } = definition.node;

  if (id.type !== "Identifier" || init === null || init === undefined) {
    return undefined;
  }

  return init as unknown as AstNode;
}

/**
 * True when `node` evaluates to a Zod schema, judged from the receiver chain.
 * The chain must start at `z` / `zod`, a binding imported from `zod`, or a
 * `const` initialized with such a chain, or pass through a value whose name
 * ends with `schema`. `called` is true when `node` is the callee of a call, so
 * `getSchema()` is not mistaken for a schema.
 */
function isSchemaExpression(
  node: AstNode,
  called: boolean,
  sourceCode: SourceCode,
  seen: Set<Scope.Variable>,
): boolean {
  if (TRANSPARENT_WRAPPERS.has(node.type) && node.expression !== undefined) {
    return isSchemaExpression(node.expression, called, sourceCode, seen);
  }

  switch (node.type) {
    case "CallExpression": {
      const callee = node.callee;

      if (callee === undefined) {
        return false;
      }

      if (
        callee.type === "MemberExpression" &&
        NON_SCHEMA_METHODS.has(getPropertyName(callee) ?? "")
      ) {
        return false;
      }

      return isSchemaExpression(callee, true, sourceCode, seen);
    }
    case "MemberExpression":
      if (node.object === undefined) {
        return false;
      }

      if (!called && isSchemaName(getPropertyName(node))) {
        return true;
      }

      return isSchemaExpression(node.object, false, sourceCode, seen);
    case "Identifier":
      return isSchemaIdentifier(node, called, sourceCode, seen);
    default:
      return false;
  }
}

function isSchemaIdentifier(
  identifier: AstNode,
  called: boolean,
  sourceCode: SourceCode,
  seen: Set<Scope.Variable>,
): boolean {
  const name = identifier.name;

  if (typeof name !== "string") {
    return false;
  }

  if (!called && (ZOD_NAMESPACES.has(name) || isSchemaName(name))) {
    return true;
  }

  const scope = sourceCode.getScope(identifier as unknown as Rule.Node);
  const variable = findVariable(scope, name);

  if (variable === undefined) {
    return false;
  }

  if (isZodImport(variable)) {
    return true;
  }

  if (called || seen.has(variable)) {
    return false;
  }

  seen.add(variable);

  const init = getConstInitializer(variable);

  return (
    init !== undefined && isSchemaExpression(init, false, sourceCode, seen)
  );
}

const rule: Rule.RuleModule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow Zod schema fallbacks such as `.default()`, `.prefault()`, and `.catch()`.",
      recommended: false,
      url: "https://github.com/joonarafael/eslint-plugin-pet-peeves/blob/master/docs/rules/no-zod-default.md",
    },
    schema: optionSchema,
    messages: {
      schemaFallback:
        "Do not give this Zod schema a `.{{method}}()` fallback. Keep the schema to validation and apply the fallback in code.",
    },
  },

  create(context) {
    const options = context.options as Options;
    const methods = new Set<string>(options[0]?.methods ?? DEFAULT_METHODS);
    const exclude = options[0]?.exclude ?? [];

    const cwd = getCwd(context);
    const filename = resolveLintFilename(context.filename, cwd);

    if (methods.size === 0 || isExcludedFile(filename, cwd, exclude)) {
      return {};
    }

    const sourceCode = context.sourceCode;

    return {
      CallExpression(node): void {
        const callee = node.callee;

        if (callee.type !== "MemberExpression") {
          return;
        }

        const method = getPropertyName(callee as unknown as AstNode);

        if (method === null || !methods.has(method)) {
          return;
        }

        const receiver = callee.object as unknown as AstNode;

        if (!isSchemaExpression(receiver, false, sourceCode, new Set())) {
          return;
        }

        context.report({
          node: callee.property,
          messageId: "schemaFallback",
          data: { method },
        });
      },
    };
  },
};

export default rule;
