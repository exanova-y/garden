// An edition's "wave" bobs some graphics up and down on a sine curve:
//   "wave": {"amplitude": "1.2vw", "seconds": 10, "members": ["hex-bee", …]}
// Each member keeps its place, size and tilt from positions.json and moves
// only in y, by amplitude × sin(angle) (css/wave.css). Periods and starting
// phases differ per member, spread by its place in the list, so neighbours
// never rise and fall together.
module.exports = function waveOf(wave, items) {
  if (!wave) return [];
  return wave.members.map((name, index) => {
    if (!items[name]) throw new Error(`data/positions.json: wave member "${name}" is not on the desk`);
    items[name].waves = true; // index.html adds the .waver class
    // Multiplying by primes and wrapping scatters the values without randomness,
    // so every build places them the same way.
    const period = wave.seconds * (0.75 + ((index * 37) % 50) / 100);
    const start = (index * 137) % 360;
    return { name, amplitude: wave.amplitude, seconds: Math.round(period * 10) / 10, start };
  });
};
