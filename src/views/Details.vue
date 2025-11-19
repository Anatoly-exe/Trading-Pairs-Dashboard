<script setup>
import { ref, computed, onMounted, watch, onBeforeUnmount } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useBinanceAPI } from "@/composables/useBinanceAPI";
import { useBinanceWS } from "@/composables/useBinanceWS";
import { useChart } from "@/composables/useChart";

const router = useRouter();
const route = useRoute();
const symbol = ref(route.params.id);

const { getTicker, getKlines } = useBinanceAPI();

const details = ref(null);
const priceHistory = ref([]);
const volumeData = ref([]);

let lineChart = null;
let barChart = null;
let wsConnection = null;

const initCharts = () => {
  if (lineChart) lineChart.destroy();
  if (barChart) barChart.destroy();

  lineChart = useChart();
  barChart = useChart();

  setTimeout(() => {
    if (priceHistory.value.length > 0) {
      console.log("Creating sparkline with data:", priceHistory.value);
      lineChart.createLine(
        "sparklineChart",
        priceHistory.value,
        Array.from({ length: priceHistory.value.length }, (_, i) => `${i}h`)
      );
    }

    if (volumeData.value.length > 0) {
      console.log(
        "Creating volume chart with data:",
        volumeData.value.map((d) => d.volume)
      );
      barChart.createBar(
        "volumeChart",
        volumeData.value.map((d) => d.volume),
        volumeData.value.map((d) => d.time)
      );
    }
  }, 500);
};

const setupWebSocket = () => {
  if (wsConnection) {
    wsConnection.disconnect();
    wsConnection = null;
  }

  wsConnection = useBinanceWS(
    `wss://stream.binance.com:9443/ws/${symbol.value.toLowerCase()}@ticker`,
    (msg) => {
      details.value = {
        last: parseFloat(msg.c),
        change24h: parseFloat(msg.p),
        changePercent: parseFloat(msg.P),
        volume: parseFloat(msg.q),
        high: parseFloat(msg.h),
        low: parseFloat(msg.l),
        open: parseFloat(msg.o),
        volatility:
          ((parseFloat(msg.h) - parseFloat(msg.l)) / parseFloat(msg.o)) * 100,
      };

      if (priceHistory.value.length >= 24) {
        priceHistory.value.shift();
      }
      priceHistory.value.push(details.value.last);

      if (lineChart) {
        lineChart.update(priceHistory.value);
      }
    }
  );

  wsConnection.connect();
};

const fetchData = async () => {
  console.log("Fetching data for", symbol.value);

  details.value = await getTicker(symbol.value);
  const { prices, volumes } = await getKlines(symbol.value);

  priceHistory.value = prices;
  volumeData.value = volumes;

  console.log("Data loaded:", {
    prices: prices.length,
    volumes: volumes.length,
  });

  initCharts();
  setupWebSocket();
};

const volatilityLevel = computed(() => {
  const vol = details.value?.volatility || 0;
  if (vol > 10) return { label: "Very High", colorClass: "text-red-600" };
  if (vol > 5) return { label: "High", colorClass: "text-orange-600" };
  if (vol > 2) return { label: "Medium", colorClass: "text-yellow-600" };
  return { label: "Low", colorClass: "text-green-600" };
});

const cleanup = () => {
  console.log("Cleaning up");
  if (wsConnection) wsConnection.disconnect();
  if (lineChart) lineChart.destroy();
  if (barChart) barChart.destroy();
  wsConnection = null;
  lineChart = null;
  barChart = null;
};

watch(
  () => route.params.id,
  (newId) => {
    if (newId && newId !== symbol.value) {
      console.log("Route changed to", newId);
      symbol.value = newId;
      cleanup();
      fetchData();
    }
  }
);

onMounted(() => {
  console.log("Component mounted");
  fetchData();
});

onBeforeUnmount(() => {
  console.log("Component unmounting");
  cleanup();
});
</script>

