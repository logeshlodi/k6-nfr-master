/*
Lesson 23 - WebSockets: a connection that stays open

HTTP is request and answer: the client asks, the server answers, done.
A WebSocket starts as an HTTP request (an "upgrade") and then stays open,
and both sides can send messages at any time: chats, live prices, order
status, game state.

That changes what you measure:
- ws_connecting ............ time to open the connection (the HTTP upgrade)
- ws_session_duration ...... how long a connection stayed open
- ws_msgs_sent / received .. message counts
- your own Trend for the round trip of a message, because k6 cannot know
  which answer belongs to which message - only your protocol knows that.

QuickPizza's /ws endpoint sends every message it receives to every open
connection (a broadcast, like a chat room). So each message carries an id,
and a VU waits for its own messages to come back and ignores everyone else's.

How a WebSocket test runs in k6:
- k6/websockets works with events (open, message, error, close), like a
  browser. The default function returns at once; the VU stays in the
  iteration until the socket closes. So every path must end in ws.close().
- sleep() blocks the event loop, so inside a WebSocket test wait with
  setTimeout instead (here: keep the socket open a second, then close).
- Use a timer as a safety net: if an answer never comes, close anyway and
  count a failure, or the iteration hangs until the test ends.

Run it:
  k6 run tests/23-websockets.js
  k6 run --vus 20 --duration 30s tests/23-websockets.js

Things to try:
- Raise MESSAGES and watch the round-trip p(95) as the broadcast fan-out grows
  (20 VUs x 5 messages = 100 messages delivered to 20 sockets each).
- Stop QuickPizza during a run and see the error event and the failed checks.

New in this repository (2026), ideas from the bookmarked isItObservable/k6
project and Grafana's QuickPizza examples, written fresh for this repo.
*/

import { check } from "k6";
import { Counter, Rate, Trend } from "k6/metrics";
import { setTimeout, clearTimeout } from "k6/timers";
import { WebSocket } from "k6/websockets";
import { wsUrl } from "../env.js";

const MESSAGES = Number(__ENV.MESSAGES || 3);
const TIMEOUT_MS = Number(__ENV.WS_TIMEOUT_MS || 5000);
// A real user keeps the socket open a while: this is the WebSocket version of think time.
const STAY_OPEN_MS = Number(__ENV.STAY_OPEN_MS || 1000);

// The round trip of one message: sent -> broadcast back to this socket.
const roundTrip = new Trend("ws_round_trip", true);
// Did every message of an iteration come back before the timeout?
const allEchoed = new Rate("ws_all_echoed");
// Messages from other VUs that this socket saw (the broadcast at work).
const othersSeen = new Counter("ws_messages_from_others");

export const options = {
  vus: 2,
  duration: "10s",
  thresholds: {
    ws_connecting: ["p(95)<500"], // opening the socket is fast
    ws_round_trip: ["p(95)<300"], // a message comes back quickly
    ws_all_echoed: ["rate>0.99"], // and none get lost
  },
};

export default function () {
  // One id per iteration, so a VU can tell its own messages apart.
  const sender = `vu${__VU}-it${__ITER}`;
  const sentAt = {};
  let received = 0;
  let finished = false;

  const ws = new WebSocket(wsUrl("/ws"));

  const finish = (ok) => {
    if (finished) return;
    finished = true;
    clearTimeout(safetyNet);
    allEchoed.add(ok);
    check(received, { "every message came back": (n) => n === MESSAGES });
    // sleep() would block the event loop, so wait with a timer before closing.
    setTimeout(() => ws.close(), ok ? STAY_OPEN_MS : 0);
  };

  // If the server never answers, give up after TIMEOUT_MS instead of hanging.
  const safetyNet = setTimeout(() => finish(false), TIMEOUT_MS);

  ws.onopen = () => {
    for (let i = 1; i <= MESSAGES; i++) {
      const id = `${sender}-${i}`;
      sentAt[id] = Date.now();
      ws.send(JSON.stringify({ id, sender, msg: "pizza status?" }));
    }
  };

  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.sender !== sender) {
      othersSeen.add(1);
      return;
    }
    if (sentAt[message.id] !== undefined) {
      roundTrip.add(Date.now() - sentAt[message.id]);
      delete sentAt[message.id];
      received++;
    }
    if (received === MESSAGES) finish(true);
  };

  ws.onerror = (event) => {
    console.warn(`WebSocket error for ${sender}: ${event.error}`);
    finish(false);
  };
}
