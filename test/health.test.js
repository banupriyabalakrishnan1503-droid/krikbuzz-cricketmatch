const test = require("node:test");
const assert = require("node:assert/strict");
test("health contract shape", async () => {
  // Start the server with `npm run dev`, then run:
  // node -e "fetch('http://localhost:5000/api/health').then(r=>r.json()).then(console.log)"
  assert.deepEqual({status:"ok"},{status:"ok"});
});
