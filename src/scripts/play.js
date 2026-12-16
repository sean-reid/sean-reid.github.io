import { canvas } from '../figures/kit/draw.js';

const modules = import.meta.glob('../figures/*.js');

for (const root of document.querySelectorAll('[data-play]')) {
  modules[`../figures/${root.dataset.play}.js`]().then(({ default: make }) => {
    const el = root.querySelector('canvas');
    const readout = root.querySelector('[role=status]');
    const figure = make({ card: false });
    const ask = canvas(el, (g, w, h, t) => {
      figure.draw(g, w, h, t, root.dataset.accent);
      read();
    });
    const read = () => {
      const text = figure.read?.() ?? '';
      if (readout.textContent !== text) readout.textContent = text;
    };
    const change = (id, value) => {
      figure.set?.(id, value);
      read();
      ask();
    };

    for (const control of root.querySelectorAll('[data-control]')) {
      const id = control.dataset.control;
      if (control.matches('button')) control.addEventListener('click', () => change(id));
      else {
        const value = () => (control.type === 'range' ? Number(control.value) : control.value);
        const show = () => {
          const out = root.querySelector(`output[for="${control.id}"]`);
          if (out) out.textContent = control.value;
        };
        control.addEventListener('input', () => {
          show();
          change(id, value());
        });
        if (control.type !== 'radio' || control.checked) figure.set?.(id, value());
        show();
      }
    }

    if (figure.point) {
      const send = (kind) => (e) => {
        const r = el.getBoundingClientRect();
        figure.point(kind, e.clientX - r.left, e.clientY - r.top, r.width, r.height);
        read();
        ask();
      };
      el.addEventListener('pointerdown', (e) => {
        el.setPointerCapture(e.pointerId);
        send('down')(e);
      });
      el.addEventListener('pointermove', send('move'));
      el.addEventListener('pointerup', send('up'));
      el.addEventListener('pointercancel', send('up'));
      if (figure.drag) el.style.touchAction = 'none';
      el.style.cursor = 'crosshair';
    }
    read();
    root.dataset.ready = '';
  });
}
