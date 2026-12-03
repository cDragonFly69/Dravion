// Exercise the real request listener and SQLite store without opening a network port or an Electron window.
import assert from "node:assert/strict";
import { Server } from "node:http";
import inject from "light-my-request";
import { startHostServer } from "../../../../apps/desktop-client/host/server.ts";
import { skillsFixture } from "../../../../apps/desktop-client/test/workspace-skills.fixture.ts";

const expectedStatus = Number(process.argv[2]);
assert.ok([200, 501].includes(expectedStatus));
const close = [];
const f = await skillsFixture(close);
const host = "127.0.0.1:41230";
let listener;
const listen = Server.prototype.listen;
Server.prototype.listen = function (_port, _host, ready) {
  listener = this.listeners("request")[0];
  this.address = () => ({ address: "127.0.0.1", family: "IPv4", port: 41230 });
  this.close = callback => { callback(); return this; };
  ready();
  return this;
};
try {
  const server = await startHostServer({ root: f.root, renderer: f.root, runtime: f.runtime, token: "isolated-deletion-test" });
  close.push(() => server.close());
  const request = (method, url, payload) => inject(listener, { method, url,
    headers: { host, authorization: "Bearer isolated-deletion-test", "content-type": "application/json" }, payload });
  const group = async () => {
    const response = await request("POST", "/api/groups", { name: "新群聊", memberIds: ["employee"] });
    assert.equal(response.statusCode, 200);
    return response.json().group.id;
  };
  const target = await group(), other = await group();
  const response = await request("DELETE", "/api/groups/" + target);
  assert.equal(response.statusCode, expectedStatus);
  const after = (await request("GET", "/api/bots")).json().groups.map(group => group.id);
  const targetPresent = after.includes(target), otherPresent = after.includes(other);
  assert.equal(targetPresent, expectedStatus === 501);
  assert.equal(otherPresent, true);
  const historyStatus = (await request("GET", "/api/threads/" + target + "/messages")).statusCode;
  assert.equal(historyStatus, targetPresent ? 200 : 404);
  console.log(JSON.stringify({ method: "DELETE", route: "/api/groups/:id", transport: "in-process HTTP listener",
    status: response.statusCode, body: response.json(), targetPresent, otherPresent, historyStatus }, null, 2));
} finally {
  Server.prototype.listen = listen;
  for (const dispose of close.reverse()) await dispose();
}
