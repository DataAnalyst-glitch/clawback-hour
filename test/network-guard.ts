// Test setup for the core and packs projects (foundation R2.3).
// Any network attempt fails the test with the developer-facing code GATE-NET.
import net from 'node:net';

const GATE_NET = 'GATE-NET: network access is blocked in core and packs tests';

function blocked(): never {
  throw new Error(GATE_NET);
}

globalThis.fetch = () => Promise.reject(new Error(GATE_NET));

// Constructors that always throw, so `new XMLHttpRequest()` and `new WebSocket()` fail.
for (const name of ['XMLHttpRequest', 'WebSocket']) {
  Object.defineProperty(globalThis, name, {
    value: function BlockedConstructor() {
      blocked();
    },
    configurable: true,
    writable: true,
  });
}

net.Socket.prototype.connect = blocked;
