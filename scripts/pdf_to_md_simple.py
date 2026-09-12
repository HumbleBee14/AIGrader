"""
Simple PDF to Markdown extractor for text-only written critiques.
Outputs a single flat .md file per PDF directly into the output folder
(no nested subfolder, no images, no tables sidecar).

Output location: submissions/processed/<pdf_basename>.md

Usage:
    # Single PDF:
    python pdf_to_md_simple.py student.pdf

    # Batch - entire folder of PDFs:
    python pdf_to_md_simple.py --batch ./submissions/original/
"""

import sys
import os
import argparse
import pymupdf4llm


def extract_to_md(pdf_path: str, output_dir: str = None) -> str:
    """Extract text from a PDF and write a single .md file. Returns the output path."""
    pdf_path = os.path.abspath(pdf_path)
    base_name = os.path.splitext(os.path.basename(pdf_path))[0]

    if output_dir is None:
        src_dir = os.path.dirname(pdf_path)
        output_dir = os.path.join(os.path.dirname(src_dir), "processed")

    os.makedirs(output_dir, exist_ok=True)

    md_text = pymupdf4llm.to_markdown(pdf_path)
    md_path = os.path.join(output_dir, f"{base_name}.md")
    with open(md_path, "w", encoding="utf-8") as f:
        f.write(md_text)

    print(f"  [OK] {md_path}")
    return md_path


def batch_extract(folder_path: str):
    """Process all PDFs in a folder, writing flat .md files to sibling processed/ folder."""
    folder_path = os.path.abspath(folder_path)
    pdfs = sorted(f for f in os.listdir(folder_path) if f.lower().endswith(".pdf"))

    if not pdfs:
        print(f"No PDF files found in: {folder_path}")
        return

    output_dir = os.path.join(os.path.dirname(folder_path), "processed")
    print(f"Found {len(pdfs)} PDFs -> output: {output_dir}/\n")

    for i, pdf_file in enumerate(pdfs, 1):
        pdf_path = os.path.join(folder_path, pdf_file)
        print(f"[{i}/{len(pdfs)}] {pdf_file}")
        extract_to_md(pdf_path, output_dir)

    print(f"\nDone. {len(pdfs)} markdown files in: {output_dir}/")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Extract text-only markdown from student PDFs")
    parser.add_argument("path", help="Path to a single PDF or folder (with --batch)")
    parser.add_argument("--batch", action="store_true", help="Process all PDFs in a folder")
    args = parser.parse_args()

    if args.batch:
        batch_extract(args.path)
    else:
        extract_to_md(args.path)
