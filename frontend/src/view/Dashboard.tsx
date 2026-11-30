import {useDashboard} from "../hooks/useDashboard.ts";
import {Loader} from "../components/Loader/Loader.tsx";
import {ForecastSection} from "../components/Charts/ForecastSection.tsx";
import {ImportanceSection} from "../components/Charts/ImportanceSection.tsx";
import {ExplorationSection} from "../components/Charts/ExplorationSection.tsx";
import {MetricsSection} from "../components/Charts/MetricsSection.tsx";
import {SensitivitySection} from "../components/Charts/SensitivitySection.tsx";
import {PeriodImportanceSection} from "../components/Charts/PeriodImportanceSection.tsx";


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

      <h3>Важность признаков</h3>
      <ImportanceSection data={data.importance} />

      <h3>Сравнение важности признаков по половинам теста</h3>
      <PeriodImportanceSection first={data.first_period} second={data.second_period} />

      <h3>Последние {historyLen} дней и прогноз на {nextDate}</h3>
      <ForecastSection data={data.forecast} />

      <h3>Вклады признаков в прогноз LightGBM на {nextDate}</h3>
      <ExplorationSection data={data.explanation} />

      <h3>Зависимость прогноза LightGBM от числа ДТП в прошлый день</h3>
      <SensitivitySection data={data.sensitivity} />
    </div>
  );
}
