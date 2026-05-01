"""
Helper script to write grade files in standard format.

Usage:
    python scripts/write_grade.py --group group_366 --score 92 --deductions "-2 Step 1.2 Domain not specified" "-4 Step 2.4 Only 3 histograms"

    Or use interactively.
"""

import sys
import argparse
from pathlib import Path

def write_grade_file(group_id, score, deductions, notes=""):
    """Write a grade file in standard format."""

    # Validate score
    if not (0 <= score <= 100):
        print(f"Error: Score must be 0-100, got {score}")
        return False

    # Build content
    lines = [f"Score: {score}/100", ""]

    # Add deductions
    if deductions:
        for deduction in deductions:
            lines.append(deduction)
        lines.append("")

    # Add notes
    if notes:
        lines.append(f"Notes: {notes}")

    content = "\n".join(lines)

    # Write file
    output_path = Path("Submissions") / f"{group_id}_grade.txt"

    try:
        output_path.write_text(content)
        print(f"✓ Grade file written: {output_path}")
        print(f"\nContent:\n{content}")
        return True
    except Exception as e:
        print(f"Error writing file: {e}")
        return False

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Write student grade file")
    parser.add_argument("--group", required=True, help="Group ID (e.g., group_366)")
    parser.add_argument("--score", type=int, required=True, help="Score out of 100")
    parser.add_argument("--deductions", nargs="*", help="Deductions: format as '[-X] In Step N, feedback'")
    parser.add_argument("--notes", default="", help="Optional notes about submission")

    args = parser.parse_args()

    write_grade_file(args.group, args.score, args.deductions or [], args.notes)
