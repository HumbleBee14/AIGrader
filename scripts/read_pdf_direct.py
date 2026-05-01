"""
Direct PDF reading utility for quick access and validation.
Fallback: Use when markdown extraction is incomplete or images/tables are unclear.

Usage:
    python scripts/read_pdf_direct.py <path_to_pdf> [--pages 1-5]

Advantages over markdown extraction:
  - Fast for spot-checking specific pages
  - Confirms image/table locations when markdown output is confusing
  - Good for validation when extracted text seems incomplete
  - Zero dependency on pymupdf4llm/pdfplumber formatting quirks
"""

import sys
import fitz  # PyMuPDF
import argparse

def read_pdf_direct(pdf_path, start_page=None, end_page=None):
    """Read PDF text directly using PyMuPDF (fitz)."""
    try:
        doc = fitz.open(pdf_path)
        total_pages = len(doc)

        if start_page is None:
            start_page = 0
        if end_page is None:
            end_page = total_pages

        # Clamp to valid range
        start_page = max(0, start_page)
        end_page = min(total_pages, end_page)

        print(f"PDF: {pdf_path}")
        print(f"Total pages: {total_pages} | Reading pages {start_page + 1}-{end_page}\n")
        print("=" * 80)

        for page_num in range(start_page, end_page):
            page = doc[page_num]
            text = page.get_text()

            print(f"\n--- PAGE {page_num + 1} ---\n")
            print(text)
            print("\n" + "=" * 80)

        doc.close()

    except Exception as e:
        print(f"Error reading PDF: {e}")

def list_pdf_info(pdf_path):
    """Print basic info about a PDF (page count, metadata)."""
    try:
        doc = fitz.open(pdf_path)
        print(f"PDF: {pdf_path}")
        print(f"Pages: {len(doc)}")
        print(f"Title: {doc.metadata.get('title', 'N/A')}")
        print(f"Author: {doc.metadata.get('author', 'N/A')}")
        doc.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Read PDF text directly using PyMuPDF")
    parser.add_argument("pdf_path", help="Path to PDF file")
    parser.add_argument("--pages", help="Page range: e.g., 0-5 (0-indexed, exclusive end)")
    parser.add_argument("--info", action="store_true", help="Just show PDF metadata")

    args = parser.parse_args()

    if args.info:
        list_pdf_info(args.pdf_path)
    else:
        start, end = None, None
        if args.pages:
            parts = args.pages.split("-")
            start = int(parts[0]) if parts[0] else None
            end = int(parts[1]) if len(parts) > 1 and parts[1] else None

        read_pdf_direct(args.pdf_path, start, end)
