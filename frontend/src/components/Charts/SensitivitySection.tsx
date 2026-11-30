import type {Sensitivity} from "../../types.ts";
import {CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";
import {COLORS} from "./colors.ts";

type SensitivitySectionProps = {
  data: Sensitivity
}

export const SensitivitySection = ({ data }: SensitivitySectionProps) => {
  const formatTick = new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: 2,
  });

  return (<div>
    <p>Прогноз на {data.feature_date}: меняется только число ДТП накануне (accidents_lag_1). Остальные признаки остаются неизменными. </p>

    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data.points}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="lag_1"
          tick={{ fontSize: 11 }}
          interval={9}
          height={42}
          label={{
            value: "ДТП накануне (accidents_lag_1)",
            position: "insideBottom",
            offset: 4,
          }}
        />
        <Tooltip
          formatter={(value) =>
            typeof value === "number" ? formatTick.format(value) : value
          }
        />
        <YAxis
          width={42}
          label={{
            value: "Количество ДТП",
            angle: -90,
            position: "insideLeft",
            style: { textAnchor: "middle" },
          }}
        />
        <Line
          dataKey="prediction"
          name="LightGBM"
          stroke={COLORS.actual}
          strokeWidth={2}
        />

      </LineChart>
    </ResponsiveContainer>
  </div>)
}