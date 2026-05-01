"""
Organize submissions by grouping PDFs and ipynb files into their extracted folders.
Groups by group_XYZ pattern matching.

Usage:
    python scripts/organize_submissions.py Submissions/
"""

import os
import re
import shutil
import sys
from pathlib import Path

def extract_group_id(filename):
    """Extract group_XYZ from filename."""
    match = re.search(r'(group_\d+)', filename)
    return match.group(1) if match else None

def find_matching_extracted_folder(group_id, extracted_base):
    """Find the extracted folder for a group."""
    for folder in os.listdir(extracted_base):
        if folder.startswith(group_id):
            return os.path.join(extracted_base, folder)
    return None

def organize_submissions(submissions_dir):
    """Move PDFs and ipynb files into their extracted folders."""
    submissions_dir = os.path.abspath(submissions_dir)
    extracted_dir = os.path.join(submissions_dir, 'extracted')

    if not os.path.isdir(extracted_dir):
        print(f"No 'extracted' folder found in {submissions_dir}")
        return

    # Get all files in Submissions/ root
    all_files = os.listdir(submissions_dir)
    moved_count = 0

    for filename in all_files:
        filepath = os.path.join(submissions_dir, filename)

        # Skip if it's a directory or not a submission file
        if os.path.isdir(filepath) or not (filename.endswith('.pdf') or filename.endswith('.ipynb')):
            continue

        group_id = extract_group_id(filename)
        if not group_id:
            print(f"[SKIP] {filename} - no group_XYZ found")
            continue

        # Find matching extracted folder
        extracted_folder = find_matching_extracted_folder(group_id, extracted_dir)
        if not extracted_folder:
            print(f"[SKIP] {filename} - no matching extracted folder for {group_id}")
            continue

        # Move file
        dest_path = os.path.join(extracted_folder, filename)
        try:
            shutil.move(filepath, dest_path)
            print(f"[OK] {filename} -> {os.path.basename(extracted_folder)}/")
            moved_count += 1
        except Exception as e:
            print(f"[ERR] {filename} - {e}")

    print(f"\nDone. Moved {moved_count} files.")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python organize_submissions.py <submissions_dir>")
        sys.exit(1)

    organize_submissions(sys.argv[1])
