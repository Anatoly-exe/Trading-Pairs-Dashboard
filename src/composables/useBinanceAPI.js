import axios from "axios";

const BASE = "https://api.binance.com/api/v3";

export function useBinanceAPI() {
  const getTop50USDT = async () => {
    const { data } = await axios.get(`${BASE}/ticker/24hr`);

    return data
      .filter((s) => s.symbol.endsWith("USDT"))
      .map((s) => ({
        symbol: s.symbol,
        baseAsset: s.symbol.replace("USDT", ""),
        price: parseFloat(s.lastPrice),
        change: parseFloat(s.priceChangePercent),
        volume: parseFloat(s.quoteVolume),
        high: parseFloat(s.highPrice),
        low: parseFloat(s.lowPrice),
        volatility:
          ((parseFloat(s.highPrice) - parseFloat(s.lowPrice)) /
            parseFloat(s.lastPrice)) *
          100,
      }))
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 50);
  };

  const getTicker = async (symbol) => {
    const { data } = await axios.get(`${BASE}/ticker/24hr?symbol=${symbol}`);

    return {
      last: parseFloat(data.lastPrice),
      change24h: parseFloat(data.priceChange),
      changePercent: parseFloat(data.priceChangePercent),
      volume: parseFloat(data.quoteVolume),
      high: parseFloat(data.highPrice),
      low: parseFloat(data.lowPrice),
      open: parseFloat(data.openPrice),
      volatility:
        ((parseFloat(data.highPrice) - parseFloat(data.lowPrice)) /
          parseFloat(data.openPrice)) *
        100,
    };
  };

  const getKlines = async (symbol, interval = "1h", limit = 24) => {
    const { data } = await axios.get(
      `${BASE}/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`
    );

    return {
      prices: data.map((c) => parseFloat(c[4])),
      volumes: data.map((c) => ({
        time: new Date(c[0]).getHours() + ":00",
        volume: parseFloat(c[5]),
      })),
    };
  };

  return { getTop50USDT, getTicker, getKlines };
}
