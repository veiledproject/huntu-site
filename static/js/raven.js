// A raven in three dimensions, built anew for every frame: a lofted body, a
// wedge tail, and wings with a shoulder, an elbow and a wrist that carry
// every feather. In the model x is forward, y to the side and z up, and one
// unit is the bird's length from beak to tail.
const Raven = (() => {
  const TAU = Math.PI * 2,
    mix = (a, b, t) => a + (b - a) * t,
    clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ease = (a, b, x) => {
    x = clamp((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const comb = (a, x, b, y) => [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y];
  const unit = (a) => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // Along the body: place, half width, half height, height of the middle.
  const BODY = [
    [0.49, 0.003, 0.005, -0.03],
    [0.48, 0.009, 0.016, -0.016],
    [0.455, 0.015, 0.027, -0.003],
    [0.42, 0.02, 0.034, 0.004],
    [0.385, 0.026, 0.038, 0.008],
    [0.368, 0.04, 0.046, 0.011],
    [0.335, 0.052, 0.055, 0.018],
    [0.295, 0.058, 0.061, 0.023],
    [0.25, 0.062, 0.067, 0.013],
    [0.2, 0.07, 0.078, 0.002],
    [0.14, 0.08, 0.088, -0.006],
    [0.06, 0.088, 0.092, -0.01],
    [-0.04, 0.09, 0.092, -0.01],
    [-0.13, 0.074, 0.074, -0.004],
    [-0.21, 0.05, 0.046, 0.002],
    [-0.29, 0.024, 0.018, 0.006],
  ];
  const PRIM = [
    [2, 0.385],
    [-7, 0.455],
    [-16, 0.495],
    [-26, 0.5],
    [-37, 0.47],
    [-48, 0.425],
    [-58, 0.385],
    [-67, 0.355],
    [-75, 0.335],
    [-82, 0.32],
  ];
  const FLOATS = 9,
    TRIANGLES = 12000;

  // One bird into the mesh, whose floats are reused from frame to frame. The
  // pose says where it is and what it does.
  const mesh = () => ({ to: new Float32Array(TRIANGLES * 3 * FLOATS), n: 0 });
  function build(out, pose) {
    const { at, F, S, U, size, phase, amp, spread, look } = pose;
    const world = (p) => [
      at[0] + (F[0] * p[0] + S[0] * p[1] + U[0] * p[2]) * size,
      at[1] + (F[1] * p[0] + S[1] * p[1] + U[1] * p[2]) * size,
      at[2] + (F[2] * p[0] + S[2] * p[1] + U[2] * p[2]) * size,
    ];
    const turn = (p) => [
      F[0] * p[0] + S[0] * p[1] + U[0] * p[2],
      F[1] * p[0] + S[1] * p[1] + U[1] * p[2],
      F[2] * p[0] + S[2] * p[1] + U[2] * p[2],
    ];
    const vertex = (p, n, c, t, kind) => {
      const a = world(p),
        b = turn(n);
      return [a[0], a[1], a[2], b[0], b[1], b[2], c, t, kind];
    };
    const put = (v) => {
      const { to } = out,
        n = out.n;
      for (let i = 0; i < FLOATS; i++) to[n + i] = v[i];
      out.n = n + FLOATS;
    };
    const tri = (a, b, c) => {
      put(a);
      put(b);
      put(c);
    };
    const strip = (rows) => {
      for (let i = 1; i < rows.length; i++)
        for (let j = 1; j < rows[i].length; j++) {
          const a = rows[i - 1][j - 1],
            b = rows[i - 1][j],
            c = rows[i][j - 1],
            d = rows[i][j];
          tri(a, b, c);
          tri(b, d, c);
        }
    };

    // The head keeps watching while the body turns below it.
    const to = [look[0] - at[0], look[1] - at[1], look[2] - at[2]],
      ahead = dot(to, F),
      aside = dot(to, S),
      below = dot(to, U);
    const yaw = clamp(Math.atan2(aside, Math.abs(ahead) + 0.8), -0.55, 0.55),
      nod = clamp(Math.atan2(below, Math.hypot(ahead, aside)) * 0.6, -0.3, 0.12);
    const neck = (p) => {
      const k = ease(0.06, 0.34, p[0]);
      if (!k) return p;
      const o = [0.12, 0, 0],
        a = yaw * k,
        b = nod * k;
      let x = p[0] - o[0],
        y = p[1],
        z = p[2];
      [x, z] = [x * Math.cos(b) - z * Math.sin(b), x * Math.sin(b) + z * Math.cos(b)];
      [x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
      return [o[0] + x, y, z];
    };
    const lift = -0.022 * amp * Math.sin(phase),
      rise = (p) => [p[0], p[1], p[2] + lift];
    const RING = 16,
      rows = BODY.map(([x, w, h, z], i) => {
        const r = [];
        const k = i ? (BODY[i - 1][1] - w) / (BODY[i - 1][0] - x) : -0.4;
        for (let j = 0; j <= RING; j++) {
          const a = (j / RING) * TAU,
            cy = Math.cos(a),
            cz = Math.sin(a);
          const p = neck([x, w * cy, z + h * cz]),
            q = neck([x + 0.01, w * cy, z + h * cz]);
          const f = unit(add(q, p, -1)),
            n = unit(add([0, (cy / Math.max(w, 0.004)) * 0.05, (cz / Math.max(h, 0.004)) * 0.05], f, -k));
          r.push(vertex(rise(p), n, a * 3, i / BODY.length, i < 5 ? 3 : 0));
        }
        return r;
      });
    strip(rows);

    // A feather is a narrow blade with a raised shaft, bent by the air.
    const feather = (root, dir, side, n, len, half, shape, bend, kind, seg = 5) => {
      const r = [];
      for (let i = 0; i <= seg; i++) {
        const t = i / seg,
          w = half * shape(t),
          c = add(add(root, dir, len * t), n, bend * len * t * t);
        r.push([
          vertex(add(c, side, -w), unit(add(n, side, -0.55)), -1, t, kind),
          vertex(add(c, n, w * 0.22), n, 0, t, kind),
          vertex(add(c, side, w), unit(add(n, side, 0.55)), 1, t, kind),
        ]);
      }
      strip(r);
    };
    const broad = (t) => Math.min(1, 0.55 + t * 2.2) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 5)));
    // The outer feathers narrow half-way, which opens the fingers of the wing.
    const finger = (t) =>
      mix(1, 0.6, ease(0.38, 0.62, t)) *
      Math.min(1, 0.6 + t * 2) *
      Math.sqrt(Math.max(0, 1 - Math.pow(t, 7)));

    const down = Math.sin(phase),
      fold = clamp(0.92 * amp * Math.max(0, -Math.sin(phase - 0.25)), 0, 1) + (1 - spread) * 0.35;
    for (const m of [1, -1]) {
      const deg = Math.PI / 180,
        roll = pose.roll * m;
      const e = [
        0.16 + amp * 0.72 * Math.cos(phase) + roll,
        0.05 + amp * 0.62 * Math.cos(phase - 0.3) + roll,
        0.07 + amp * 0.8 * Math.cos(phase - 0.85) - fold * 0.25 + roll,
      ];
      const twist = [0.05, 0.05 - 0.12 * amp * down, 0.02 - 0.34 * amp * down];
      const a = [(-25 - 30 * fold) * deg, (28 + 20 * fold) * deg, (-6 - 58 * fold) * deg];
      const frame = (E, tw) => {
        const O = [0, m * Math.cos(E), Math.sin(E)],
          N = [0, -m * Math.sin(E), Math.cos(E)];
        const X = comb([1, 0, 0], Math.cos(tw), N, Math.sin(tw));
        return { O, X, N: comb(N, Math.cos(tw), [1, 0, 0], -Math.sin(tw)) };
      };
      const dir = (f, g) => comb(f.O, Math.cos(g), f.X, Math.sin(g)),
        across = (f, g) => comb(f.X, Math.cos(g), f.O, -Math.sin(g));
      const shoulder = [0.105, m * 0.06, 0.035 + lift],
        f0 = frame(e[0], twist[0]),
        f1 = frame(e[1], twist[1]),
        f2 = frame(e[2], twist[2]);
      const elbow = add(shoulder, dir(f0, a[0]), 0.2),
        wrist = add(elbow, dir(f1, a[1]), 0.275),
        hand = add(wrist, dir(f2, a[2]), 0.175);
      const load = 0.16 + 0.34 * amp * Math.max(0, down) - 0.12 * amp * Math.max(0, -down),
        open = 1 - 0.42 * fold;
      // Ten primaries on the hand, eleven secondaries on the forearm and
      // five tertials that close the wing to the body.
      const edge = a[2] + PRIM[9][0] * deg * open;
      PRIM.forEach(([g, len], i) => {
        const f = f2,
          ang = a[2] + g * deg * open;
        feather(
          add(lerp(hand, wrist, i / 10), f.N, -0.0016 * i),
          dir(f, ang),
          across(f, ang),
          f.N,
          len,
          i < 5 ? 0.037 : 0.038,
          i < 5 ? finger : broad,
          load * (i < 6 ? 1.15 - i * 0.1 : 0.45),
          1,
          8,
        );
      });
      for (let i = 0; i < 11; i++) {
        const t = i / 10,
          f = frame(mix(mix(e[1], e[2], 0.5), mix(e[0], e[1], 0.6), t), twist[1]),
          ang = mix(edge - 0.05, -96 * deg, ease(0, 0.7, t));
        feather(
          add(lerp(wrist, elbow, t), f.N, -0.017 - 0.0012 * i),
          dir(f, ang),
          across(f, ang),
          f.N,
          mix(0.325, 0.3, t),
          0.035,
          broad,
          -0.1 + load * 0.3,
          1,
          6,
        );
      }
      for (let i = 0; i < 6; i++) {
        const t = (i + 0.6) / 6,
          f = frame(mix(e[0], 0.05, t * 0.6), twist[0]),
          ang = mix(-96, -84, t) * deg;
        feather(
          add(lerp(elbow, shoulder, t), f.N, -0.03),
          dir(f, ang),
          across(f, ang),
          f.N,
          mix(0.3, 0.25, t),
          0.037,
          broad,
          -0.1,
          1,
          5,
        );
      }
      // Rows of coverts lie over the roots, above and below, as on a roof.
      const lead = (s) =>
        s < 0.62
          ? add(lerp(shoulder, wrist, s / 0.62), [1, 0, 0], Math.sin((s / 0.62) * Math.PI) * 0.012)
          : lerp(wrist, hand, (s - 0.62) / 0.38);
      for (const face of [1, -1])
        for (const [back, len, n, up] of [
          [0.092, 0.175, 17, 0.002],
          [0.046, 0.125, 20, 0.008],
          [0.004, 0.092, 23, 0.013],
        ])
          for (let i = 0; i <= n; i++) {
            const s = i / n,
              E =
                s < 0.62
                  ? mix(e[0], mix(e[1], e[2], ease(0.35, 0.62, s) * 0.5), ease(0, 0.4, s))
                  : mix(mix(e[1], e[2], 0.5), e[2], ease(0.62, 0.8, s)),
              f = frame(E, mix(twist[0], twist[2], ease(0.3, 0.9, s)));
            const ang =
                s < 0.55
                  ? mix(-88 * deg, edge, ease(0.1, 0.55, s))
                  : mix(edge, a[2] - 14 * deg, ease(0.55, 1, s)),
              d = dir(f, ang),
              k = 1 - 0.3 * ease(0.7, 1, s);
            const N = comb(f.N, face, f.N, 0),
              thick = (up + 0.01) * face * (1 - 0.5 * s);
            feather(
              add(add(lead(s), d, back * k), f.N, thick),
              d,
              across(f, ang),
              N,
              len * k,
              0.56 / n,
              broad,
              -0.1,
              2,
              3,
            );
          }
      // The bone of the leading edge, a thin tube.
      const tube = [];
      for (let i = 0; i <= 14; i++) {
        const s = i / 14,
          p = lead(s),
          r = mix(0.024, 0.007, s),
          f = frame(mix(e[0], e[2], ease(0.2, 0.8, s)), 0),
          q = [];
        for (let j = 0; j <= 8; j++) {
          const b = (j / 8) * TAU,
            n = comb(f.X, Math.cos(b), f.N, Math.sin(b));
          q.push(vertex(add(add(p, f.X, -r * 0.5), n, r), n, 0.6, s, 2));
        }
        tube.push(q);
      }
      strip(tube);
    }
    // The wedge of the tail opens in a turn and tips against it.
    const fan = mix(0.13, 0.36, spread) - 0.05 * amp,
      tip = pose.tail;
    for (let i = 0; i < 12; i++) {
      const u = (i - 5.5) / 5.5,
        ang = u * fan,
        len = 0.335 - 0.085 * Math.abs(u) ** 1.4;
      const d = [-Math.cos(ang), Math.sin(ang), -u * tip * 0.5 - 0.02 + 0.05 * amp * down],
        n = unit([0, tip * 0.6, 1]);
      feather(
        [-0.17, u * 0.034, 0.006 - Math.abs(u) * 0.008 + lift],
        unit(d),
        [Math.sin(ang), Math.cos(ang), 0],
        n,
        len,
        0.03,
        broad,
        -0.04,
        1,
        5,
      );
    }
    // Two eyes, set behind the beak. The light starts at the one in view, and
    // glides across the brow as the head turns, since a jump would show.
    const eyes = [1, -1].map((m) => {
      const o = [0.352, m * 0.0425, 0.029],
        ball = [];
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * Math.PI,
          q = [];
        for (let j = 0; j <= 8; j++) {
          const b = (j / 8) * TAU,
            n = [Math.cos(a), Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b)];
          q.push(vertex(rise(neck(add(o, n, 0.0115))), n, 0, 0, 4));
        }
        ball.push(q);
      }
      strip(ball);
      return world(rise(neck(add(o, [0.004, m * 0.01, 0]))));
    });
    const far = eyes.map((e) => Math.hypot(e[0], e[1] - 2.75, e[2])),
      side = ease(-0.085, 0.085, (far[1] - far[0]) / size);
    return lerp(eyes[1], eyes[0], side);
  }

  // The two birds have minds of their own. Each picks a place to go, turns
  // towards it as sharply as a bird can, beats its wings to climb and glides
  // to sink. While they see the house they keep to it; with the veil down
  // they have lost it, and search the whole valley.
  function flock(home, seed) {
    let n = seed;
    const rnd = (a = 0, b = 1) => {
      n = (n * 16807) % 2147483647;
      return a + ((b - a) * n) / 2147483647;
    };
    const birds = [0, 1].map((i) => ({
      i,
      p: [home().x + (i ? 2.6 : -2.2), i ? 6.9 : 5.6, i ? 15.5 : 12],
      q: i ? 2.6 : -0.4,
      w: 0,
      vy: 0,
      v: 2,
      lean: 0,
      climb: 0,
      phase: i * 2,
      amp: 0,
      beat: 0,
      wait: 0,
      aim: [home().x, 0.2, 14],
      scan: i * 3,
      lost: false,
    }));
    const inView = (c, p) => {
      const wide = (c.wide * p[2]) / 1.2;
      p[0] = clamp(p[0], -wide * 0.84, wide * 0.84);
      p[1] = clamp(p[1], Math.max(c.low, c.land(p[0], p[2]) + 1.3), 2.75 + (c.top * p[2]) / 1.2);
      return p;
    };
    // Of a few places the bird mostly takes the one ahead of it, and now and
    // then, on a whim, any other.
    function choose(b, c, lost) {
      let best = 1e9;
      const whim = rnd() < (lost ? 0.2 : 0.1);
      for (let k = 0; k < (whim ? 1 : 6); k++) {
        let g;
        if (lost) {
          const z = rnd() < 0.45 ? rnd(16, 26) : rnd(10.5, 16);
          g = [((rnd(-c.wide, c.wide) * z) / 1.2) * 0.9, rnd(4.2, 7.5) + (z - 12) * 0.3, z];
        } else {
          const a = rnd(0, TAU),
            q = rnd(1.8, c.reach);
          g = [
            c.x + Math.cos(a) * q,
            c.y + rnd(-1, 1.1) + (b.i ? 0.7 : 0),
            clamp(13.4 + Math.sin(a) * q, 10.6, 18),
          ];
        }
        inView(c, g);
        const to = Math.atan2(g[2] - b.p[2], g[0] - b.p[0]),
          far = Math.hypot(g[2] - b.p[2], g[0] - b.p[0]),
          cost =
            Math.abs(Math.atan2(Math.sin(to - b.q), Math.cos(to - b.q))) + (far < 3 ? 1.2 : 0) + rnd(0, 0.5);
        if (cost < best) {
          best = cost;
          b.goal = g;
        }
      }
      b.wait = lost ? rnd(3, 8) : rnd(4, 9);
      if (rnd() < 0.22) b.beat = rnd(0.6, 1.4);
    }
    function step(dt, veil) {
      const c = home(),
        lost = veil > 0.45;
      for (const b of birds) {
        if (b.lost !== lost) {
          b.lost = lost;
          b.wait = 0;
          b.beat = 1.1;
        }
        b.wait -= dt;
        const d = b.goal ? Math.hypot(b.goal[0] - b.p[0], b.goal[2] - b.p[2]) : 0;
        if (b.wait <= 0 || d < 1.1) choose(b, c, lost);
        let to = Math.atan2(b.goal[2] - b.p[2], b.goal[0] - b.p[0]);
        const o = birds[1 - b.i],
          gap = Math.hypot(...add(b.p, o.p, -1));
        if (gap < 2.3) to = Math.atan2(b.p[2] - o.p[2], b.p[0] - o.p[0]);
        const edge = (c.wide * b.p[2]) / 1.2;
        if (
          (Math.abs(b.p[0]) > edge * 0.78 && b.p[0] * Math.cos(b.q) > 0) ||
          (b.p[2] < 9.8 && Math.sin(b.q) < 0)
        )
          to = Math.atan2(
            13.5 - b.p[2],
            (Math.abs(b.p[0]) > edge * 0.78 ? edge * 0.35 * Math.sign(b.p[0]) : b.p[0]) - b.p[0],
          );
        const err = Math.atan2(Math.sin(to - b.q), Math.cos(to - b.q)),
          most = lost ? 1.0 : 0.88;
        b.w += (clamp(err * 0.65, -most, most) - b.w) * Math.min(1, dt * 1.7);
        b.q += b.w * dt;
        const vy = clamp((b.goal[1] - b.p[1]) * 0.42, -0.7, 0.52);
        b.vy += (vy - b.vy) * Math.min(1, dt * 1.1);
        b.v += ((lost ? 1.95 : 1.55) * (c.wide < 0.3 ? 0.72 : 1) - b.vy * 0.7 - b.v) * Math.min(1, dt * 0.8);
        b.p = add(b.p, [Math.cos(b.q) * b.v, b.vy, Math.sin(b.q) * b.v], dt);
        const floor = c.land(b.p[0], b.p[2]) + 1.0;
        if (b.p[1] < floor) b.p[1] += (floor - b.p[1]) * Math.min(1, dt * 4);
        b.beat -= dt;
        const work = clamp(
          (b.beat > 0 ? 0.75 : 0) + b.vy * 1.5 + (1.6 - b.v) * 0.8 + Math.abs(b.w) * 0.15 - 0.08,
          0,
          1,
        );
        b.amp += (work - b.amp) * Math.min(1, dt * 2.2);
        b.phase = (b.phase + dt * TAU * (1.25 + 0.4 * b.amp)) % TAU;
        b.lean += (clamp(b.w * 0.72, -0.7, 0.7) - b.lean) * Math.min(1, dt * 2.4);
        b.climb += (Math.atan2(b.vy, b.v) * 0.8 + 0.05 - b.climb) * Math.min(1, dt * 3);
        // Lost, the light wanders over the ground ahead and finds nothing.
        b.scan += dt * 0.65;
        let look = [c.x + 0.5 * Math.sin(b.scan * 0.7 + b.i), 0.2, 14 + 0.4 * Math.sin(b.scan * 0.9)];
        if (lost) {
          const a = b.q + 0.9 * Math.sin(b.scan * 1.15 + b.i * 2) + 0.5 * Math.sin(b.scan * 2.3),
            r = 4 + 1.6 * Math.sin(b.scan * 0.8 + 1);
          const x = b.p[0] + Math.cos(a) * r,
            z = clamp(b.p[2] + Math.sin(a) * r, 8.5, 26);
          look = [x, c.land(x, z), z];
        }
        b.aim = lerp(b.aim, look, Math.min(1, dt * (lost ? 1.7 : 1.3)));
      }
    }
    return { birds, step };
  }
  // Two states of one bird, mixed: a film uses it to come round to its start.
  const blend = (a, b, t) => {
    const turn = (x, y) => x + Math.atan2(Math.sin(y - x), Math.cos(y - x)) * t,
      o = {};
    for (const k of ["lean", "climb", "amp", "w", "scan"]) o[k] = mix(a[k], b[k], t);
    return {
      ...a,
      ...o,
      p: lerp(a.p, b.p, t),
      aim: lerp(a.aim, b.aim, t),
      q: turn(a.q, b.q),
      phase: turn(a.phase, b.phase),
    };
  };
  function pose(b, size) {
    const c = Math.cos(b.q),
      s = Math.sin(b.q),
      S0 = [-s, 0, c],
      F = [c * Math.cos(b.climb), Math.sin(b.climb), s * Math.cos(b.climb)],
      up = [-c * Math.sin(b.climb), Math.cos(b.climb), -s * Math.sin(b.climb)];
    const U = comb(up, Math.cos(b.lean), S0, Math.sin(b.lean)),
      S = comb(S0, Math.cos(b.lean), up, -Math.sin(b.lean));
    return {
      at: add(b.p, [0, 1, 0], -0.05 * size * b.amp * Math.cos(b.phase - 0.4)),
      F,
      S,
      U,
      size,
      phase: b.phase,
      amp: b.amp,
      spread: mix(1, 0.8, b.amp),
      roll: 0.05 * Math.sin(b.scan * 2.1 + b.i * 3),
      tail: clamp(-b.w * 0.4, -0.45, 0.45) + 0.07 * Math.sin(b.scan * 1.7),
      look: b.aim,
    };
  }
  return { build, mesh, pose, flock, blend, FLOATS };
})();
