<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useBinanceAPI } from "@/composables/useBinanceAPI";
import { useBinanceWS } from "@/composables/useBinanceWS";

const router = useRouter();
const { getTop50USDT } = useBinanceAPI();

const pairs = ref([]);
const searchQuery = ref("");
const sortKey = ref("volume");
const sortOrder = ref(-1);

const { connect } = useBinanceWS(
  "wss://stream.binance.com:9443/ws/!ticker@arr",
  (tickers) => {
    tickers.forEach((t) => {
      const pair = pairs.value.find((p) => p.symbol === t.s);
      if (pair) {
        pair.price = parseFloat(t.c);
        pair.change = parseFloat(t.P);
        pair.volume = parseFloat(t.q);
        const high = parseFloat(t.h);
        const low = parseFloat(t.l);
        pair.volatility = ((high - low) / pair.price) * 100;
      }
    });
  }
);

const fetchPairs = async () => {
  pairs.value = await getTop50USDT();
  connect();
};

const filteredPairs = computed(() => {
  let result = pairs.value;

  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase();
    result = result.filter(
      (p) =>
        p.symbol.toLowerCase().includes(q) ||
        p.baseAsset.toLowerCase().includes(q)
    );
  }

  return [...result].sort(
    (a, b) => (a[sortKey.value] - b[sortKey.value]) * sortOrder.value
  );
});

const onSort = (key) => {
  if (sortKey.value === key) {
    sortOrder.value *= -1;
  } else {
    sortKey.value = key;
    sortOrder.value = -1;
  }
};

const getSortIcon = (key) => {
  if (sortKey.value !== key) return "↕";
  return sortOrder.value === -1 ? "↓" : "↑";
};

const goToDetails = (pair) => {
  router.push({ name: "details", params: { id: pair.symbol } });
};

onMounted(fetchPairs);
</script>

<template>
  <div class="min-h-screen bg-gray-50 p-4">
    <div class="max-w-7xl mx-auto">
      <div class="mb-6">
        <h1 class="text-3xl font-bold text-gray-900 mb-2">
          Trading Pairs Dashboard
        </h1>
        <p class="text-gray-600">Мониторинг торговых пар в реальном времени</p>
      </div>

      <div class="bg-white rounded-lg shadow p-4 mb-6">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Поиск по паре (BTC, ETH, ...)"
          class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-500 bg-white"
        />
      </div>

      <div class="bg-white rounded-lg shadow overflow-hidden">
        <div class="overflow-x-auto">
          <table class="min-w-full">
            <thead class="bg-gray-100">
              <tr>
                <th
                  @click="onSort('symbol')"
                  class="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase cursor-pointer hover:bg-gray-200"
                >
                  Pair {{ getSortIcon("symbol") }}
                </th>
                <th
                  @click="onSort('price')"
                  class="px-6 py-3 text-right text-xs font-medium text-gray-700 uppercase cursor-pointer hover:bg-gray-200"
                >
                  Last Price {{ getSortIcon("price") }}
                </th>
                <th
                  @click="onSort('change')"
                  class="px-6 py-3 text-right text-xs font-medium text-gray-700 uppercase cursor-pointer hover:bg-gray-200"
                >
                  24h Change {{ getSortIcon("change") }}
                </th>
                <th
                  @click="onSort('volume')"
                  class="px-6 py-3 text-right text-xs font-medium text-gray-700 uppercase cursor-pointer hover:bg-gray-200"
                >
                  24h Volume {{ getSortIcon("volume") }}
                </th>
                <th
                  @click="onSort('volatility')"
                  class="px-6 py-3 text-right text-xs font-medium text-gray-700 uppercase cursor-pointer hover:bg-gray-200"
                >
                  Volatility {{ getSortIcon("volatility") }}
                </th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              <tr
                v-for="pair in filteredPairs"
                :key="pair.symbol"
                @click="goToDetails(pair)"
                class="hover:bg-gray-50 cursor-pointer"
              >
                <td class="px-6 py-4">
                  <div class="text-sm font-medium text-gray-900">
                    {{ pair.baseAsset }}/USDT
                  </div>
                </td>
                <td class="px-6 py-4 text-right">
                  <div class="text-sm font-mono text-gray-900">
                    ${{
                      pair.price.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 6,
                      })
                    }}
                  </div>
                </td>
                <td class="px-6 py-4 text-right">
                  <span
                    :class="
                      pair.change >= 0 ? 'text-green-600' : 'text-red-600'
                    "
                    class="text-sm font-semibold"
                  >
                    {{ pair.change >= 0 ? "+" : ""
                    }}{{ pair.change.toFixed(2) }}%
                  </span>
                </td>
                <td class="px-6 py-4 text-right">
                  <div class="text-sm font-mono text-gray-900">
                    ${{
                      pair.volume.toLocaleString(undefined, {
                        maximumFractionDigits: 0,
                      })
                    }}
                  </div>
                </td>
                <td class="px-6 py-4 text-right">
                  <div class="text-sm font-mono text-gray-900">
                    {{ pair.volatility.toFixed(2) }}%
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div
        v-if="pairs.length > 0"
        class="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-600">Всего пар</p>
          <p class="text-2xl font-bold text-gray-900">
            {{ filteredPairs.length }}
          </p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-600">Растут</p>
          <p class="text-2xl font-bold text-green-600">
            {{ filteredPairs.filter((p) => p.change > 0).length }}
          </p>
        </div>
        <div class="bg-white rounded-lg shadow p-4">
          <p class="text-sm text-gray-600">Падают</p>
          <p class="text-2xl font-bold text-red-600">
            {{ filteredPairs.filter((p) => p.change < 0).length }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
