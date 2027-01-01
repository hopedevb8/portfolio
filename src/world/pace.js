/**
 * Building the town takes a second or two. Done in one go it would freeze the page, so it is cut
 * into short turns: `if (due()) { await rest(); }` lets the browser draw and answer in between.
 */
const TURN = 6; // ms
let began = 0;

const pause = () => {
  if (window.scheduler && window.scheduler.yield) {
    return window.scheduler.yield();
  }
  return new Promise(resolve => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(0);
  });
};

export const due = () => performance.now() - began > TURN;

export const rest = async () => {
  await pause();
  began = performance.now();
};

/** Resolves once the graphics card has every shader ready. Using one before that holds up the page. */
export const built = async renderer => {
  const { programs } = renderer.info;
  const until = performance.now() + 8000;
  while (!programs.every(p => p.isReady()) && performance.now() < until) {
    await new Promise(resolve => setTimeout(resolve, 16));
  }
  for (const program of [...programs]) {
    program.getUniforms();
    program.getAttributes();
    if (due()) {
      await rest();
    }
  }
};
