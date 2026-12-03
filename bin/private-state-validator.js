import ts from "typescript";

const INSTANCE_STATE_REQUIREMENT_ID = "REQ-022";
const CONSTRUCTOR_PARAMETER_PROPERTY_REQUIREMENT_ID = "REQ-040";
const PARAMETER_PROPERTY_MODIFIERS = new Set([
  ts.SyntaxKind.PublicKeyword,
  ts.SyntaxKind.PrivateKeyword,
  ts.SyntaxKind.ProtectedKeyword,
  ts.SyntaxKind.ReadonlyKeyword,
]);

function modifiersOf(node) {
  return ts.canHaveModifiers(node) ? (ts.getModifiers(node) ?? []) : [];
}

function hasModifier(node, modifierKind) {
  return modifiersOf(node).some((modifier) => modifier.kind === modifierKind);
}

function isStatic(member) {
  return hasModifier(member, ts.SyntaxKind.StaticKeyword);
}

function isPrivate(member) {
  return (
    hasModifier(member, ts.SyntaxKind.PrivateKeyword) ||
    (member.name !== undefined && ts.isPrivateIdentifier(member.name))
  );
}

function isInstancePropertyOrAccessor(member) {
  return (
    ts.isPropertyDeclaration(member) ||
    ts.isGetAccessorDeclaration(member) ||
    ts.isSetAccessorDeclaration(member)
  );
}

function isConstructorParameterProperty(parameter) {
  return modifiersOf(parameter).some((modifier) =>
    PARAMETER_PROPERTY_MODIFIERS.has(modifier.kind),
  );
}

function diagnosticAt(
  sourceFile,
  filePath,
  node,
  requirementId,
  message,
) {
  const start = node.getStart(sourceFile);
  const location = sourceFile.getLineAndCharacterOfPosition(start);
  return {
    filePath,
    line: location.line + 1,
    column: location.character + 1,
    requirementId,
    message,
    start,
  };
}

function violationsForClass(selectedFile, classDeclaration) {
  const { sourceFile, displayPath } = selectedFile;
  const violations = [];
  for (const member of classDeclaration.members) {
    if (
      isInstancePropertyOrAccessor(member) &&
      !isStatic(member) &&
      !isPrivate(member)
    ) {
      violations.push(
        diagnosticAt(
          sourceFile,
          displayPath,
          member,
          INSTANCE_STATE_REQUIREMENT_ID,
          `Instance property or accessor "${member.name.getText(sourceFile)}" must be private.`,
        ),
      );
    }

    if (!ts.isConstructorDeclaration(member)) {
      continue;
    }

    for (const parameter of member.parameters) {
      if (isConstructorParameterProperty(parameter)) {
        violations.push(
          diagnosticAt(
            sourceFile,
            displayPath,
            parameter,
            CONSTRUCTOR_PARAMETER_PROPERTY_REQUIREMENT_ID,
            "Constructor parameter properties are not permitted; declare an explicit class field.",
          ),
        );
      }
    }
  }

  return violations;
}

/** Find class-state and constructor parameter-property violations. */
// @see [Tightscript: private-state findings include their source and requirement ID.](./diagnostics.md#tightscript-req-004)
// @see [Tightscript: every class keeps instance state private, including DTOs.](./class-state.md#tightscript-req-022)
// @see [Tightscript: classes do not use constructor parameter properties.](./class-state.md#tightscript-req-040)
// @see [Tightscript: private-state findings retain the source and rule details required of every diagnostic.](./diagnostics.md#tightscript-prop-req-004-01)
export function findPrivateInstanceStateViolations(sourceFiles) {
  const violations = [];

  for (const selectedFile of sourceFiles) {
    const { sourceFile } = selectedFile;

    function visit(node) {
      if (ts.isClassDeclaration(node) || ts.isClassExpression(node)) {
        violations.push(...violationsForClass(selectedFile, node));
      }
      ts.forEachChild(node, visit);
    }

    visit(sourceFile);
  }

  return violations;
}
