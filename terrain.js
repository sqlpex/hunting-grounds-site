// Draws the page's imaginary topographic map (contours, hillshade, streams)
// into one <g id="terrain">, reused by every map on the page.
{
  const W = 1600, H = 900, S = 10;
  const cols = W / S + 1, rows = H / S + 1;
  // [x, y, radius, height]
  const hills = [
    [250, 180, 210, 95], [90, 640, 230, 80], [480, 520, 150, 60], [520, 90, 130, 42],
    [1010, 330, 150, 78], [1330, 170, 190, 100], [1480, 600, 200, 88], [1130, 700, 140, 55], [760, 830, 130, 38],
  ];
  const streamX = (y) => 700 + 90 * Math.sin(y / 150) + 34 * Math.sin(y / 53 + 1) + y * 0.1;
  const ripple = (x, y) =>
    7 * Math.sin(x / 61 + Math.sin(y / 83) * 2) + 6 * Math.sin(y / 47 + Math.cos(x / 97) * 2) + 3 * Math.sin((x + y) / 29);
  const height = (x, y) => {
    let h = 34 * (1 - Math.exp(-(((x - streamX(y)) / 130) ** 2))) + ripple(x, y) * 0.8;
    for (const [hx, hy, r, a] of hills) h += a * Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (2 * r * r));
    return h;
  };
  const grid = Array.from({ length: rows }, (_, j) => Array.from({ length: cols }, (_, i) => height(i * S, j * S)));

  // Marching squares: one line segment per crossed cell edge pair.
  const contour = (level) => {
    let d = "";
    for (let j = 0; j < rows - 1; j++)
      for (let i = 0; i < cols - 1; i++) {
        const q = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
        const at = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
        const cut = [];
        for (let k = 0; k < 4; k++) {
          const a = q[k], b = q[(k + 1) % 4];
          if (a < level === b < level) continue;
          const t = (level - a) / (b - a), [ax, ay] = at[k], [bx, by] = at[(k + 1) % 4];
          cut.push(`${((ax + (bx - ax) * t) * S).toFixed(1)} ${((ay + (by - ay) * t) * S).toFixed(1)}`);
        }
        for (let k = 0; k + 1 < cut.length; k += 2) d += `M${cut[k]}L${cut[k + 1]}`;
      }
    return d;
  };
  let thin = "", bold = "";
  for (let level = -10, n = 0; level < 150; level += 7, n++) n % 5 ? (thin += contour(level)) : (bold += contour(level));

  // Hillshade with the light from the north-west, as on printed maps.
  const cv = document.createElement("canvas");
  cv.width = cols; cv.height = rows;
  const g = cv.getContext("2d"), px = g.createImageData(cols, rows);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = i * S, y = j * S;
      const light = -(height(x + 6, y) - height(x - 6, y) + height(x, y + 6) - height(x, y - 6)) / 12;
      const o = (j * cols + i) * 4, up = light < 0;
      px.data.set(up ? [255, 255, 235] : [20, 40, 25], o);
      px.data[o + 3] = Math.min(Math.abs(light) * 260, 170);
    }
  g.putImageData(px, 0, 0);

  let stream = "";
  for (let y = -10; y <= H + 10; y += 10) stream += `${stream ? "L" : "M"}${streamX(y).toFixed(1)} ${y}`;
  document.getElementById("defs").innerHTML = `<g id="terrain">
    <image class="relief" href="${cv.toDataURL()}" width="${W}" height="${H}" preserveAspectRatio="none"/>
    <path class="c" d="${thin}"/><path class="ci" d="${bold}"/>
    <path class="brook" d="M1210 440C1130 480 1050 500 960 500S850 540 ${streamX(560).toFixed(0)} 560"/>
    <path class="stream" d="${stream}"/>
    <path class="path" d="M-10 420C160 380 300 380 390 330S600 300 ${streamX(300).toFixed(0)} 300 860 230 900 160 1080 60 1130 -10M390 330C420 430 330 560 360 660S560 780 600 910"/>
  </g>`;
}
