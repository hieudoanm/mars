import { parseCellDirectives } from '../cellDirectives';

describe('parseCellDirectives', () => {
  it('parses // dep: and // deps: forms', () => {
    const directives = parseCellDirectives('// dep: serde@1.0\n// deps: tokio\nlet x = 1;');
    expect(directives.dependencies).toEqual([
      ['serde', '1.0'],
      ['tokio', '*'],
    ]);
  });

  it('parses // timeout:', () => {
    const directives = parseCellDirectives('// timeout: 30s\nloop {}');
    expect(directives.timeoutMillis).toBe(30000);
  });

  it('parses unitless timeouts and rejects invalid values', () => {
    expect(parseCellDirectives('// timeout: 5\nx').timeoutMillis).toBe(5000);
    expect(parseCellDirectives('// timeout: 0s\nx').timeoutMillis).toBeNull();
    expect(parseCellDirectives('// timeout: soon\nx').timeoutMillis).toBeNull();
  });

  it('ignores dep directives with empty specs', () => {
    expect(parseCellDirectives('// dep:\n// deps:   \nx').dependencies).toEqual([]);
  });
});
