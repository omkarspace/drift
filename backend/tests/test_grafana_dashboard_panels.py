import json
from pathlib import Path


def test_grafana_dashboards_have_required_panels():
    p = Path("grafana/dashboards/ml-observability-dashboard.json")
    data = json.loads(p.read_text())
    panels = data.get("dashboard", {}).get("panels", [])
    titles = [panel.get("title", "") for panel in panels]
    assert any(
        "Health by Model" in t for t in titles
    ), f"Health by Model panel missing. Panels: {titles}"
    assert any(
        "Audit Activity" in t for t in titles
    ), f"Audit Activity panel missing. Panels: {titles}"
    assert any(
        "Data Profiling Overview" in t for t in titles
    ), f"Data Profiling Overview panel missing. Panels: {titles}"
