import { clamp } from './draw.js';
import { createPlayer } from './sound.js';

/* A beat counter that runs on the frame clock while silent and on the audio clock while playing, so what is drawn
   lines up with what is heard. seconds() is the length of one beat; onBeat(index, when, player) schedules its sound. */
export function createTransport(seconds, onBeat) {
  let pos = 0;
  let last = null;
  let origin = 0;
  let anchor = 0;
  let next = 0;
  const player = createPlayer((until) => {
    for (; ; next++) {
      const when = anchor + (next - origin) * seconds();
      if (when >= until) return;
      onBeat(next, when, player);
    }
  });
  const begin = () => {
    origin = Math.ceil(pos);
    anchor = player.time + 0.1 + (origin - pos) * seconds();
    next = origin;
  };
  const transport = {
    player,
    at(t) {
      if (player.playing) pos = origin + (player.time - anchor) / seconds();
      else {
        if (last !== null) pos += clamp(t - last, 0, 0.1) / seconds();
        last = t;
      }
      return pos;
    },
    toggle() {
      if (player.playing) player.stop();
      else {
        player.start();
        begin();
        last = null;
      }
    },
    jump(to) {
      pos = to;
      if (player.playing) begin();
    },
    /* Changes the beat length while keeping the current position. */
    retime(change) {
      if (player.playing) pos = origin + (player.time - anchor) / seconds();
      change();
      if (player.playing) begin();
    },
  };
  return transport;
}
