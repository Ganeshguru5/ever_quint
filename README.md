# Full Stack Assignment Solutions

This repository contains two algorithm exercises, a meeting room booking API, and a team workflow board.

| Project | Description |
| --- | --- |
| [Max Profit](MaxProfit.js) | Finds the maximum earnings and all tied combinations for the sample time budgets. |
| [Water Tank](WaterTank/index.html) | Calculates trapped rainwater from a list of block heights and visualizes the result. |
| [Meeting Room Booking](meeting-room-booking/README.md) | A TypeScript API with SQLite for managing rooms, bookings, cancellations, and utilization reports. |
| [Team Workflow Board](team-workflow-board/workflow-board/README.md) | A React and TypeScript app for creating, moving, and filtering tasks. |

## Run locally

Use Node.js 20 or later for the JavaScript script and the two npm projects.

### Max Profit

From the repository root, run the script to see the results for time budgets of 7, 8, and 13.

```sh
node MaxProfit.js
```

### Water Tank

Open [WaterTank/index.html](WaterTank/index.html) in a browser. Enter comma-separated non-negative whole numbers such as `4,0,4` and click **Calculate water**. This example traps 4 units of water.

### Meeting Room Booking

Run these commands from the repository root.

```sh
cd meeting-room-booking
npm install
npm run dev
```

The API runs on port 3000 by default. See the [API README](meeting-room-booking/README.md) for endpoints and configuration.

### Team Workflow Board

Run these commands from the repository root.

```sh
cd team-workflow-board/workflow-board
npm install
npm run dev
```

Open the local URL printed by Vite. See the [board README](team-workflow-board/workflow-board/README.md) for usage and architecture.

## Tests and builds

After installing dependencies, run `npm test` and `npm run build` from the folder of the API or the workflow board.
