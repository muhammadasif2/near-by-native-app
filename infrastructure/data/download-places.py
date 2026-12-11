"""Downloads Overture Maps places for one country as JSON lines.

Needs the official client: pip install overturemaps
Usage: python download-places.py PK 60.87,23.69,77.84,37.10 .local/places-PK.jsonl
The box only limits what is read; rows are kept by the country in their address.
"""

import json
import struct
import sys

from overturemaps import core


def point(wkb):
    order = "<" if wkb[0] == 1 else ">"
    return struct.unpack(order + "dd", wkb[5:21])


def first(values):
    return values[0] if values else None


def main():
    country, box, output = sys.argv[1], sys.argv[2], sys.argv[3]
    reader = core.record_batch_reader("place", bbox=tuple(float(v) for v in box.split(",")))
    columns = {"id", "geometry", "names", "addresses", "phones", "websites",
               "confidence", "basic_category", "taxonomy", "operating_status"}
    read = kept = 0
    with open(output, "w", encoding="utf-8") as file:
        for batch in reader:
            batch = batch.select([name for name in batch.schema.names if name in columns])
            for row in batch.to_pylist():
                read += 1
                address = first(row.get("addresses")) or {}
                if address.get("country") != country:
                    continue
                longitude, latitude = point(row["geometry"])
                file.write(json.dumps({
                    "id": row["id"],
                    "name": (row.get("names") or {}).get("primary"),
                    "latitude": latitude,
                    "longitude": longitude,
                    "category": (row.get("taxonomy") or {}).get("primary"),
                    "group": row.get("basic_category"),
                    "address": address.get("freeform"),
                    "city": address.get("locality"),
                    "postcode": address.get("postcode"),
                    "country": country,
                    "phone": first(row.get("phones")),
                    "website": first(row.get("websites")),
                    "confidence": row.get("confidence"),
                    "status": row.get("operating_status"),
                }, ensure_ascii=False) + "\n")
                kept += 1
            print(f"read {read}, kept {kept}", flush=True)
    print(f"done: kept {kept} of {read}", flush=True)


if __name__ == "__main__":
    main()
