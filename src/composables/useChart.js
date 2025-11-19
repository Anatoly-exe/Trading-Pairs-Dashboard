import { Chart } from "chart.js";

export function useChart() {
  let chartInstance = null;

  const createLine = (canvasId, data, labels) => {
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
      console.warn(`Canvas ${canvasId} not found`);
      return null;
    }

    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }

    chartInstance = new Chart(canvas.getContext("2d"), {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            data,
            borderColor: "#3b82f6",
            backgroundColor: "rgba(59, 130, 246, 0.1)",
            tension: 0.4,
            fill: true,
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { enabled: true },
        },
        scales: {
          x: { display: false },
          y: {
            display: true,
            ticks: {
              callback: (v) =>
                "$" + v.toLocaleString(undefined, { maximumFractionDigits: 2 }),
            },
          },
        },
      },
    });

    return chartInstance;
  };

  const createBar = (canvasId, data, labels) => {
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
      console.warn(`Canvas ${canvasId} not found`);
      return null;
    }

    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }

    const maxValue = Math.max(...data);
    const yMax = maxValue * 1.2;

    chartInstance = new Chart(canvas.getContext("2d"), {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            data,
            backgroundColor: "rgba(59, 130, 246, 0.6)",
            borderColor: "#3b82f6",
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { enabled: true },
        },
        scales: {
          y: {
            beginAtZero: true,
            max: yMax,
            ticks: {
              callback: (v) => {
                if (v >= 1000000) {
                  return "$" + (v / 1000000).toFixed(1) + "M";
                } else if (v >= 1000) {
                  return "$" + (v / 1000).toFixed(0) + "K";
                }
                return "$" + v.toFixed(0);
              },
            },
          },
        },
      },
    });

    return chartInstance;
  };

  const update = (data) => {
    if (chartInstance && chartInstance.data) {
      chartInstance.data.datasets[0].data = data;
      chartInstance.update("none");
    }
  };

  const destroy = () => {
    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }
  };

  return { createLine, createBar, update, destroy };
}
