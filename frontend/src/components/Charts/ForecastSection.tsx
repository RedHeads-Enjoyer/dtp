import type {ForecastPoint} from "../../types.ts";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {COLORS} from "./colors.ts";

type ForecastSectionProps = {
  data: ForecastPoint[];
  onSelect: (point: ForecastPoint) => void;
}

export const ForecastSection = ({ data, onSelect }: ForecastSectionProps) => {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart
        data={data}
        onClick={(state) => {
          const point = data.find(({ date }) => date === state?.activeLabel);
          if (point) onSelect?.(point);
        }}
      >
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" tick={{ fontSize: 11 }} interval={Math.floor(data.length / 8)} />
        <YAxis
          width={42}
          label={{
            value: "Количество ДТП",
            angle: -90,
            position: "insideLeft",
            style: { textAnchor: "middle" },
          }}
        />
        <Tooltip />
        <Legend />
        <Line dataKey="actual"   name={"Данные"}   stroke={COLORS.actual}   strokeWidth={2}    />
        <Line dataKey="baseline" name={"Базовая"}  stroke={COLORS.baseline} dot={{ r: 4 }} strokeWidth={2} />
        <Line dataKey="ridge"    name={"Ridge"}    stroke={COLORS.ridge}    dot={{ r: 4 }} strokeWidth={2} />
        <Line dataKey="lgbm"     name={"LightGBM"} stroke={COLORS.lgbm}     dot={{ r: 4 }} strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  );
};