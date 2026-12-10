import json
import re
from pathlib import Path

file_path = Path(__file__).resolve().parents[2] / "src" / "data" / "properties.json"
properties = json.loads(file_path.read_text(encoding="utf-8"))
to_usd = {
    "USD": 1.0,
    "EUR": 1 / 0.92,
    "GBP": 1 / 0.79,
    "AED": 1 / 3.67,
    "ETB": 1 / 129.5,
}

for index, property_item in enumerate(properties):
    title = property_item["title"]
    city = property_item["location"]["city"]
    slug = re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", f"{title}-{city}".lower()))
    property_item.setdefault("slug", slug)
    conversion = to_usd.get(property_item.get("currency"), 1.0)
    property_item["basePriceUsd"] = round(property_item["price"] * conversion)
    property_item.setdefault(
        "createdAt",
        f"2026-{(index % 12) + 1:02d}-{(index % 27) + 1:02d}",
    )
    property_item.setdefault("yearBuilt", 2021 - (index % 5))
    property_item.setdefault(
        "parking",
        2 if index % 3 == 0 else 1 if index % 2 == 0 else 0,
    )
    property_item.setdefault("verification", "mock-data-unverified")
    property_item.setdefault("priceSource", "Concept estimate")

file_path.write_text(
    json.dumps(properties, indent=2, ensure_ascii=False) + "\n",
    encoding="utf-8",
)
