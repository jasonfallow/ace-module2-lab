function safeUnescapeString (str) {
  return str.replace(/\\(.)/g, (match, char) => {
    switch (char) {
      case 'n': return '\n'
      case 'r': return '\r'
      case 't': return '\t'
      case 'b': return '\b'
      case 'f': return '\f'
      default: return char
    }
  })
}

function safeEval (code) {
  const singleQuoteMatch = code.match(/^'([^'\\]*(?:\\.[^'\\]*)*)'$/)
  if (singleQuoteMatch !== null) {
    return safeUnescapeString(singleQuoteMatch[1])
  }

  const doubleQuoteMatch = code.match(/^"([^"\\]*(?:\\.[^"\\]*)*)"$/)
  if (doubleQuoteMatch !== null) {
    return safeUnescapeString(doubleQuoteMatch[1])
  }

  const backtickMatch = code.match(/^`([^`\\]*(?:\\.[^`\\]*)*)`$/)
  if (backtickMatch !== null && !code.includes('${')) {
    return safeUnescapeString(backtickMatch[1])
  }

  if (/^[0-9+\-*/%().\s]+$/.test(code)) {
    return eval(code)
  }

  throw new Error('Unsafe code expression')
}

// Test cases
const testCases = [
  { input: "'<script>alert(`xss`)</script>'", expected: "<script>alert(`xss`)</script>" },
  { input: '"<script>alert(`xss`)</script>"', expected: "<script>alert(`xss`)</script>" },
  { input: '`<script>alert(\\`xss\\`)</script>`', expected: "<script>alert(`xss`)</script>" },
  { input: "7*7", expected: 49 },
  { input: "1 + 2 * (3 - 4) / 5", expected: 0.6 },
  { input: "global.process.mainModule.require('child_process').execSync('id')", shouldThrow: true },
  { input: "console.log(1)", shouldThrow: true },
  { input: "`hello ${console.log(1)}`", shouldThrow: true },
  { input: "'escaped \\' quote'", expected: "escaped ' quote" }
];

for (const tc of testCases) {
  try {
    const res = safeEval(tc.input);
    if (tc.shouldThrow) {
      console.error(`FAIL: Expected to throw for input: ${tc.input}, but got: ${res}`);
    } else if (res !== tc.expected) {
      console.error(`FAIL: Input: ${tc.input}, Expected: ${tc.expected}, Got: ${res}`);
    } else {
      console.log(`PASS: Input: ${tc.input} -> ${res}`);
    }
  } catch (err) {
    if (tc.shouldThrow) {
      console.log(`PASS: Input: ${tc.input} threw error as expected (${err.message})`);
    } else {
      console.error(`FAIL: Input: ${tc.input} threw unexpected error: ${err.message}`);
    }
  }
}
