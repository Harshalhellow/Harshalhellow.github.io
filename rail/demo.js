// These invented scores illustrate class imbalance. Most unbroken sections
// score low, with a few outliers above even the highest-scoring break.
function railExample(threshold) {
  const breaks = [35, 65, 90];
  const unbroken = Array.from({ length: 97 }, (_, i) => Math.floor(100 * (i / 97) ** 4));
  const flagged = score => score >= threshold;
  const found = breaks.filter(flagged).length;
  return { found, missed: breaks.length - found, falseAlarms: unbroken.filter(flagged).length };
}

if (typeof module !== 'undefined') module.exports = railExample;

if (typeof document !== 'undefined') {
  const demo = document.getElementById('rail-demo');
  const slider = document.getElementById('rail-threshold');

  function updateCount(id, count, total) {
    const value = document.getElementById(id);
    value.textContent = count;
    value.parentElement.style.setProperty('--share', (100 * count / total) + '%');
  }

  function updateRail() {
    const { found, missed, falseAlarms } = railExample(slider.valueAsNumber);
    document.getElementById('rail-value').textContent = slider.value + ' / 100';
    updateCount('rail-found', found, 3);
    updateCount('rail-missed', missed, 3);
    updateCount('rail-false', falseAlarms, 97);
  }

  slider.addEventListener('input', updateRail);
  updateRail();
  demo.hidden = false;
}
