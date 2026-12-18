// Usage: node diff.mjs old.json new.json — prints every difference between two probe runs.
import { readFileSync } from 'node:fs';

const [, , a, b] = process.argv;
const oldRun = JSON.parse(readFileSync(a, 'utf8'));
const newRun = JSON.parse(readFileSync(b, 'utf8'));
let differences = 0;
const report = (where, oldValue, newValue) => {
  differences++;
  console.log(
    `- ${where}\n    old: ${JSON.stringify(oldValue)}\n    new: ${JSON.stringify(newValue)}`,
  );
};
for (const [index, step] of oldRun.entries()) {
  const other = newRun[index];
  if (!other || other.label !== step.label) {
    report(`step ${index}`, step.label, other?.label);
    continue;
  }
  if (step.label === 'storage') {
    // Timestamps differ between runs; compare the shape only.
    const shape = (value) =>
      JSON.stringify(JSON.parse(value ?? 'null'), (k, v) =>
        typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? '<time>' : v,
      );
    if (shape(step.value) !== shape(other.value)) report('storage', step.value, other.value);
    continue;
  }
  if (step.label === 'errors' || step.label === 'tab-order') {
    if (JSON.stringify(step) !== JSON.stringify(other)) report(step.label, step, other);
    continue;
  }
  for (const key of ['url', 'title', 'lang', 'scroll', 'activeTag']) {
    if (step[key] !== other[key]) report(`${step.label} ${key}`, step[key], other[key]);
  }
  if (step.aria !== other.aria) report(`${step.label} aria`, step.aria, other.aria);
  for (const [selector, elements] of Object.entries(step.boxes)) {
    const others = other.boxes[selector] ?? [];
    if (elements.length !== others.length) {
      report(`${step.label} ${selector} count`, elements.length, others.length);
      continue;
    }
    elements.forEach((element, i) => {
      for (const [prop, value] of Object.entries(element)) {
        if (JSON.stringify(value) !== JSON.stringify(others[i][prop])) {
          report(`${step.label} ${selector}[${i}].${prop}`, value, others[i][prop]);
        }
      }
    });
  }
}
console.log(differences ? `${differences} difference(s)` : 'identical');
