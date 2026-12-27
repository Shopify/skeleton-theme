/*
 * Willow Current Aquatics storefront behaviour: the mobile menu toggle and
 * the quantity stepper buttons. Both enhance markup that already works
 * without JavaScript.
 */
const toggle = document.querySelector("[data-wca-nav-toggle]");
const nav = toggle && document.getElementById(toggle.getAttribute("aria-controls"));

if (toggle && nav) {
  const setOpen = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };

  toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });
}

for (const stepper of document.querySelectorAll("[data-wca-stepper]")) {
  const input = stepper.querySelector("input");
  const buttons = stepper.querySelectorAll("button[data-step]");

  const sync = () => {
    const value = Number(input.value) || 0;
    const min = input.min === "" ? 0 : Number(input.min);
    const max = input.max === "" ? Infinity : Number(input.max);
    for (const button of buttons) {
      const step = Number(button.dataset.step);
      button.disabled = step < 0 ? value <= min : value >= max;
    }
  };

  for (const button of buttons) {
    button.addEventListener("click", () => {
      if (Number(button.dataset.step) < 0) {
        input.stepDown();
      } else {
        input.stepUp();
      }
      input.dispatchEvent(new Event("change", { bubbles: true }));
      sync();
    });
  }

  input.addEventListener("input", sync);
  sync();
}
