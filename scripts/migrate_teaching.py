#!/usr/bin/env python3
"""One-time split of the legacy teaching.json into faculty, assignments and routine data.

Usage:
  TEACHER_PASSPORTS_JSON='{"T001":"existing-passport", "Full Name":"existing-passport"}' \
    python scripts/migrate_teaching.py new_updated.xlsx

The environment mapping must contain the 36 existing passport IDs. Values are copied
only into teacher.json as identifiers; passwords, tokens and the mapping itself are
never written to disk. Remaining faculty receive deterministic, non-secret IDs.
"""
from __future__ import annotations
import json
import os
import re
import sys
from pathlib import Path
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / "lib"
LEGACY = LIB / "teaching.json"
TEACHERS_OUT = LIB / "teacher.json"
TEACHING_OUT = LIB / "teaching.json"
ROUTINE_OUT = LIB / "routine.json"


def norm(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", value.casefold())


def slug(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.casefold()).strip("-")


def split_subjects(raw: str) -> list[str]:
    if not raw:
        return []
    values = []
    for item in re.split(r";", raw):
        item = re.sub(r"\s*\[RT-[^\]]+\]", "", item).strip(" ,")
        if not item:
            continue
        # The workbook uses commas between independent subjects in some rows.
        for subject in item.split(","):
            subject = subject.strip(" ,")
            if subject and subject not in values:
                values.append(subject)
    return values


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python scripts/migrate_teaching.py path/to/workbook.xlsx")
    workbook_path = Path(sys.argv[1]).expanduser().resolve()
    if not workbook_path.exists():
        raise SystemExit(f"Workbook not found: {workbook_path}")
    if not LEGACY.exists():
        raise SystemExit(f"Legacy file not found: {LEGACY}")

    legacy = json.loads(LEGACY.read_text(encoding="utf-8"))
    legacy_teachers = legacy.get("teachers", {})
    legacy_slots = legacy.get("slots", [])
    mapping_text = os.environ.get("TEACHER_PASSPORTS_JSON", "")
    if not mapping_text:
        raise SystemExit("Set TEACHER_PASSPORTS_JSON to the existing 36 passport mappings before migration.")
    try:
        passport_map = json.loads(mapping_text)
        employment_overrides = json.loads(os.environ.get("TEACHER_EMPLOYMENT_OVERRIDES_JSON", "{}"))
    except json.JSONDecodeError as exc:
        raise SystemExit(f"An environment JSON value is invalid: {exc}")
    if not isinstance(passport_map, dict) or len(passport_map) != 36:
        raise SystemExit("The secret passport mapping must be a JSON object with exactly 36 entries.")
    if len({str(v).strip() for v in passport_map.values()}) != 36:
        raise SystemExit("The 36 existing passport IDs must be unique.")
    if not isinstance(employment_overrides, dict):
        raise SystemExit("TEACHER_EMPLOYMENT_OVERRIDES_JSON must be a JSON object.")

    wb = load_workbook(workbook_path, read_only=True, data_only=True)
    if "Teacher_Directory" not in wb.sheetnames:
        raise SystemExit("Workbook must contain the Teacher_Directory sheet.")
    ws = wb["Teacher_Directory"]
    rows = ws.iter_rows(values_only=True)
    headers = [str(v).strip() if v is not None else "" for v in next(rows)]
    data = [dict(zip(headers, row)) for row in rows]
    data = [r for r in data if r.get("Teacher Full Name") and str(r["Teacher Full Name"]).strip()]
    if not data:
        raise SystemExit("Teacher_Directory contains no faculty records.")

    old_by_name = {norm(name): passport for passport, name in legacy_teachers.items()}
    supplied_by_name = {}
    for key, passport in passport_map.items():
        if not isinstance(passport, str) or not passport.strip():
            raise SystemExit("Every passport mapping value must be a non-empty string.")
        supplied_by_name[norm(str(key))] = passport.strip()

    teachers, passport_by_name, seen_names = [], {}, set()
    for row in data:
        name = str(row["Teacher Full Name"]).strip()
        name_key = norm(name)
        if name_key in seen_names:
            continue
        seen_names.add(name_key)
        code_raw = str(row.get("Teacher Code") or "").strip()
        code = code_raw if re.fullmatch(r"T\\d{3}", code_raw) else ""
        passport = supplied_by_name.get(norm(code)) if code else None
        passport = passport or supplied_by_name.get(name_key) or old_by_name.get(name_key)
        if not passport:
            passport = "TCH-" + (slug(code) if code else slug(name))
        employment_raw = str(row.get("Employment Status") or "").strip().casefold()
        employment = "full-time" if employment_raw == "full time" else "part-time" if employment_raw == "part time" else None
        if employment is None:
            override = employment_overrides.get(code) if code else None
            override = override or employment_overrides.get(name)
            if override not in ("full-time", "part-time"):
                raise SystemExit(f"Employment type is missing for {name}. Set TEACHER_EMPLOYMENT_OVERRIDES_JSON for this teacher.")
            employment = override
        history = split_subjects(str(row.get("Expertise / Subjects (taught in routines)") or ""))
        notes = str(row.get("Notes") or "").strip()
        teachers.append({
            "passport": passport,
            "name": name,
            "employmentType": employment,
            "teachingHistory": history,
            "notes": notes,
        })
        passport_by_name[name_key] = passport

    matched_existing = {v for v in supplied_by_name.values()}
    actual_preserved = {t["passport"] for t in teachers if t["passport"] in matched_existing}
    if len(actual_preserved) != 36:
        raise SystemExit(
            f"Only {len(actual_preserved)} of the 36 supplied passports matched the faculty directory. "
            "Check whether mapping keys use Teacher Code or exact canonical teacher names."
        )

    assignments = {}
    for row in data:
        name = str(row.get("Teacher Full Name") or "").strip()
        if not name or norm(name) not in passport_by_name:
            continue
        passport = passport_by_name[norm(name)]
        for subject in split_subjects(str(row.get("Expertise / Subjects (taught in routines)") or "")):
            entry = assignments.setdefault(subject, {})
            entry[passport] = {"passport": passport, "name": name}

    teaching = {
        "assignments": [
            {"subject": subject, "teachers": sorted(refs.values(), key=lambda x: x["name"].casefold())}
            for subject, refs in sorted(assignments.items(), key=lambda x: x[0].casefold())
        ]
    }
    routine = {"slots": legacy_slots}

    # Back up the old combined file before replacing it; the backup contains the old slots.
    backup = LIB / "teaching.legacy.json"
    if not backup.exists():
        backup.write_text(json.dumps(legacy, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    TEACHERS_OUT.write_text(json.dumps({"teachers": teachers}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    TEACHING_OUT.write_text(json.dumps(teaching, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    ROUTINE_OUT.write_text(json.dumps(routine, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Migrated {len(teachers)} teachers, {len(teaching['assignments'])} subject assignments, "
          f"and {len(legacy_slots)} routine rows.")
    print("Validated: all 36 supplied existing passports are preserved.")
    print("No passwords, tokens or secret mapping values were written to JSON.")


if __name__ == "__main__":
    main()
