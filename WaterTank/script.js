const MAX_DRAWN_CELLS = 10000;

function waterTank(heights) {
  const leftWalls = [];
  let tallestLeft = 0;

  for (const height of heights) {
    tallestLeft = Math.max(tallestLeft, height);
    leftWalls.push(tallestLeft);
  }

  const water = new Array(heights.length);
  let tallestRight = 0;
  let total = 0;

  for (let column = heights.length - 1; column >= 0; column--) {
    tallestRight = Math.max(tallestRight, heights[column]);
    // Water spills over the shorter wall.
    water[column] = Math.min(leftWalls[column], tallestRight) - heights[column];
    total += water[column];
  }

  return { total, water, maxHeight: tallestLeft };
}

function generateSVG(heights, water, maxHeight) {
  const cellSize = 40;

  const width = heights.length * cellSize;
  const height = maxHeight * cellSize;

  let svg = `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="${width}"
      height="${height + 30}"
      viewBox="0 0 ${width} ${height + 30}"
    >
  `;

  for (let i = 0; i < heights.length; i++) {
    for (let j = 0; j < maxHeight; j++) {
      let color = "#ffffff";

      // Block
      if (j < heights[i]) {
        color = "#eab308";
      }

      // Water
      else if (j < heights[i] + water[i]) {
        color = "#60a5fa";
      }

      const x = i * cellSize;
      const y = height - (j + 1) * cellSize;

      svg += `
        <rect
          x="${x}"
          y="${y}"
          width="${cellSize}"
          height="${cellSize}"
          fill="${color}"
          stroke="#d1d5db"
        />
      `;
    }

    // Display block height below each column
    svg += `
      <text
        x="${i * cellSize + cellSize / 2}"
        y="${height + 20}"
        text-anchor="middle"
        font-size="14"
      >
        ${heights[i]}
      </text>
    `;
  }

  svg += "</svg>";

  document.getElementById("visualization").innerHTML = svg;
}

function calculateWater() {
  const input = document.getElementById("input");
  const warning = document.getElementById("warning");
  const result = document.getElementById("result");
  const visualization = document.getElementById("visualization");

  warning.textContent = "";
  result.textContent = "";
  visualization.innerHTML = "";
  input.removeAttribute("aria-invalid");

  const entries = input.value.split(",").map((entry) => entry.trim());
  const heights = entries.map(Number);
  if (entries.includes("") || heights.some((height) => !Number.isSafeInteger(height) || height < 0)) {
    input.setAttribute("aria-invalid", "true");
    warning.textContent = "Enter non-negative whole numbers separated by commas, such as 4,0,4.";
    return;
  }

  const { total, water, maxHeight } = waterTank(heights);
  if (!Number.isSafeInteger(total)) {
    warning.textContent = "The total is too large to calculate exactly. Try smaller block heights.";
    return;
  }

  result.textContent = `Total water stored: ${total} units`;
  const gridHeight = Math.max(1, maxHeight);
  if (heights.length * gridHeight > MAX_DRAWN_CELLS) {
    warning.textContent = "The grid is too large to draw. The water total is shown below.";
    return;
  }

  generateSVG(heights, water, gridHeight);
}

document.getElementById("water-form").addEventListener("submit", (event) => {
  event.preventDefault();
  calculateWater();
});

calculateWater();
