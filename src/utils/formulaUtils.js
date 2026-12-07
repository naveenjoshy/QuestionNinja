// The paper only draws $...$ that sits on one line and has no inner $ signs
export const toInlineMath = (latex) => `$${latex.replace(/\s*\n\s*/g, ' ').replace(/\$/g, '')}$`;
