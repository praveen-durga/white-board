// Engine expressions over rule ids:
//   R6                       a rule
//   R1 and R2, R1 or R2      also & / && and | / ||
//   not R4                   also !
//   2 of (R1, R2, R3)        at least 2 of the list; also "any two of", "any of", "all of"
//   ( ... )                  grouping
// "and" binds tighter than "or", so "2 of (R1, R2, R3) and R6" needs no extra brackets.

export type ScanExpression =
  | { op: 'rule'; id: string }
  | { op: 'not'; item: ScanExpression }
  | { op: 'and' | 'or'; items: ScanExpression[] }
  | { op: 'atLeast'; count: number | 'all'; items: ScanExpression[] };

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

function tokenize(text: string): string[] {
  const tokens = text.match(/&&|\|\||[()!,&|]|[A-Za-z0-9_]+|\S/g) ?? [];
  return tokens.map((token) => {
    const lower = token.toLowerCase();
    if (lower === '&&' || lower === '&') return 'and';
    if (lower === '||' || lower === '|') return 'or';
    if (lower === '!') return 'not';
    return /^[a-z]+$/.test(lower) && !/^r\d+$/.test(lower) ? lower : token.toUpperCase();
  });
}

export function parseScanExpression(text: string): ScanExpression {
  const tokens = tokenize(text);
  let index = 0;
  const peek = () => tokens[index];
  const next = () => tokens[index++];
  const expect = (token: string) => {
    if (next() !== token) {
      throw new Error(`expected "${token}"${peek() ? ` before "${peek()}"` : ' at the end'}`);
    }
  };

  const countOf = (token: string | undefined): number | 'all' | null => {
    if (token === undefined) return null;
    if (token === 'all') return 'all';
    if (/^\d+$/.test(token)) return Number(token);
    return NUMBER_WORDS[token] ?? null;
  };

  const parseOr = (): ScanExpression => {
    const items = [parseAnd()];
    while (peek() === 'or') {
      next();
      items.push(parseAnd());
    }
    return items.length === 1 ? items[0] : { op: 'or', items };
  };

  const parseAnd = (): ScanExpression => {
    const items = [parseNot()];
    while (peek() === 'and') {
      next();
      items.push(parseNot());
    }
    return items.length === 1 ? items[0] : { op: 'and', items };
  };

  const parseNot = (): ScanExpression => {
    if (peek() === 'not') {
      next();
      return { op: 'not', item: parseNot() };
    }
    return parsePrimary();
  };

  const parseList = (count: number | 'all'): ScanExpression => {
    expect('of');
    expect('(');
    const items = [parseOr()];
    while (peek() === ',') {
      next();
      items.push(parseOr());
    }
    expect(')');
    if (count !== 'all' && (count < 1 || count > items.length)) {
      throw new Error(`"${count} of" needs between 1 and ${items.length}`);
    }
    return { op: 'atLeast', count, items };
  };

  const parsePrimary = (): ScanExpression => {
    const token = next();
    if (token === undefined) {
      throw new Error('the expression ends too early');
    }
    if (token === '(') {
      const inner = parseOr();
      expect(')');
      return inner;
    }
    if (/^R\d+$/.test(token)) {
      return { op: 'rule', id: token };
    }
    if (token === 'any') {
      // "any of (...)" is at least one; "any two of (...)" is at least two.
      const count = peek() === 'of' ? 1 : countOf(next());
      if (count === null) {
        throw new Error('"any" must be followed by "of" or a number');
      }
      return parseList(count);
    }
    const count = countOf(token);
    if (count !== null) {
      return parseList(count);
    }
    throw new Error(`unexpected "${token}"`);
  };

  if (!tokens.length) {
    throw new Error('the expression is empty');
  }
  const expression = parseOr();
  if (index < tokens.length) {
    throw new Error(`unexpected "${tokens[index]}"`);
  }
  return expression;
}

export function expressionRuleIds(expression: ScanExpression): string[] {
  switch (expression.op) {
    case 'rule':
      return [expression.id];
    case 'not':
      return expressionRuleIds(expression.item);
    default:
      return expression.items.flatMap(expressionRuleIds);
  }
}

export function evaluateScanExpression(expression: ScanExpression, active: Set<string>): boolean {
  switch (expression.op) {
    case 'rule':
      return active.has(expression.id);
    case 'not':
      return !evaluateScanExpression(expression.item, active);
    case 'and':
      return expression.items.every((item) => evaluateScanExpression(item, active));
    case 'or':
      return expression.items.some((item) => evaluateScanExpression(item, active));
    case 'atLeast': {
      const hits = expression.items.filter((item) => evaluateScanExpression(item, active)).length;
      return hits >= (expression.count === 'all' ? expression.items.length : expression.count);
    }
  }
}