<template>
  <div class="min-h-screen bg-gray-50 p-4">
    <div class="max-w-6xl mx-auto">
      <div class="mb-6">
        <button
          @click="() => router.push('/')"
          class="mb-4 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
        >
          ← Назад
        </button>
        <h1 class="text-3xl font-bold text-gray-900">{{ symbol }}</h1>
        <p class="text-gray-600">Детальная статистика пары</p>
      </div>

      <div v-if="details" class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white rounded-lg shadow p-6">
            <p class="text-sm text-gray-600 mb-1">Last Price</p>
            <p class="text-3xl font-bold text-gray-900">
              ${{
                details.last.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 6,
                })
              }}
            </p>
          </div>

          <div class="bg-white rounded-lg shadow p-6">
            <p class="text-sm text-gray-600 mb-1">24h Change</p>
            <p
              :class="
                details.changePercent >= 0 ? 'text-green-600' : 'text-red-600'
              "
              class="text-3xl font-bold"
            >
              {{ details.changePercent >= 0 ? "+" : ""
              }}{{ details.changePercent.toFixed(2) }}%
            </p>
            <p class="text-sm text-gray-600 mt-1">
              {{ details.change24h >= 0 ? "+" : "" }}${{
                details.change24h.toFixed(2)
              }}
            </p>
          </div>

          <div class="bg-white rounded-lg shadow p-6">
            <p class="text-sm text-gray-600 mb-1">24h Volume</p>
            <p class="text-3xl font-bold text-gray-900">
              ${{
                details.volume.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })
              }}
            </p>
          </div>

          <div class="bg-white rounded-lg shadow p-6">
            <p class="text-sm text-gray-600 mb-1">Volatility</p>
            <p class="text-3xl font-bold text-gray-900">
              {{ details.volatility.toFixed(2) }}%
            </p>
            <p :class="volatilityLevel.colorClass" class="text-sm mt-1">
              {{ volatilityLevel.label }}
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-white rounded-lg shadow p-6">
            <h2 class="text-lg font-semibold text-gray-900 mb-4">
              Sparkline 24h Change
            </h2>
            <div class="h-48">
              <canvas id="sparklineChart"></canvas>
            </div>
          </div>

          <div class="bg-white rounded-lg shadow p-6">
            <h2 class="text-lg font-semibold text-gray-900 mb-4">
              24h Volume Chart
            </h2>
            <div class="h-48">
              <canvas id="volumeChart"></canvas>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="bg-white rounded-lg shadow p-6">
            <h2 class="text-lg font-semibold text-gray-900 mb-4">
              Volatility Gauge
            </h2>
            <div class="flex items-center justify-center h-32">
              <div class="text-center">
                <div
                  :class="volatilityLevel.colorClass"
                  class="text-6xl font-bold"
                >
                  {{ details.volatility.toFixed(1) }}%
                </div>
                <div :class="volatilityLevel.colorClass" class="text-lg mt-2">
                  {{ volatilityLevel.label }}
                </div>
              </div>
            </div>
            <div class="mt-4 space-y-2">
              <div class="flex justify-between text-sm">
                <span>High: ${{ details.high.toFixed(6) }}</span>
                <span>Low: ${{ details.low.toFixed(6) }}</span>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-lg shadow p-6">
            <h2 class="text-lg font-semibold text-gray-900 mb-4">
              24h Change Indicator
            </h2>
            <div class="flex items-center justify-center h-32">
              <div class="text-center">
                <div
                  :class="
                    details.changePercent >= 0
                      ? 'text-green-600'
                      : 'text-red-600'
                  "
                  class="text-6xl font-bold"
                >
                  {{ details.changePercent >= 0 ? "↑" : "↓" }}
                </div>
                <div
                  :class="
                    details.changePercent >= 0
                      ? 'text-green-600'
                      : 'text-red-600'
                  "
                  class="text-3xl font-bold mt-2"
                >
                  {{ Math.abs(details.changePercent).toFixed(2) }}%
                </div>
              </div>
            </div>
            <div class="mt-4 text-center text-sm text-gray-600">
              <p>Open: ${{ details.open.toFixed(6) }}</p>
              <p>Current: ${{ details.last.toFixed(6) }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
