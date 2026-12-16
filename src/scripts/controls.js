/* Wires every control under root to change(id, value), and sends each starting value to set. */
export function wire(root, set, change) {
  for (const control of root.querySelectorAll('[data-control]')) {
    const id = control.dataset.control;
    if (control.matches('button')) {
      control.addEventListener('click', () => change(id));
      continue;
    }
    const value = () => (control.type === 'range' ? Number(control.value) : control.value);
    const print = () => {
      const out = root.querySelector(`output[for="${control.id}"]`);
      if (out) out.textContent = control.value;
    };
    control.addEventListener('input', () => {
      print();
      change(id, value());
    });
    if (control.type !== 'radio' || control.checked) set(id, value());
    print();
  }
}

/* Moves controls to values the figure has changed by itself. */
export function show(root, values) {
  for (const [id, value] of Object.entries(values)) {
    const control = root.querySelector(`[data-control="${id}"]`);
    if (!control || control.value === String(value)) continue;
    control.value = value;
    const out = root.querySelector(`output[for="${control.id}"]`);
    if (out) out.textContent = control.value;
  }
}
