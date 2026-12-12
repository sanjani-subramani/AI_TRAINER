import os
import sys
from pathlib import Path

os.environ["LLM_MODEL"] = ""  # tests run fully offline and deterministic
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
