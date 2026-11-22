import ts from "typescript";

const FUNCTION_NAME_REQUIREMENT_ID = "REQ-031";
const ELSE_BRANCH_REQUIREMENT_ID = "REQ-032";

function diagnosticAt(
  selectedFile,
  node,
  requirementId,
  message,
  start = node.getStart(selectedFile.sourceFile),
) {
  const { sourceFile, displayPath } = selectedFile;
  const location = sourceFile.getLineAndCharacterOfPosition(start);
  return {
    filePath: displayPath,
    line: location.line + 1,
    column: location.character + 1,
    requirementId,
    message,
    start,
  };
}

function staticNameText(name) {
  if (name === undefined || name === null) {
    return undefined;
  }
  if (ts.isIdentifier(name)) {
    return name.text;
  }
  if (ts.isPrivateIdentifier(name)) {
    return name.text.replace(/^#/, "");
  }
  if (
    ts.isStringLiteral(name) ||
    ts.isNoSubstitutionTemplateLiteral(name)
  ) {
    return name.text;
  }
  if (ts.isComputedPropertyName(name)) {
    return staticNameText(name.expression);
  }
  return undefined;
}

function hasCallSignature(node, checker) {
  if (node === undefined || checker === undefined) {
    return false;
  }
  if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) {
    return true;
  }

  try {
    return checker.getTypeAtLocation(node).getCallSignatures().length > 0;
  } catch {
    return false;
  }
}

function functionNameViolation(
  selectedFile,
  node,
  name,
  eligibleReq031Declarations,
) {
  if (eligibleReq031Declarations?.has(node) === true) {
    return undefined;
  }
  if (name === undefined || !name.startsWith("get")) {
    return undefined;
  }

  return diagnosticAt(
    selectedFile,
    node,
    FUNCTION_NAME_REQUIREMENT_ID,
    `Function or method name ${JSON.stringify(name)} must not begin with the lowercase prefix "get".`,
  );
}

function syntaxStyleViolations(
  selectedFile,
  checker,
  eligibleReq031Declarations,
) {
  const { sourceFile } = selectedFile;
  const violations = [];

  function visit(node) {
    if (
      ts.isFunctionDeclaration(node) ||
      ts.isFunctionExpression(node) ||
      ts.isMethodDeclaration(node) ||
      ts.isMethodSignature(node) ||
      ts.isGetAccessorDeclaration(node) ||
      ts.isSetAccessorDeclaration(node)
    ) {
      const violation = functionNameViolation(
        selectedFile,
        node,
        staticNameText(node.name),
        eligibleReq031Declarations,
      );
      if (violation !== undefined) {
        violations.push(violation);
      }
    } else if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      hasCallSignature(node, checker)
    ) {
      const violation = functionNameViolation(
        selectedFile,
        node,
        node.name.text,
        eligibleReq031Declarations,
      );
      if (violation !== undefined) {
        violations.push(violation);
      }
    } else if (
      ts.isPropertyAssignment(node) &&
      hasCallSignature(node.initializer, checker)
    ) {
      const violation = functionNameViolation(
        selectedFile,
        node,
        staticNameText(node.name),
      );
      if (violation !== undefined) {
        violations.push(violation);
      }
    } else if (
      ts.isPropertySignature(node) &&
      hasCallSignature(node, checker)
    ) {
      const violation = functionNameViolation(
        selectedFile,
        node,
        staticNameText(node.name),
      );
      if (violation !== undefined) {
        violations.push(violation);
      }
    }

    if (ts.isIfStatement(node) && node.elseStatement !== undefined) {
      const elseKeyword = node
        .getChildren(sourceFile)
        .find((child) => child.kind === ts.SyntaxKind.ElseKeyword);
      if (elseKeyword !== undefined) {
        violations.push(
          diagnosticAt(
            selectedFile,
            elseKeyword,
            ELSE_BRANCH_REQUIREMENT_ID,
            "else and else if branches are not permitted.",
          ),
        );
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return violations;
}

/** Find REQ-031 and REQ-032 violations in selected source files. */
// @see [Tightscript: syntax-style findings include their source and requirement ID.](./diagnostics.md#tightscript-req-004)
// @see [Tightscript: lowercase `get` names are rejected except for approved framework exports.](./syntax-style.md#tightscript-req-031)
// @see [Tightscript: syntax analysis reports each `else` and `else if` branch.](./syntax-style.md#tightscript-req-032)
// @see [Tightscript: syntax-style findings retain the source and rule details required of every diagnostic.](./diagnostics.md#tightscript-prop-req-004-01)
// @see [react-next-compatibility: only an exact local Pages Router callable export enters the REQ-031 exception set.](./framework-compatibility.md#react-next-compatibility-req-009)
// @see [react-next-compatibility: all other lowercase `get` function and method names remain subject to REQ-031.](./framework-compatibility.md#react-next-compatibility-req-010)
// @see [react-next-compatibility: the syntax validator preserves unrelated style rules while applying the narrow exception.](./framework-compatibility.md#react-next-compatibility-req-003)
// @see [react-next-compatibility: an ineligible declaration retains the existing lowercase `get` finding.](./framework-compatibility.md#react-next-compatibility-req-011)
// @see [react-next-compatibility: exact local binding identity controls the Pages Router naming exception.](./framework-compatibility.md#react-next-compatibility-prop-req-009-01)
// @see [react-next-compatibility: unrelated syntax findings remain reportable with an eligible declaration.](./framework-compatibility.md#react-next-compatibility-prop-req-007-01)
export function findSyntaxStyleViolations(analysis, compatibility) {
  const violations = [];
  const eligibleReq031Declarations =
    compatibility?.eligibleReq031Declarations;

  for (const selectedFile of analysis.sourceFiles) {
    violations.push(
      ...syntaxStyleViolations(
        selectedFile,
        analysis.checker,
        eligibleReq031Declarations,
      ),
    );
  }

  return violations;
}
