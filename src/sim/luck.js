import { clamp, sigmoid } from './rng.js';

// The two buttons feed one number from -1 to 1. It tilts every uncertain
// outcome, and steps 0.1 back to zero each time something good or bad happens.
export const STEP = 0.1;
const STRENGTH = 2.2;

export class Luck {
  constructor(value = 0) { this.value = value; }
  press(sign) { this.value = round(clamp(this.value + STEP * Math.sign(sign), -1, 1)); }
  settle() {
    if (Math.abs(this.value) < STEP / 2) this.value = 0;
    else this.value = round(this.value - STEP * Math.sign(this.value));
  }
  // Probability of a GOOD thing with base chance p, after the tilt.
  good(p) {
    p = clamp(p, 0.001, 0.999);
    return sigmoid(Math.log(p / (1 - p)) + STRENGTH * this.value);
  }
  bad(p) { return 1 - this.good(1 - p); }
}
const round = (x) => Math.round(x * 10) / 10 || 0;
