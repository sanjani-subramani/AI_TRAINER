"""Replace real-looking sample people data that ships inside the real CRM frontend.

The real frontend has hard-coded sample rows (names, employee codes, phone numbers)
in mock tables and tests. CLAUDE.md section 3 forbids reusing them, so this script
swaps them for obviously fake values. The same mapping is applied to source and
tests so the copied Jest tests keep passing. Run from the repo root:
    python scripts/scrub_real_samples.py apps/web/src
"""
import pathlib
import sys

MAPPING = [
    ("KISHORE KUMAR D K-KCEM2452", "ANIL RAO-KCEM9101"),
    ("JAGADEESH N-KCEM2565", "VINOD S-KCEM9102"),
    ("Shriram N-KCEM2565", "Shyam P-KCEM9103"),
    ("Ram N-KCEM2565", "Ravi P-KCEM9104"),
    ("KCEM2452", "KCEM9101"),
    ("KCEM2565", "KCEM9102"),
    ("Sandesh H.P", "Prakash H"),
    ('"JAGADEESH"', '"VINOD"'),
    ('"Ram N"', '"Ravi P"'),
    ('"Shriram"', '"Shyam"'),
    ("Karthik", "Mohan"),
    ("Radha K", "Meera T"),
    ("\"Radha\"", "\"Meera\""),
    ("Sangam B", "Kiran D"),
    ("Ramesh A R", "Naveen S"),
    ("Rama G", "Lakshmi V"),
    ('"Suresh"', '"Arjun M"'),
    ("Suresh", "Arjun M"),
    ('"Sachin"', '"Deepak R"'),
    ("8618407477", "9876500001"),
    ("8989895889", "9876500002"),
    ("9004882049", "9876500003"),
    ("9108556576", "9876500004"),
    ("9880072291", "9876500005"),
    ("9900000619", "9876500006"),
    ("8214710734", "9876500007"),
    ('userName: "kcpl"', 'userName: "superuser"'),
]

def main(root: str) -> None:
    changed = []
    for path in pathlib.Path(root).rglob("*"):
        if path.suffix not in {".js", ".jsx", ".json"} or not path.is_file():
            continue
        text = path.read_text(encoding="utf-8")
        new = text
        for old, fake in MAPPING:
            new = new.replace(old, fake)
        if new != text:
            path.write_text(new, encoding="utf-8")
            changed.append(str(path))
    print("\n".join(sorted(changed)))
    print(f"{len(changed)} files scrubbed")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "apps/web/src")
