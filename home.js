const cards = document.querySelectorAll(".project");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const fine = matchMedia("(hover: hover) and (pointer: fine)");
function reset() {
  cards.forEach((card) => {
    card.style.removeProperty("--rx");
    card.style.removeProperty("--ry");
  });
}
window.addEventListener("pointermove", (event) => {
  if (reduced.matches || !fine.matches) return;
  cards.forEach((card) => {
    const rect = card.getBoundingClientRect();
    const x = Math.max(
      -1,
      Math.min(
        1,
        ((event.clientX - (rect.left + rect.width / 2)) / innerWidth) * 2,
      ),
    );
    const y = Math.max(
      -1,
      Math.min(
        1,
        ((event.clientY - (rect.top + rect.height / 2)) / innerHeight) * 2,
      ),
    );
    card.style.setProperty("--rx", `${-y * 5}deg`);
    card.style.setProperty("--ry", `${x * 6}deg`);
  });
});
document.addEventListener("pointerleave", reset);
reduced.addEventListener("change", reset);
