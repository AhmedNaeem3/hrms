import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";

Chart.register(ArcElement, BarElement, CategoryScale, LinearScale, Legend, Tooltip);

export const CHART_COLORS = {
  brandGreen: "#73C41D",
  brandGreenMid: "#8FCB3F",
  brandGreenDark: "#1E5138",
  brandGreenSoft: "#E8F5D8",
  hairline: "#e1e5e8",
  hairlineSoft: "#eceff1",
  ink: "#1A1A1A",
  steel: "#5c6c7a",
  canvas: "#ffffff",
  warningText: "#946f3f",
  warningBg: "#fff8e0",
} as const;
