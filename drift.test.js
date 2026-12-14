// Run immediately after drive.js in the same JavaScript scope.
// Throws with a scenario name on failure. No DOM, WebGL or dependencies.
function testDrift() {
  let passed = 0;
  for (const hz of [30, 60, 100, 120, 144, 240]) {
    const dt = 1 / hz;
    const fresh = () => ({ ...createDrive(), speed: 46 });
    function advance(d, seconds, steer = 1, drift = true, curve = .18, brake = false) {
      for (let i = 0; i < Math.round(seconds * hz); i++)
        driveStep(d, dt, steer, brake, drift, curve, 2600);
      return d;
    }
    function check(ok, name) {
      if (!ok) throw Error(name + ' at ' + hz + ' Hz');
      passed++;
    }

    for (const side of [-1, 1]) {
      const d = advance(fresh(), .8, side, true, side * .18);
      check(d.ready && !d.boosts, 'clean drift charges before release');
      advance(d, dt, 0, false, 0);
      check(d.boosts === 1 && d.boost > 0 && !d.ready, 'simultaneous release');
      const control = { ...d, boost: 0 };
      advance(d, .65, 0, false, 0);
      advance(control, .65, 0, false, 0);
      check(d.speed > control.speed + 3, 'real speed gain');
      const stop = advance({ ...d }, dt, 0, false, 0, true);
      check(stop.boost === 0, 'brake cancels boost');
      advance(d, 1.4, 0, false, 0);
      check(d.boosts === 1 && d.boost === 0, 'single boost expires');
    }

    for (const [label, d] of [
      ['straight', advance(fresh(), .8, 1, true, 0)],
      ['wrong way', advance(fresh(), .8, -1)],
      ['no steering', advance(fresh(), .8, 0)],
      ['too short', advance(fresh(), .23)],
      ['held too long', advance(fresh(), 1.6)],
      ['brake', advance(advance(fresh(), .8), dt, 1, true, .18, true)],
      ['impact', { ...advance(fresh(), .8), impact: 1 }],
      ['too slow', advance(createDrive(), .8)],
      ['still boosted', advance({ ...fresh(), boost: 1.6 }, .8)]
    ]) {
      advance(d, .1, 0, false, 0);
      check(!d.boosts && !d.ready, label);
    }

    const spam = fresh();
    for (let i = 0; i < 12; i++) {
      advance(spam, .1);
      advance(spam, .04, 1, false);
    }
    check(!spam.boosts, 'button spam');
  }
  return passed;
}
testDrift();
