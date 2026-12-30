# Faculty and routine data migration

The legacy `lib/teaching.json` combined teacher usernames/names and routine slots.
The new structure is:

- `lib/teacher.json`: canonical faculty name, passport ID, employment type, subject history and notes.
- `lib/teaching.json`: subject-to-teacher assignments only. It has no slot/time fields.
- `lib/routine.json`: legacy routine rows, kept separate from faculty and subject assignments.
- `lib/teaching.legacy.json`: one-time backup of the original combined data.

## One-time migration

Install the migration dependency if needed:

```bash
python -m pip install openpyxl
```

Set `TEACHER_PASSPORTS_JSON` in your local `.env.local` or shell to a JSON object containing the **36 existing passport mappings**. Keys can be the exact canonical teacher names or the Teacher Code from the workbook. Do not commit this value or paste it into a tracked file.

Then run:

```bash
python scripts/migrate_teaching.py path/to/new_updated.xlsx
```

The script stops if the 36 existing IDs cannot all be matched. New faculty receive deterministic `TCH-...` IDs. It never writes passwords, tokens or the secret mapping into JSON.

After migration, load teacher accounts and the separated routine rows with:

```bash
node --env-file=.env.local scripts/register-teachers.mjs
```

Use `--replace` only when you intentionally want to replace existing periods for the semesters present in `routine.json`; use `--reset` only when you intentionally want to reset teacher passwords.
