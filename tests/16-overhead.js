/*
Lesson 16 - How k6 runs your script, and why "overhead" matters

k6 runs every virtual user in its own JavaScript runtime (a small, isolated
VM inside the k6 process - not a separate operating-system VM). For each VU
it runs init, then the default function in a loop; setup and teardown run
once. (Life cycle details: lesson 13.)

Why script size matters:
- Every VU loads its own copy of your script and of every library you
  import. A big library (for example a full npm package bundled in) is
  parsed and kept in memory once PER VU.
- With 20-50 VUs you will not notice. With thousands you see slower start,
  higher CPU and memory on the load generator, and response times that
  measure your machine instead of the system under test.

What to do:
- Prefer k6 built-in modules (k6/http, k6/crypto, k6/encoding ...) and
  the small jslib.k6.io helpers over large npm packages.
- Put large test data in a SharedArray (from k6/data) so all VUs share one copy.
- Estimate realistic VUs from production traffic - do not overestimate.
- Watch CPU and memory of the load generator during the run (keep CPU
  below ~80% and at least ~20% memory free), or the results are not valid.

Run it and look at the init and VU numbers:
  k6 run tests/16-overhead.js
*/

export const options = {
  vus: 3,
  iterations: 6,
};

let counter = 1; // init code - every VU has its own copy

export function setup() {
  console.log(`Inside setup - counter=${counter}`);
  return { name: "My Name is ABCD" };
}

export default function (data) {
  console.log(`Inside default - counter=${counter} VU=${__VU} ITER=${__ITER} DATA is ${data.name}`);
  counter = counter + 1;
}

export function teardown(data) {
  console.log(`Inside teardown - counter=${counter} DATA is ${data.name}`);
}
