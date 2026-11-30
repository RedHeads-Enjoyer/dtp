import type {Exploration} from "../../types.ts";
import {MetricBarChart} from "./MetricBarChart.tsx";
import {COLORS} from "./colors.ts";
import {Loader} from "../Loader/Loader.tsx";

type ExplorationSectionProps = {
  data: Exploration;
  loading: boolean;
};

export const ExplorationSection = ({ data, loading }: ExplorationSectionProps) => {
  const shapData = data.contributions.map(({ feature, value }) => ({
    name: feature,
    value,
  }));

  return (
  <div className={"section"} aria-busy={loading}>
    <p>
      Базовое значение: {data.base_value.toFixed(2)} ДТП.{" "}
      Прогноз: {data.prediction_rounded} ДТП{" "}
      (до округления: {data.prediction.toFixed(2)})
    </p>

    {data.feature_date !== data.date && !loading && (
      <p>Для этой точки использованы признаки за {data.feature_date}.</p>
    )}

    <MetricBarChart
      title="SHAP: вклад в прогноз, ДТП"
      dataKey="value"
      data={shapData}
      color={COLORS.baseline}
      horizontal
    />

    {loading && (
      <div
        className={"loading__overlay"}
        role="status"
        aria-label="Загрузка анализа"
      >
        <Loader />
      </div>
    )}
  </div>
)};