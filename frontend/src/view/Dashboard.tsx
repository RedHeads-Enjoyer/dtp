import {useDashboard} from "../hooks/useDashboard.ts";
import type {Exploration, Importance, Metric, Sensitivity} from "../types.ts";
import {Loader} from "../components/Loader/Loader.tsx";
import {MetricBarChart} from "../components/Charts/MetricBarChart.tsx";
import {ForecastSection} from "../components/Charts/ForecastSection.tsx";
import {COLORS} from "../components/Charts/colors.ts";
import {CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";


export const Dashboard = () => {
  const { data, loading } = useDashboard();

  if (loading) return <Loader />;
  if (!data)   return <div>Нет данных. Сначала запустите модели.</div>;

  const nextDate = data.forecast.at(-1)?.date ?? "";
  const historyLen = data.forecast.length - 1;

  return (
    <div>
      <h3>Сравнение ошибок моделей (тест)</h3>
      <MetricsSection metrics={data.metrics}/>
      <h3>Последние {historyLen} дней и прогноз на {nextDate}</h3>
      <ForecastSection data={data.forecast} />
      <h3>Вклады признаков в прогноз LightGBM на {nextDate}</h3>
      <ExplorationSection data={data.explanation} />
      <h3>Важность признаков</h3>
      <ImportanceSection data={data.importance} />
      <h3>Зависимость прогноза LightGBM от числа ДТП в прошлый день</h3>
      <SensitivitySection data={data.sensitivity} />
    </div>
  );
}

type MetricsSectionProps = {
  metrics: Metric[];
}

const MetricsSection = ({ metrics }: MetricsSectionProps) => {
  const maeData  = metrics.map((m) => ({ name: m.model_name, MAE:  m.mae_test  }));
  const maseData = metrics.map((m) => ({ name: m.model_name, MASE: m.mase_test, isBest: m.is_best }));

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
      <MetricBarChart title="MAE"  dataKey="MAE"  data={maeData}  color={COLORS.baseline} />
      <MetricBarChart title="MASE" dataKey="MASE" data={maseData} color={COLORS.baseline} />
    </div>
  );
};

type ImportanceSectionProps = {
  data: Importance;
};

const ImportanceSection = ({ data }: ImportanceSectionProps) => {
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

type ExplorationSectionProps = {
  data: Exploration;
};

const ExplorationSection = ({ data }: ExplorationSectionProps) => {
  const shapData = data.contributions.map(({ feature, value }) => ({
    name: feature,
    value,
  }));

  return (
    <div>

      <p>
        Базовое значение: {data.base_value.toFixed(2)} ДТП. {" "}
        Прогноз: {data.prediction_rounded} ДТП
        {" "}(до округления: {data.prediction.toFixed(2)})
      </p>

      {data.feature_date !== data.date && (
        <p>Для этой точки использованы признаки за {data.feature_date}.</p>
      )}

      <MetricBarChart
        title="SHAP: вклад в прогноз, ДТП"
        dataKey="value"
        data={shapData}
        color={COLORS.baseline}
        horizontal
      />
    </div>
  );
};

export const SensitivitySection = ({ data }: { data: Sensitivity }) => {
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