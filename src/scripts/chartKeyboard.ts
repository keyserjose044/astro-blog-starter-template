// Each plot contributes one tab stop. Keep the existing focus tooltips and
// activation handlers on the marks so keyboard and pointer users see the same data.
export function prepareChart(chart: SVGElement) {
  const points = Array.from(chart.querySelectorAll<SVGElement>('.sev2-point,.stats-support-point,.pursuits-live-mark'));
  if (!points.length) return;
  chart.setAttribute('role', 'group');
  chart.setAttribute('aria-description', 'Use arrow keys to explore the data. Home and End jump to the first and last values.');
  let current = points[0];
  points.forEach((point, index) => {
    point.tabIndex = index === 0 ? 0 : -1;
    if (!point.hasAttribute('role')) point.setAttribute('role', 'img');
    point.addEventListener('focus', () => {
      current.tabIndex = -1;
      point.tabIndex = 0;
      current = point;
    });
    point.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      let next = index;
      switch (event.key) {
        case 'Home': next = 0; break;
        case 'End': next = points.length - 1; break;
        case 'ArrowDown':
        case 'ArrowRight': next++; break;
        case 'ArrowUp':
        case 'ArrowLeft': next--; break;
        default: return;
      }
      event.preventDefault();
      event.stopPropagation();
      points[next]?.focus();
    });
  });
}
