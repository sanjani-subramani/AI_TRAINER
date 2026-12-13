import os
import sys
from pathlib import Path

os.environ["LLM_MODEL"] = ""  # tests run fully offline and deterministic
os.environ["STT_ENGINE"] = "browser"  # no local speech model in unit tests
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
