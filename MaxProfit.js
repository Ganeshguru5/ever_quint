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
  }
];

const findremaingunits = (n, unit) => {
  return n - unit;
};

const maxprofit = (n) => {
  let total = 0;
  let results = [];

  const findProfit = (n, profit, result) => {
    if (profit > total) {
      total = profit;
      results = [{ ...result }];
    } else if (profit === total) {
      const exists = results.some(
        (item) =>
          item.T === result.T &&
          item.P === result.P &&
          item.C === result.C
      );

      if (!exists) {
        results.push({ ...result });
      }
    }

    for (let i = 0; i < data.length; i++) {
      const one_data = data[i];

      const remainingunits = findremaingunits(
        n,
        one_data.unit
      );

      if (remainingunits > 0) {
        const earnings =
          remainingunits * one_data.earnings;

        findProfit(
          remainingunits,
          profit + earnings,
          {
            ...result,
            [one_data.label]: result[one_data.label] + 1
          }
        );
      }
    }
  };

  findProfit(n, 0, {
    T: 0,
    P: 0,
    C: 0
  });

  return {
    total,
    results
  };
};

console.log(maxprofit(7));
console.log(maxprofit(8));
console.log(maxprofit(13));