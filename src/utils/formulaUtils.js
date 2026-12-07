// The paper only draws $...$ that sits on one line
export const toInlineMath = (latex) => `$${latex.replace(/\s*\n\s*/g, ' ')}$`;
