from typing import Any

from sklearn.inspection import permutation_importance

from models.BaseModel import BaseModel
from models.data import load_features

import joblib
import pandas as pd

from services.config import SEED


def get_dashboard_data(conn) -> dict:
    _, X_test, _, y_test, _ = load_features(withDate=True)

    test_dates  = X_test["date"].dt.strftime("%Y-%m-%d").tolist()
    actual_test = y_test.tolist()

    importance, explanation, lag_1_sensitivity, first_period, second_period = (_build_importance(conn, X_test, y_test))

    return {
        "metrics":  _build_metrics(conn),
        "forecast": _build_forecast(conn, X_test, test_dates, actual_test),
        "importance": importance,
        "explanation": explanation,
        "sensitivity": lag_1_sensitivity,
        "first_period": first_period,
        "second_period": second_period,
    }


def _build_metrics(conn) -> list[dict]:
    model_map = {1: "Baseline", 2: "Ridge", 3: "LightGBM"}
    metrics = []

    for model_id, model_name in model_map.items():
        row = _fetch_last_run(conn, model_id)
        if row:
            metrics.append({
                "model_name": model_name,
                "mae_test":   round(row["mae_test"],   5),
                "mase_test":  round(row["mase_test"],  5),
            })

    if metrics:
        best = min(metrics, key=lambda m: m["mase_test"])
        for m in metrics:
            m["is_best"] = m["model_name"] == best["model_name"]

    return metrics


def _build_forecast(conn, X_test, test_dates: list, actual_test: list, last_n: int = 30) -> list[dict]:
    next_date  = str((pd.Timestamp(X_test["date"].iloc[-1]) + pd.Timedelta(days=1)).date())
    next_preds = _predict_next(conn, X_test)

    history = [
        {"date": test_dates[i], "actual": actual_test[i]}
        for i in range(max(0, len(test_dates) - last_n), len(test_dates))
    ]

    return history + [{"date": next_date, **next_preds}]


def _predict_next(conn, X_test) -> dict:
    X = X_test.drop(columns=["date"]).iloc[[-1]]
    return {
        "baseline": _predict_baseline(X),
        "ridge":    _predict_sklearn(conn, model_id=2, X=X),
        "lgbm":     _predict_sklearn(conn, model_id=3, X=X),
    }


def _predict_baseline(X) -> float:
    return round(float(BaseModel().predict(X)[0]))


def _predict_sklearn(conn, model_id: int, X) -> float | None:
    path = _fetch_artifact_path(conn, model_id)
    if path is None:
        return None
    try:
        return round(float(joblib.load(path).predict(X)[0]))
    except Exception:
        return None


def _fetch_last_run(conn, model_id: int) -> dict | None:
    sql = """
        SELECT mae_test, mase_test
        FROM runs WHERE model_id = %(model_id)s
        ORDER BY id DESC LIMIT 1
    """
    with conn.cursor() as cur:
        cur.execute(sql, {"model_id": model_id})
        row = cur.fetchone()

    if row is None:
        return None

    mae_test, mase_test = row
    return {
        "mae_test":   mae_test,
        "mase_test":  mase_test,
    }


def _fetch_artifact_path(conn, model_id: int) -> str | None:
    sql = """
        SELECT artifact_path FROM runs
        WHERE model_id = %(model_id)s AND artifact_path IS NOT NULL
        ORDER BY id DESC LIMIT 1
    """
    with conn.cursor() as cur:
        cur.execute(sql, {"model_id": model_id})
        row = cur.fetchone()

    return row[0] if row else None

def _build_importance(conn, X_test, y_test) -> tuple[None, None] | tuple[
    dict[str, list[dict[str, float | int | Any]]], dict[str, str | float | int | list[dict[str, float | int | Any]]],
    dict[str, str | list[dict[str, int | float]]] | None, dict[str, Any] | None, dict[str, Any] | None]:
    if X_test.empty:
        return None, None

    path = _fetch_artifact_path(conn, model_id=3)
    if path is None:
        return None, None

    saved_model = joblib.load(path)
    model = getattr(saved_model, "model", saved_model)

    features = model.booster_.feature_name()
    X = X_test.loc[:, features]

    shap_values = model.predict(X, pred_contrib=True)
    mean_abs_shap = abs(shap_values[:, :-1]).mean(axis=0)

    permutation = permutation_importance(
        model,
        X,
        y_test,
        scoring="neg_mean_absolute_error",
        n_repeats=10,
        random_state=SEED,
    )

    shap_items = [
        {"feature": name, "value": float(value)}
        for name, value in zip(features, mean_abs_shap)
    ]
    permutation_items = [
        {"feature": name, "value": float(value)}
        for name, value in zip(features, permutation.importances_mean)
    ]

    importance = {
        "shap": sorted(shap_items, key=lambda item: item["value"], reverse=True),
        "permutation": sorted(
            permutation_items, key=lambda item: item["value"], reverse=True
        ),
    }

    last_shap = shap_values[-1]
    feature_date = pd.Timestamp(X_test["date"].iloc[-1])
    forecast_date = feature_date + pd.Timedelta(days=1)
    prediction = float(last_shap.sum())

    local_items = [
        {"feature": name, "value": float(value)}
        for name, value in zip(features, last_shap[:-1])
    ]

    explanation = {
        "date": forecast_date.date().isoformat(),
        "feature_date": feature_date.date().isoformat(),
        "base_value": float(last_shap[-1]),
        "prediction": prediction,
        "prediction_rounded": int(round(prediction)),
        "contributions": sorted(
            local_items, key=lambda item: abs(item["value"]), reverse=True
        ),
    }

    lag_1_sensitivity = None

    if "accidents_lag_1" in features:
        lag_values = list(range(51))
        scenarios = X.iloc[[len(X) - 1] * len(lag_values)].reset_index(drop=True)
        scenarios["accidents_lag_1"] = lag_values

        predictions = model.predict(scenarios)
        lag_1_sensitivity = {
            "feature_date": feature_date.date().isoformat(),
            "feature": "accidents_lag_1",
            "points": [
                {"lag_1": lag, "prediction": float(pred)}
                for lag, pred in zip(lag_values, predictions)
            ],
        }

    dates = X_test["date"]
    abs_shap = abs(shap_values[:, :-1])  # Последний столбец — базовое значение
    feature_order = [item["feature"] for item in importance["shap"]]

    def build_period(mask: pd.Series) -> dict[str, Any] | None:
        if not mask.any():
            return None

        period_dates = dates[mask]
        mean_values = abs_shap[mask.to_numpy()].mean(axis=0)
        values_by_feature = dict(zip(features, mean_values))

        return {
            "date_from": period_dates.min().date().isoformat(),
            "date_to": period_dates.max().date().isoformat(),
            "n_observations": int(mask.sum()),
            "shap": [
                {"feature": name, "value": float(values_by_feature[name])}
                for name in feature_order
            ],
        }

    split = len(dates) // 2
    positions = pd.Series(range(len(dates)), index=dates.index)

    first_period = build_period(positions < split)
    second_period = build_period(positions >= split)

    return importance, explanation, lag_1_sensitivity, first_period, second_period