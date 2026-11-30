export type DtpItem = {
  id: number;
  tags: string;
  category: string;
  region: string;
  county: string;
  address: string;
  longitude: number;
  latitude: number;
  nearby: string;
  datetime: string;
  light: string;
  weather: string;
  road_conditions: string;
  participants_count: number;
  participant_categories: string;
  severity: string;
  dead_count: number;
  injured_count: number;
};

export type LoadLogItem = {
  id: number;
  file_name: string;
  started_at: string;
  finished_at: string;
  status: "ok" | "empty" | "error" | string;
  rows_total: number;
  rows_inserted: number;
  error: string | null;
};

export type WeatherRawItem = {
  requested_at: string;
  responded_at: string;
  url: string;
  html: string | null;
  fetch_error: string | null;
  parse_error: string | null;
};

export type WeatherCleanItem = {
  station_id: number;
  observed_date: string;
  created_at: string;
  temp_mean_lag_1: number | null;
  temp_mean_mean_3: number | null;
  temp_mean_mean_7: number | null;
  temp_min_lag_1: number | null;
  temp_min_min_3: number | null;
  temp_max_lag_1: number | null;
  temp_change: number | null;
  temp_dev_lag_1: number | null;
  precipitation_lag_1: number | null;
  precipitation_sum_3: number | null;
  precipitation_sum_7: number | null;
};

export type WeatherParsedItem = {
  observed_date: string;
  parsed_at: string;
  precipitation: number;
  raw_id: number;
  station_id: number;
  temp_dev: number;
  temp_max: number;
  temp_mean: number;
  temp_min: number;
};

export type DailyItem = {
  date: string;
  accidents: number;
  accidents_lag_1: number;
  accidents_lag_7: number;
  accidents_roll_7: number;
  dow: number;
  month: number;
  created_at: string;
};

export type FeatureItem = {
  version: number;
  date: string;
  accidents: number;
  accidents_lag_1: number;
  accidents_lag_7: number;
  accidents_roll_7: number;
  dow: number;
  month: number;
  temp_mean_lag_1: number;
  temp_mean_mean_3: number;
  temp_mean_mean_7: number;
  temp_min_lag_1: number;
  temp_min_min_3: number;
  temp_max_lag_1: number;
  temp_change: number;
  temp_dev_lag_1: number;
  precipitation_lag_1: number;
  precipitation_sum_3: number;
  precipitation_sum_7: number;
};

export type Page<T> = {
  items: T[];
  total: number;
  page?: number;
  pages?: number;
};

export type ModelItem = {
  id: number;
  name: string;
  params: Record<string, unknown>;
  random_seed: number;
  feature_version: number;
  artifact_path: string;
  train_start: string;
  train_end: string;
  test_start: string;
  test_end: string;
  n_train: number;
  n_test: number;
  mae_train: number;
  mae_test: number;
  mase_train: number;
  mase_test: number;
};

export type Metric = {
  model_name: string;
  mae_test: number;
  mase_test: number;
  is_best: boolean;
}

export type ForecastPoint = {
  date: string;
  actual: number;
  baseline: number;
  ridge: number;
  lgbm: number;
}

export type ImportanceItem = {
  feature: string;
  value: number;
}

export type Importance = {
  permutation: ImportanceItem[];
  shap: ImportanceItem[];
}

export type Exploration = {
  date: string;
  feature_date: string;
  base_value: number;
  prediction: number;
  prediction_rounded: number;
  contributions: ImportanceItem[];
};

export type SensitivityItem = {
  value: number;
  prediction: number;
}

export type Sensitivity = {
  feature_date: string;
  feature: string;
  points: SensitivityItem[];
};

export type ShapPeriod = {
  date_from: string;
  date_to: string;
  n_observations: number;
  shap: ImportanceItem[];
};

export type DashboardData = {
  metrics:  Metric[];
  forecast: ForecastPoint[];
  importance: Importance;
  explanation: Exploration;
  sensitivity: Sensitivity
  first_period: ShapPeriod;
  second_period: ShapPeriod;
}