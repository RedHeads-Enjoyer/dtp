import {useDashboard} from "../hooks/useDashboard.ts";
import {Loader} from "../components/Loader/Loader.tsx";
import {ForecastSection} from "../components/Charts/ForecastSection.tsx";
import {ImportanceSection} from "../components/Charts/ImportanceSection.tsx";
import {ExplorationSection} from "../components/Charts/ExplorationSection.tsx";
import {MetricsSection} from "../components/Charts/MetricsSection.tsx";
import {SensitivitySection} from "../components/Charts/SensitivitySection.tsx";
import {PeriodImportanceSection} from "../components/Charts/PeriodImportanceSection.tsx";
import type {DashboardData, Exploration, ForecastPoint, Sensitivity} from "../types.ts";
import {useRequest} from "../hooks/useRequest.ts";

type AnalysisResponse = {
  explanation: Exploration;
  sensitivity: Sensitivity;
  date: string;
};

export const Dashboard = () => {
  const { data, loading } = useDashboard();
  const { request, data: pointData, loading: pointLoading } = useRequest<AnalysisResponse>();

  const handleSelect = (point: ForecastPoint) => {
    const query = new URLSearchParams({ date: point.date });
    void request(`/api/dashboard/analysis?${query}`);
  };

  const isDataEmpty = (data: DashboardData) => {
    return data.explanation == null
      || data.first_period == null
      || data.forecast.length == 0
      || data.importance == null
      || data.metrics.length == 0
      || data.second_period == null
      || data.sensitivity == null
  }

  if (loading) return <Loader />;
  if (!data || isDataEmpty(data))   return <div>Нет данных. Сначала запустите модели.</div>;

  const nextDate = data.forecast.at(-1)?.date ?? "";
  const historyLen = data.forecast.length - 1;

  const pointDate = pointData?.date ?? data.explanation?.date ?? nextDate;
  const explanation = pointData ? pointData.explanation : data.explanation;
  const sensitivity = pointData ? pointData.sensitivity : data.sensitivity;

  return (
    <div>
      <h3>Сравнение ошибок моделей (тест)</h3>
      <MetricsSection metrics={data.metrics}/>

      <h3>Важность признаков</h3>
      <ImportanceSection data={data.importance} />

      <h3>Сравнение важности признаков по половинам теста</h3>
      <PeriodImportanceSection first={data.first_period} second={data.second_period} />

      <h3>Последние {historyLen} дней и прогноз на {nextDate}</h3>
      <ForecastSection data={data.forecast} onSelect={handleSelect} />

      <h3>Вклады признаков в прогноз LightGBM на {pointDate}</h3>
      <ExplorationSection data={explanation} loading={pointLoading}/>

      <h3>Зависимость прогноза LightGBM на {pointDate} от числа ДТП в прошлый день</h3>
      <SensitivitySection data={sensitivity} loading={pointLoading} />
    </div>
  );
}
