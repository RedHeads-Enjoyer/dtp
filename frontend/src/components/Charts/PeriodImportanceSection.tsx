import type {ShapPeriod} from "../../types.ts";
import {Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";
import {COLORS} from "./colors.ts";

type PeriodImportanceSectionProps = {
  first: ShapPeriod;
  second: ShapPeriod;
};

export const PeriodImportanceSection = ({
  first,
  second,
}: PeriodImportanceSectionProps) => {
  const secondByFeature = new Map(
    second.shap.map(({ feature, value }) => [feature, value]),
  );

  const chartData = first.shap.map(({ feature, value }) => ({
    feature,
    first: value,
    second: secondByFeature.get(feature),
  }));

  const periodLabel = (period: ShapPeriod) => `${period.date_from} - ${period.date_to} (n=${period.n_observations})`;

  const numberFormat = new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: 2,
  });

  return (
    <div>
      <p>Средний абсолютный вклад признака в прогноз LightGBM.</p>

      <ResponsiveContainer
        width="100%"
        height={Math.max(280, chartData.length * 44 + 80)}
      >
        <BarChart data={chartData} layout="vertical" barGap={4}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tickFormatter={(value) => numberFormat.format(value)} />
          <YAxis type="category" dataKey="feature" width={175} interval={0} />
          <Legend />
          <Tooltip
            formatter={(value) =>
              typeof value === "number" ? numberFormat.format(value) : value
            }
          />
          <Bar dataKey="first" name={periodLabel(first)} fill={COLORS.baseline} />
          <Bar dataKey="second" name={periodLabel(second)} fill={COLORS.lgbm} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};