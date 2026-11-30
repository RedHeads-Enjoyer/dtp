from typing import Any
from datetime import date

import numpy as np
from sklearn.inspection import permutation_importance

from exceptions.NoFeaturesError import NoFeaturesError
from models.BaseModel import BaseModel
from models.data import load_features

import joblib
import pandas as pd

from services.config import SEED


def get_dashboard_data(conn) -> dict:
    try:
        _, X_test, _, y_test, _ = load_features(withDate=True)
    except NoFeaturesError:
        return {
            "metrics": _build_metrics(conn),
            "forecast": [],
            "importance": None,
            "explanation": None,
            "sensitivity": None,
            "first_period": None,
            "second_period": None,
        }

    test_dates  = X_test["date"].dt.strftime("%Y-%m-%d").tolist()
    actual_test = y_test.tolist()

    importance, explanation, lag_1_sensitivity, first_period, second_period = _build_importance(conn, X_test, y_test)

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


DashboardBlock = dict[str, Any]
ImportanceResult = tuple[
    DashboardBlock | None,
    DashboardBlock | None,
    DashboardBlock | None,
    DashboardBlock | None,
    DashboardBlock | None,
]


def _feature_values(features, values) -> list[DashboardBlock]:
    return [
        {"feature": name, "value": float(value)}
        for name, value in zip(features, values)
    ]


def _calc_global_importance(
    model, X: pd.DataFrame, y_test, features: list[str], abs_shap: np.ndarray
) -> DashboardBlock:
    shap_items = _feature_values(features, abs_shap.mean(axis=0))

    permutation = permutation_importance(
        model,
        X,
        y_test,
        scoring="neg_mean_absolute_error",
        n_repeats=10,
        random_state=SEED,
    )
    permutation_items = _feature_values(features, permutation.importances_mean)

    return {
        "shap": sorted(shap_items, key=lambda item: item["value"], reverse=True),
        "permutation": sorted(
            permutation_items, key=lambda item: item["value"], reverse=True
        ),
    }


def _build_local_explanation(
    last_shap: np.ndarray, features: list[str], feature_date: pd.Timestamp
) -> DashboardBlock:
    forecast_date = feature_date + pd.Timedelta(days=1)
    prediction = float(last_shap.sum())
    contributions = _feature_values(features, last_shap[:-1])

    return {
        "date": forecast_date.date().isoformat(),
        "feature_date": feature_date.date().isoformat(),
        "base_value": float(last_shap[-1]),
        "prediction": prediction,
        "prediction_rounded": int(round(prediction)),
        "contributions": sorted(
            contributions, key=lambda item: abs(item["value"]), reverse=True
        ),
    }


def _calc_lag_1_sensitivity(
    model, X: pd.DataFrame, feature_date: pd.Timestamp
) -> DashboardBlock | None:
    feature = "accidents_lag_1"
    if feature not in X.columns:
        return None

    lag_values = list(range(51))
    scenarios = X.iloc[[-1] * len(lag_values)].reset_index(drop=True)
    scenarios[feature] = lag_values
    predictions = model.predict(scenarios)

    return {
        "feature_date": feature_date.date().isoformat(),
        "feature": feature,
        "points": [
            {"lag_1": lag, "prediction": float(pred)}
            for lag, pred in zip(lag_values, predictions)
        ],
    }


def _summarize_shap_period(
    dates: pd.Series,
    abs_shap: np.ndarray,
    features: list[str],
    feature_order: list[str],
) -> DashboardBlock | None:
    if dates.empty:
        return None

    values_by_feature = dict(zip(features, abs_shap.mean(axis=0)))
    return {
        "date_from": pd.Timestamp(dates.min()).date().isoformat(),
        "date_to": pd.Timestamp(dates.max()).date().isoformat(),
        "n_observations": len(dates),
        "shap": _feature_values(
            feature_order, (values_by_feature[name] for name in feature_order)
        ),
    }


def _calc_shap_by_test_half(
    dates: pd.Series,
    abs_shap: np.ndarray,
    features: list[str],
    feature_order: list[str],
) -> tuple[DashboardBlock | None, DashboardBlock | None]:
    split = len(dates) // 2
    first = _summarize_shap_period(
        dates.iloc[:split], abs_shap[:split], features, feature_order
    )
    second = _summarize_shap_period(
        dates.iloc[split:], abs_shap[split:], features, feature_order
    )
    return first, second


def _build_importance(conn, X_test: pd.DataFrame, y_test) -> ImportanceResult:
    if X_test.empty:
        return None, None, None, None, None

    path = _fetch_artifact_path(conn, model_id=3)
    if path is None:
        return None, None, None, None, None

    saved_model = joblib.load(path)
    model = getattr(saved_model, "model", saved_model)
    features = model.booster_.feature_name()

    X = X_test.loc[:, features]
    dates = X_test["date"]
    feature_date = pd.Timestamp(dates.iloc[-1])

    shap_values = model.predict(X, pred_contrib=True)
    abs_shap = np.abs(shap_values[:, :-1])

    importance = _calc_global_importance(model, X, y_test, features, abs_shap)
    explanation = _build_local_explanation(shap_values[-1], features, feature_date)
    sensitivity = _calc_lag_1_sensitivity(model, X, feature_date)

    feature_order = [item["feature"] for item in importance["shap"]]
    first_period, second_period = _calc_shap_by_test_half(
        dates, abs_shap, features, feature_order
    )

    return importance, explanation, sensitivity, first_period, second_period


def get_dashboard_analysis(conn, target_date: date) -> DashboardBlock | None:
    try:
        _, X_test, _, _, _ = load_features(withDate=True)
    except NoFeaturesError:
        return None

    if X_test.empty:
        return None

    last_row = X_test.iloc[[-1]]
    last_date = pd.Timestamp(last_row["date"].iloc[0])
    next_date = (last_date + pd.Timedelta(days=1)).date()

    if target_date == next_date:
        rows = last_row
    else:
        rows = X_test.loc[X_test["date"].dt.date.eq(target_date)]
        if rows.empty:
            return None

    path = _fetch_artifact_path(conn, model_id=3)
    if path is None:
        return None

    saved_model = joblib.load(path)
    model = getattr(saved_model, "model", saved_model)
    features = model.booster_.feature_name()

    feature_date = pd.Timestamp(rows["date"].iloc[0])
    X = rows.loc[:, features].iloc[[0]]
    shap_row = model.predict(X, pred_contrib=True)[0]

    explanation = _build_local_explanation(shap_row, features, feature_date)
    explanation["date"] = target_date.isoformat()

    return {
        "date": target_date.isoformat(),
        "explanation": explanation,
        "sensitivity": _calc_lag_1_sensitivity(model, X, feature_date),
    }