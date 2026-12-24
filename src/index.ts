import maxComponentsPerDirectory from "./rules/max-components-per-directory.js";
import maxOperands from "./rules/max-operands.js";
import maxSameOperatorOperands from "./rules/max-same-operator-operands.js";
import noInternalReExports from "./rules/no-internal-re-exports.js";
import noInterpolatedTailwindClass from "./rules/no-interpolated-tailwind-class.js";
import noOrphanTailwindGroupPeer from "./rules/no-orphan-tailwind-group-peer.js";
import noUnnamedTailwindGroupPeer from "./rules/no-unnamed-tailwind-group-peer.js";
import noZodDefault from "./rules/no-zod-default.js";
import paddingBetweenLargeJsxElements from "./rules/padding-between-large-jsx-elements.js";

export const rules = {
  "max-components-per-directory": maxComponentsPerDirectory,
  "max-operands": maxOperands,
  "max-same-operator-operands": maxSameOperatorOperands,
  "no-internal-re-exports": noInternalReExports,
  "no-interpolated-tailwind-class": noInterpolatedTailwindClass,
  "no-orphan-tailwind-group-peer": noOrphanTailwindGroupPeer,
  "no-unnamed-tailwind-group-peer": noUnnamedTailwindGroupPeer,
  "no-zod-default": noZodDefault,
  "padding-between-large-jsx-elements": paddingBetweenLargeJsxElements,
};

const plugin = {
  meta: {
    name: "eslint-plugin-pet-peeves",
    version: "0.1.0",
  },
  rules,
};

export default plugin;
