import type {Metric} from "../../types.ts";
import {MetricBarChart} from "./MetricBarChart.tsx";
import {COLORS} from "./colors.ts";

type MetricsSectionProps = {
  metrics: Metric[];
}

export const MetricsSection = ({ metrics }: MetricsSectionProps) => {
  const modelName = (name: string) => name == "Baseline" ? "Базовая" : name
  const maeData  = metrics.map((m) => ({ name: modelName(m.model_name), MAE:  m.mae_test  }));
  const maseData = metrics.map((m) => ({ name: modelName(m.model_name), MASE: m.mase_test, isBest: m.is_best }));

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
      <MetricBarChart title="MAE"  dataKey="MAE"  data={maeData}  color={COLORS.baseline} />
      <MetricBarChart title="MASE" dataKey="MASE" data={maseData} color={COLORS.baseline} />
    </div>
  )
};