import {MetricBarChart} from "./MetricBarChart.tsx";
import {COLORS} from "./colors.ts";
import type {Importance} from "../../types.ts";

type ImportanceSectionProps = {
  data: Importance;
};

export const ImportanceSection = ({ data }: ImportanceSectionProps) => {
  const shapData = data.shap.map(({ feature, value }) => ({
    name: feature,
    value: value,
  }));

  const permutationData = data.permutation.map(({ feature, value }) => ({
      name: feature,
      value: value,
    }),
  );

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
      <MetricBarChart
        title="SHAP: средний абсолютный вклад"
        dataKey="value"
        data={shapData}
        color={COLORS.baseline}
        horizontal
      />
      <MetricBarChart
        title="Permutation Importance: изменение MAE"
        dataKey="value"
        data={permutationData}
        color={COLORS.baseline}
        horizontal
      />
    </div>
  );
};