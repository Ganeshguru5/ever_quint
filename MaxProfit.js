const data = [
  {
    label: "T",
    unit: 5,
    earnings: 1500,
  },
  {
    label: "P",
    unit: 4,
    earnings: 1000,
  },
  {
    label: "C",
    unit: 10,
    earnings: 2000,
  },
];

const findremaingunits = (n, unit) => {
  return n - unit;
};

const maxprofit = (n) => {
  let total = 0;
  let results = [];

  const dp = new Array(n + 1).fill(0);

  const choices = Array.from({ length: n + 1 }, () => []);

  for (let time = 1; time <= n; time++) {
    for (let i = 0; i < data.length; i++) {
      const one_data = data[i];

      const remainingunits = findremaingunits(time, one_data.unit);

      if (remainingunits > 0) {
        const earnings = remainingunits * one_data.earnings;

        const profit = earnings + dp[remainingunits];

        if (profit > dp[time]) {
          dp[time] = profit;
          choices[time] = [one_data];
        } else if (profit === dp[time]) {
          choices[time].push(one_data);
        }
      }
    }
  }

  total = dp[n];

  const visited = new Set();

  const findProfit = (n, result) => {
    const key = `${n}-${result.T}-${result.P}-${result.C}`;

    if (visited.has(key)) {
      return;
    }

    visited.add(key);

    if (choices[n].length === 0) {
      results.push({ ...result });
      return;
    }

    for (let i = 0; i < choices[n].length; i++) {
      const one_data = choices[n][i];

      const remainingunits = findremaingunits(n, one_data.unit);

      result[one_data.label]++;

      findProfit(remainingunits, result);

      result[one_data.label]--;
    }
  };

  findProfit(n, {
    T: 0,
    P: 0,
    C: 0,
  });

  return {
    total,
    results,
  };
};

console.log(maxprofit(7));
console.log(maxprofit(8));
console.log(maxprofit(13));
