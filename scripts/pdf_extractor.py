"""
PDF Extractor for AI Grader
Extracts text+tables as markdown AND embedded images from student PDFs.
Output per student: one .md file + one images/ folder with all figures as PNG.

Usage:
    # Single PDF:
    python pdf_extractor.py student.pdf

    # Batch - entire folder:
    python pdf_extractor.py --batch ./submissions/

Requirements:
    pip install pymupdf pymupdf4llm pdfplumber
"""

import sys
import os
import argparse
import fitz  # PyMuPDF
import pymupdf4llm
import pdfplumber


def extract_tables_pdfplumber(pdf_path: str) -> str:
    """
    Extracts all tables from a PDF using pdfplumber and returns them as markdown.
    Each table is labelled with its page number for easy cross-reference.
    Use this as a fallback when the main markdown has split/broken tables.
    """
    lines = ["# Tables Reference (pdfplumber)\n"]
    lines.append("_Use this file if any table in the main markdown looks broken or split._\n")

    with pdfplumber.open(pdf_path) as pdf:
        table_count = 0
        for page_num, page in enumerate(pdf.pages, 1):
            tables = page.extract_tables()
            for t_idx, table in enumerate(tables):
                if not table:
                    continue
                table_count += 1
                lines.append(f"\n## Table {table_count} (Page {page_num})\n")

                # Convert to markdown table
                for row_idx, row in enumerate(table):
                    # Replace None cells with empty string
                    cells = [str(cell).replace("\n", " ").strip() if cell else "" for cell in row]
                    lines.append("| " + " | ".join(cells) + " |")
                    if row_idx == 0:
                        lines.append("|" + "|".join(["---"] * len(cells)) + "|")

        if table_count == 0:
            lines.append("\n_No tables detected._")

    return "\n".join(lines)


def extract_pdf(pdf_path: str, output_dir: str = None):
    """
    Extracts markdown text+tables and all embedded images from a PDF.

    Returns:
        markdown_path: path to the .md file
        image_paths: list of extracted image file paths
    """
    pdf_path = os.path.abspath(pdf_path)
    base_name = os.path.splitext(os.path.basename(pdf_path))[0]

    # Output dir defaults to a sibling "processed/" folder next to the PDF's
    # directory, e.g. submissions/original/x.pdf -> submissions/processed/x/
    if output_dir is None:
        src_dir = os.path.dirname(pdf_path)
        processed_root = os.path.join(os.path.dirname(src_dir), "processed")
        output_dir = os.path.join(processed_root, base_name)
    os.makedirs(output_dir, exist_ok=True)

    images_dir = os.path.join(output_dir, "images")
    os.makedirs(images_dir, exist_ok=True)

    print(f"Processing: {os.path.basename(pdf_path)}")

    # --- 1. Extract text + tables as markdown ---
    md_text = pymupdf4llm.to_markdown(pdf_path)
    md_path = os.path.join(output_dir, f"{base_name}.md")
    with open(md_path, "w", encoding="utf-8") as f:
        f.write(md_text)
    print(f"  [OK] Markdown: {md_path}")

    # --- 2. Extract tables separately via pdfplumber (fallback reference) ---
    tables_md = extract_tables_pdfplumber(pdf_path)
    tables_path = os.path.join(output_dir, f"{base_name}_tables.md")
    with open(tables_path, "w", encoding="utf-8") as f:
        f.write(tables_md)
    print(f"  [OK] Tables:   {tables_path}")

    # --- 2. Extract embedded images (graphs, figures) ---
    doc = fitz.open(pdf_path)
    image_paths = []
    image_count = 0

    for page_num in range(len(doc)):
        page = doc[page_num]
        image_list = page.get_images(full=True)

        for img_index, img in enumerate(image_list):
            xref = img[0]
            base_image = doc.extract_image(xref)
            image_bytes = base_image["image"]
            image_ext = base_image["ext"]  # png, jpeg, etc.
            width = base_image["width"]
            height = base_image["height"]

            # Skip tiny images (icons, decorative elements) - less than 100x100
            if width < 100 or height < 100:
                continue

            image_count += 1
            img_filename = f"page{page_num+1:02d}_img{image_count:02d}.{image_ext}"
            img_path = os.path.join(images_dir, img_filename)

            with open(img_path, "wb") as f:
                f.write(image_bytes)
            image_paths.append(img_path)

    doc.close()

    if image_paths:
        print(f"  [OK] Images: {len(image_paths)} figures extracted to {images_dir}/")
    else:
        print(f"  [--] No embedded images found (graphs may be rendered differently)")

    return md_path, image_paths


def batch_extract(folder_path: str):
    """Process all PDFs in a folder."""
    folder_path = os.path.abspath(folder_path)
    pdfs = [f for f in os.listdir(folder_path) if f.lower().endswith(".pdf")]

    if not pdfs:
        print(f"No PDF files found in: {folder_path}")
        return

    print(f"Found {len(pdfs)} PDFs in {folder_path}\n")
    # Mirror single-file behavior: output to a sibling "processed/" folder.
    output_base = os.path.join(os.path.dirname(folder_path), "processed")

    results = []
    for i, pdf_file in enumerate(sorted(pdfs), 1):
        pdf_path = os.path.join(folder_path, pdf_file)
        base_name = os.path.splitext(pdf_file)[0]
        out_dir = os.path.join(output_base, base_name)

        print(f"[{i}/{len(pdfs)}]", end=" ")
        md_path, image_paths = extract_pdf(pdf_path, out_dir)
        results.append({
            "student": base_name,
            "markdown": md_path,
            "images": image_paths
        })

    print(f"\nDone. All output in: {output_base}/")
    print(f"Each student folder contains:")
    print(f"  <student_name>.md  - full text + tables as markdown")
    print(f"  images/            - all embedded graphs/figures as PNG")
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Extract text+tables+images from student PDFs")
    parser.add_argument("path", help="Path to a single PDF file or folder (with --batch)")
    parser.add_argument("--batch", action="store_true", help="Process all PDFs in a folder")
    args = parser.parse_args()

    if args.batch:
        batch_extract(args.path)
    else:
        md_path, image_paths = extract_pdf(args.path)
        print(f"\nOutput:")
        print(f"  Markdown: {md_path}")
        if image_paths:
            print(f"  Images ({len(image_paths)}):")
            for p in image_paths:
                print(f"    {p}")
