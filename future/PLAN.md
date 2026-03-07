# AIGrader - Automated Document Grading System

## Full Research & Implementation Plan

---

## 1. Project Vision

Build a universal automated grading system that:
- Accepts student submissions in any format (PDF, DOCX, PPTX, images, text, HTML)
- Understands full document content - text, images, tables, code blocks
- Grades against any rubric provided by the instructor
- Supports multiple LLM providers (Claude, OpenAI, Gemini, local models, etc.)
- Outputs structured grades with feedback and deduction notes

---

## 2. Research Findings

### 2.1 Claude API - Native PDF Support

**The biggest finding:** Claude's API natively accepts PDFs. When you send a PDF, it extracts text from each page AND converts each page to an image, giving Claude full visual understanding of charts, screenshots, tables, and all embedded visuals. This eliminates the need for a separate parsing pipeline when using Claude.

**Three methods to send PDFs to Claude:**

**Method A - Base64 (simplest):**
```python
import anthropic
import base64

with open("student_submission.pdf", "rb") as f:
    pdf_data = base64.standard_b64encode(f.read()).decode("utf-8")

client = anthropic.Anthropic()
message = client.messages.create(
    model="claude-sonnet-4-5-20250514",
    max_tokens=4096,
    messages=[{
        "role": "user",
        "content": [
            {
                "type": "document",
                "source": {
                    "type": "base64",
                    "media_type": "application/pdf",
                    "data": pdf_data,
                },
            },
            {"type": "text", "text": "Grade this submission according to the rubric..."},
        ],
    }],
)
```

**Method B - Files API (for batch/repeated grading):**
```python
with open("submission.pdf", "rb") as f:
    file_upload = client.beta.files.upload(
        file=("submission.pdf", f, "application/pdf")
    )

message = client.beta.messages.create(
    model="claude-sonnet-4-5-20250514",
    max_tokens=4096,
    betas=["files-api-2025-04-14"],
    messages=[{
        "role": "user",
        "content": [
            {"type": "document", "source": {"type": "file", "file_id": file_upload.id}},
            {"type": "text", "text": "Grade this submission..."},
        ],
    }],
)
```

**Method C - URL-based** (if PDFs are hosted online, just provide the URL in the source).

**Limits:**

| Limit | Value |
|-------|-------|
| Max request size | 32 MB |
| Max pages per request | 100 |
| Token cost per page | 1,500-3,000 (text) + image tokens |
| Files API storage | 100 GB per org, 500 MB per file |

**Sources:**
- [Claude PDF Support Docs](https://platform.claude.com/docs/en/build-with-claude/pdf-support)
- [Claude Files API Docs](https://platform.claude.com/docs/en/build-with-claude/files)

---

### 2.2 Claude API - Structured Output (Guaranteed JSON)

Claude can return structured JSON with **guaranteed schema compliance**. It compiles the JSON schema into a grammar and restricts token generation during inference - the output is guaranteed to conform to your schema.

**Supported models:** Claude Opus 4.6, Claude Sonnet 4.6, Claude Sonnet 4.5, Claude Opus 4.5, Claude Haiku 4.5.

**Approach A - Pydantic with .parse() (recommended for grading):**
```python
from pydantic import BaseModel
from anthropic import Anthropic

class GradingResult(BaseModel):
    comparisons_methods_score: float
    bias_analysis_score: float
    implications_score: float
    mitigation_importance_score: float
    screenshots_score: float
    total_score: float
    feedback: str
    deductions: list[str]

client = Anthropic()
response = client.messages.parse(
    model="claude-sonnet-4-5-20250514",
    max_tokens=4096,
    response_model=GradingResult,
    messages=[{"role": "user", "content": "Grade this submission..."}]
)
# response is already a validated GradingResult object
```

**Approach B - Raw output_config.format with JSON Schema:**
```python
response = client.messages.create(
    model="claude-sonnet-4-5-20250514",
    max_tokens=4096,
    messages=[...],
    output_config={
        "format": {
            "type": "json_schema",
            "schema": {
                "type": "object",
                "properties": {
                    "total_score": {"type": "number"},
                    "feedback": {"type": "string"},
                },
                "required": ["total_score", "feedback"]
            }
        }
    }
)
import json
result = json.loads(response.content[0].text)
```

**Note:** The parameter `output_format` has moved to `output_config.format` in the latest API.

**Sources:**
- [Claude Structured Outputs Docs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
- [Hands-On Guide to Structured Output](https://towardsdatascience.com/hands-on-with-anthropics-new-structured-output-capabilities/)

---

### 2.3 Claude API - Batch Processing (50% Cost Reduction)

The Message Batches API is generally available and perfect for grading many submissions at once.

| Feature | Detail |
|---------|--------|
| Cost | 50% of standard API prices |
| Batch size | Up to 100,000 requests or 256 MB per batch |
| Processing time | Most batches complete within 1 hour |
| Result availability | 29 days after creation |

```python
batch = client.messages.batches.create(
    requests=[
        {
            "custom_id": "student-001",
            "params": {
                "model": "claude-sonnet-4-5-20250514",
                "max_tokens": 4096,
                "messages": [{"role": "user", "content": f"{rubric}\n\n{submission_text}"}],
                "output_config": {"format": {"type": "json_schema", "schema": grading_schema}}
            }
        }
        for student_id, submission_text in submissions.items()
    ]
)
```

**Sources:**
- [Claude Batch Processing Docs](https://platform.claude.com/docs/en/build-with-claude/batch-processing)
- [Message Batches API Blog Post](https://claude.com/blog/message-batches-api)

---

### 2.4 Claude API - Prompt Caching (90% Cost Reduction)

Put the rubric (stable content) first in the prompt, and the student submission (variable content) last. The rubric gets cached and reused across all submissions.

```python
messages = [
    {
        "role": "user",
        "content": [
            {
                "type": "text",
                "text": rubric_text,  # This gets cached (stable)
                "cache_control": {"type": "ephemeral"}
            },
            {
                "type": "text",
                "text": submission_text  # This varies per student
            }
        ]
    }
]
```

- Cache write: 25% premium over base input cost (one-time)
- Cache read: 90% discount on subsequent requests
- After just 2 requests with the same prefix, you break even
- TTL: 5 minutes (default), extendable to 1 hour

**Sources:**
- [Claude Prompt Caching Guide](https://www.aifreeapi.com/en/posts/claude-api-prompt-caching-guide)

---

### 2.5 Claude API - Vision (Multi-Image Support)

For cases where you extract images separately (e.g., from DOCX files), Claude supports up to 100 images per API request.

```python
def grade_with_images(text_content: str, image_paths: list[str], rubric: str) -> str:
    content = [{"type": "text", "text": f"RUBRIC:\n{rubric}\n\nSUBMISSION:\n{text_content}"}]

    for i, path in enumerate(image_paths):
        image_data = base64.standard_b64encode(Path(path).read_bytes()).decode()
        ext = Path(path).suffix.lower()
        media_types = {'.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg'}
        content.append({"type": "text", "text": f"Screenshot {i + 1}:"})
        content.append({
            "type": "image",
            "source": {"type": "base64", "media_type": media_types.get(ext, 'image/png'), "data": image_data},
        })

    content.append({"type": "text", "text": "Grade this submission according to the rubric."})
    response = client.messages.create(
        model="claude-sonnet-4-5-20250514", max_tokens=4096,
        messages=[{"role": "user", "content": content}],
    )
    return response.content[0].text
```

**Limits:** Max 8,000px per side (resized to 1,568px internally), ~(width x height)/750 tokens per image, 32 MB total request, supported formats: JPEG, PNG, GIF, WebP.

**Sources:**
- [Claude Vision Docs](https://platform.claude.com/docs/en/build-with-claude/vision)

---

### 2.6 Document Parsing Libraries Comparison (2025-2026)

#### MarkItDown (Microsoft) - PRIMARY CHOICE
- **Version:** 0.1.5 (Feb 2026)
- **Install:** `pip install markitdown`
- **Formats:** DOCX, XLSX, PPTX, PDF (text-based), HTML, XML, CSV, JSON, TXT, EPub, images, audio, ZIP, YouTube URLs
- **Strengths:** Lightweight, fast, purpose-built for LLM pipelines, MIT license, has MCP server
- **Weaknesses:** Text-based PDF only (no OCR for scanned PDFs), less sophisticated layout analysis
- **Usage:**
```python
from markitdown import MarkItDown
md = MarkItDown()
result = md.convert("submission.docx")
print(result.text_content)  # Clean markdown
```

#### PyMuPDF (fitz) - FOR IMAGE EXTRACTION
- **Install:** `pip install PyMuPDF`
- **Best for:** Extracting images from PDFs with position data, fast text extraction
- **Key feature:** `page.get_text("blocks")` returns text blocks with x0, y0, x1, y1 coordinates
- **Usage:**
```python
import fitz
doc = fitz.open("submission.pdf")
for page in doc:
    # Text with positions
    blocks = page.get_text("blocks")  # (x0, y0, x1, y1, text, block_no, block_type)
    # Images
    images = page.get_images(full=True)
    for img in images:
        xref = img[0]
        pix = fitz.Pixmap(doc, xref)
        pix.save(f"image_{xref}.png")
```

#### Marker - FOR COMPLEX PDFs
- **Version:** 1.10.2 (Jan 2026)
- **Install:** `pip install marker-pdf`
- **Strengths:** Highest accuracy for complex layouts with tables, equations, forms. 25 pages/sec on H100. Optional `--use_llm` flag.
- **Weaknesses:** Requires PyTorch, heavier dependencies
- **Formats:** PDF, image, PPTX, DOCX, XLSX, HTML, EPUB

#### Docling (IBM) - ENTERPRISE ALTERNATIVE
- **Install:** `pip install docling`
- **Strengths:** AI-powered layout analysis (DocLayNet + TableFormer), unified DoclingDocument model, supports PDF/DOCX/PPTX/XLSX/HTML/images
- **Weaknesses:** Slowest option, GPU recommended, heavier
- **Usage:**
```python
from docling.document_converter import DocumentConverter
converter = DocumentConverter()
result = converter.convert("submission.docx")
markdown = result.document.export_to_markdown()
```

#### pdfplumber - FOR TABLE EXTRACTION
- **Install:** `pip install pdfplumber`
- **Best for:** Precise table extraction as pandas DataFrames
- **Performance:** 96% recognition rate for education/survey tables

#### Comparison Matrix

| Library | PDF Text | PDF Images | Tables | DOCX | Position Info | AI-Powered | Speed | Dependencies |
|---------|----------|-----------|--------|------|---------------|-----------|-------|-------------|
| **MarkItDown** | Good | Limited | Good | Excellent | No | No | Fast | Light |
| **PyMuPDF** | Excellent | Excellent | Basic | No | Yes | No | Fast | Light |
| **Marker** | Excellent | Excellent | Good | Good | Some | Optional | Fast (GPU) | Heavy |
| **Docling** | Excellent | Excellent | Excellent | Good | Yes | Yes | Slow | Heavy |
| **pdfplumber** | Good | Basic | Excellent | No | Yes | No | Medium | Light |

**Sources:**
- [MarkItDown GitHub](https://github.com/microsoft/markitdown)
- [PyMuPDF Docs](https://pymupdf.readthedocs.io/en/latest/the-basics.html)
- [Marker GitHub](https://github.com/datalab-to/marker)
- [Docling GitHub](https://github.com/docling-project/docling)
- [pdfplumber GitHub](https://github.com/jsvine/pdfplumber)
- [Best Python PDF Extractors 2026](https://unstract.com/blog/extract-tables-from-pdf-python/)

---

### 2.7 DOCX Handling

**Recommended approach:** Convert DOCX to PDF first, then use Claude's native PDF support for a unified pipeline.

**Conversion:**
```python
# Windows/Mac with Microsoft Word installed:
from docx2pdf import convert
convert("input.docx", "output.pdf")

# Linux/servers without Word:
import subprocess
subprocess.run(['libreoffice', '--headless', '--convert-to', 'pdf', 'input.docx'])
```

**Direct DOCX extraction (when needed):**

| Library | Install | Strengths | Weaknesses |
|---------|---------|-----------|------------|
| **python-docx** | `pip install python-docx` | Full read/write, well-documented | Image extraction is clunky |
| **docx2python** | `pip install docx2python` | Clean structured output, easy table/image extraction | Read-only |

```python
from docx2python import docx2python
result = docx2python("submission.docx", image_folder="images")
body_text = result.text          # All text
tables = result.body_tables      # Tables as nested lists
images = result.images           # image_name: binary_data dict
```

---

### 2.8 Multi-LLM Support with LiteLLM

Instead of writing separate integrations for each LLM, **LiteLLM** provides a unified `completion()` interface that works with 100+ providers. Same code, just change the model name:

```python
from litellm import completion

# Claude
response = completion(model="claude-sonnet-4-5-20250514", messages=[...])

# OpenAI
response = completion(model="gpt-4o", messages=[...])

# Gemini
response = completion(model="gemini/gemini-2.0-flash", messages=[...])

# Local (Ollama)
response = completion(model="ollama/llama3", messages=[...])
```

For **provider-specific features** (Claude native PDF, Claude/OpenAI structured outputs), we'll have direct provider integrations that can be used when available.

**Sources:**
- [LiteLLM Docs](https://docs.litellm.ai/)

---

### 2.9 CLI Framework: Typer + Rich

**Typer** (v0.24.1, Feb 2026) - type-hint-based CLI by the creator of FastAPI.
**Rich** (v14.1.0) - beautiful terminal output: progress bars, tables, panels, syntax highlighting.

```python
import typer
from rich.console import Console
from rich.progress import Progress, SpinnerColumn, TextColumn, BarColumn
from rich.table import Table
from pathlib import Path

app = typer.Typer(help="AIGrader - AI-powered assignment grading tool")
console = Console()

@app.command()
def grade(
    submissions_dir: Path = typer.Argument(..., help="Directory containing student submissions"),
    rubric: Path = typer.Option("rubric.md", help="Path to rubric file"),
    output: Path = typer.Option("grades.csv", help="Output CSV file"),
    model: str = typer.Option("claude-sonnet-4-5-20250514", help="LLM model to use"),
    batch: bool = typer.Option(False, help="Use batch API for 50% cost savings"),
):
    """Grade all student submissions in a directory."""
    files = list(submissions_dir.glob("*"))

    with Progress(SpinnerColumn(), TextColumn("[progress.description]{task.description}"),
                  BarColumn(), TextColumn("[progress.percentage]{task.percentage:>3.0f}%")) as progress:
        task = progress.add_task("Grading submissions...", total=len(files))
        for f in files:
            progress.update(task, advance=1)

    table = Table(title="Grading Results")
    table.add_column("Student", style="cyan")
    table.add_column("Score", style="green")
    table.add_column("Feedback")
    console.print(table)

if __name__ == "__main__":
    app()
```

**Sources:**
- [Typer Official Site](https://typer.tiangolo.com/)
- [Rich Progress Docs](https://rich.readthedocs.io/en/stable/progress.html)

---

### 2.10 Existing Open-Source Grading Systems

**calvinyeungck/Automated_Assignment_Grading** (AIED 2025 paper):
- "A Zero-Shot LLM Framework for Automatic Assignment Grading in Higher Education"
- Uses GPT-4 with zero-shot prompting (no training data needed)
- Takes student submission + questions + optional rubric
- Matched human graders ~85% of the time
- Validates that our approach (LLM + rubric + zero-shot) works

**Sources:**
- [Automated Assignment Grading GitHub](https://github.com/calvinyeungck/Automated_Assignment_Grading)
- [Paper on ArXiv](https://arxiv.org/abs/2501.14305)

---

### 2.11 Handling Large Documents

**Token limits (2026):**

| Model | Standard Context | Extended Context |
|-------|-----------------|-----------------|
| Claude Sonnet 4.5/4.6 | 200K tokens | 1M tokens (Tier 4) |
| Claude Opus 4.5/4.6 | 200K tokens | N/A |
| GPT-4o | 128K tokens | N/A |

Most student submissions will be well under these limits. For edge cases:

1. **Chunk with synthesis** - split at section boundaries, grade each section, synthesize final grade
2. **Prompt caching** - put rubric first (cached), submission last (variable). 90% cost savings after 2 requests.

---

### 2.12 Cost Estimates

| Scenario | Model | Cost per Submission | 30 Students | With Batch API |
|----------|-------|-------------------|-------------|---------------|
| Text only | Claude Sonnet 4.5 | ~$0.02-0.05 | ~$0.60-1.50 | ~$0.30-0.75 |
| Text + images | Claude Sonnet 4.5 | ~$0.05-0.10 | ~$1.50-3.00 | ~$0.75-1.50 |
| Text only | GPT-4o | ~$0.02-0.05 | ~$0.60-1.50 | N/A |
| Text + images | GPT-4o | ~$0.05-0.15 | ~$1.50-4.50 | N/A |

With prompt caching (rubric cached): additional 90% savings on the rubric portion of input tokens.

---

## 3. Architecture

```
                         +------------------+
                         |    CLI (Typer)    |
                         |  grade command    |
                         +--------+---------+
                                  |
                    +-------------+-------------+
                    |                           |
              Single Mode               Batch Mode
                    |                           |
                    v                           v
          +-----------------+        +-------------------+
          | Document Loader |        | Batch Processor   |
          | (per file)      |        | (parallel/batch)  |
          +-----------------+        +-------------------+
                    |                           |
                    v                           v
          +-----------------+
          | Document Parser |  <-- Converts any file to structured content
          | (multi-format)  |      (markdown text + extracted images)
          +-----------------+
                    |
                    v
          +-----------------+
          | Grading Engine  |  <-- Combines: rubric + parsed content + prompt
          +-----------------+
                    |
                    v
          +-----------------+
          | LLM Provider    |  <-- Pluggable: Claude, OpenAI, Gemini, local, etc.
          | (abstraction)   |
          +-----------------+
                    |
                    v
          +-----------------+
          | Output Handler  |  <-- Structured results: JSON, CSV, console table
          +-----------------+
```

### Multi-Stage Document Processing Pipeline

```
Input File
    |
    v
[Format Detection] (file extension / mime type)
    |
    +-- PDF ---------> Claude? --> Send PDF natively (best quality)
    |                  Other?  --> MarkItDown (text) + PyMuPDF (images)
    |
    +-- DOCX --------> MarkItDown (text + tables) + docx2python (images)
    |
    +-- PPTX --------> MarkItDown (text + tables)
    |
    +-- Images ------> Send directly to LLM vision API
    |
    +-- Text/HTML ---> MarkItDown (convert to markdown)
    |
    v
[ParsedDocument]
    - markdown_text: str
    - images: list[ExtractedImage]  (base64 + page + position)
    - tables: list[ExtractedTable]  (structured data)
    - metadata: dict (filename, pages, format)
```

---

## 4. Project Structure

```
AIGrader/
├── pyproject.toml              # Project config, dependencies
├── .env                        # API keys (gitignored)
├── .env.example                # Template for API keys
├── CLAUDE.md                   # Existing grading instructions
├── PLAN.md                     # This file
├── README.md
├── rubrics/                    # Rubric files (markdown)
│   └── bias_exercise.md        # Example rubric
├── submissions/                # Student submissions (gitignored)
├── output/                     # Grading results (gitignored)
└── aigrader/
    ├── __init__.py
    ├── cli.py                  # Typer CLI app (main entry point)
    ├── config.py               # Settings, env vars, defaults
    ├── models.py               # Pydantic models
    ├── parser/
    │   ├── __init__.py
    │   ├── base.py             # BaseParser abstract class
    │   ├── markitdown.py       # MarkItDown parser (primary)
    │   ├── pymupdf.py          # PyMuPDF parser (image extraction)
    │   └── loader.py           # Auto-detect format, pick parser
    ├── llm/
    │   ├── __init__.py
    │   ├── base.py             # BaseLLMProvider abstract class
    │   ├── claude.py           # Claude provider (native PDF, structured output)
    │   ├── openai_provider.py  # OpenAI provider (vision, structured output)
    │   ├── litellm_provider.py # LiteLLM universal provider
    │   └── factory.py          # Provider factory
    ├── grader.py               # Core grading engine
    └── output.py               # Format results: console, CSV, JSON
```

---

## 5. Pydantic Models

```python
class ExtractedImage(BaseModel):
    data: str              # base64-encoded image
    media_type: str        # image/png, image/jpeg
    page: int | None       # page number (for PDFs)
    caption: str | None    # caption if detected

class ParsedDocument(BaseModel):
    text: str              # markdown text
    images: list[ExtractedImage]
    metadata: dict         # filename, pages, format, etc.
    raw_bytes: bytes | None  # original file bytes (for native PDF sending)

class RubricSection(BaseModel):
    name: str              # e.g., "Comparisons & Methods"
    max_score: float       # e.g., 2.0
    description: str       # criteria text

class RubricConfig(BaseModel):
    title: str
    total_points: float
    sections: list[RubricSection]
    guidelines: str        # general grading guidelines
    output_format: str     # expected output format

class SectionGrade(BaseModel):
    section: str
    score: float
    max_score: float
    feedback: str

class GradingResult(BaseModel):
    student_name: str
    sections: list[SectionGrade]
    total_score: float
    summary_feedback: str
    deductions: list[str]
```

---

## 6. Implementation Phases

### Phase 1: Project Setup
- Initialize pyproject.toml with dependencies
- Create .env.example, update .gitignore
- Create folder structure

### Phase 2: Pydantic Models
- Define all models in `aigrader/models.py`

### Phase 3: Document Parser
- BaseParser abstract class
- MarkItDown parser (primary - all formats to markdown)
- PyMuPDF parser (image extraction from PDFs)
- DocumentLoader (auto-detect format, pick parser, combine text + images)

### Phase 4: LLM Provider Abstraction
- BaseLLMProvider abstract class
- ClaudeProvider (native PDF, structured output, prompt caching, vision)
- OpenAIProvider (GPT-4o vision, structured output)
- LiteLLMProvider (universal fallback for any model)
- ProviderFactory (model name -> correct provider)

### Phase 5: Grading Engine
- Load rubric, parse submission, build prompt, call LLM, return structured result

### Phase 6: CLI Interface
- `aigrader grade <file> --rubric <rubric> --model <model>`
- `aigrader grade-batch <dir> --rubric <rubric> --output grades.csv`
- `aigrader models` (list supported models)
- Rich progress bars, result tables, CSV/JSON export

### Phase 7: Extract Rubric
- Move current CLAUDE.md rubric into `rubrics/bias_exercise.md`
- Define simple markdown rubric format anyone can write

---

## 7. CLI Usage Examples

```bash
# Grade a single PDF submission
aigrader grade submission.pdf --rubric rubrics/bias_exercise.md --model claude-sonnet-4-5-20250514

# Grade a DOCX submission with GPT-4o
aigrader grade submission.docx --rubric rubrics/bias_exercise.md --model gpt-4o

# Batch grade all submissions in a folder
aigrader grade-batch ./submissions/ --rubric rubrics/bias_exercise.md --output grades.csv

# Use batch API for 50% cost savings (Claude only)
aigrader grade-batch ./submissions/ --rubric rubrics/bias_exercise.md --batch --model claude-sonnet-4-5-20250514

# Use a local model via Ollama
aigrader grade submission.pdf --rubric rubrics/bias_exercise.md --model ollama/llama3

# List all supported models
aigrader models
```

---

## 8. Dependencies

```toml
[project]
name = "aigrader"
version = "0.1.0"
requires-python = ">=3.10"
dependencies = [
    # CLI
    "typer>=0.12.0",
    "rich>=13.0.0",

    # Data validation
    "pydantic>=2.0.0",
    "python-dotenv>=1.0.0",

    # Document parsing
    "markitdown>=0.1.5",
    "PyMuPDF>=1.24.0",

    # LLM providers
    "anthropic>=0.40.0",
    "openai>=1.50.0",
    "litellm>=1.50.0",
]

[project.optional-dependencies]
docx = ["docx2python>=2.0.0"]
tables = ["pdfplumber>=0.11.0"]
advanced = ["marker-pdf>=1.10.0", "docling>=2.0.0"]

[project.scripts]
aigrader = "aigrader.cli:app"
```

---

## 9. Key Design Decisions

1. **MarkItDown as primary parser** - lightweight, handles most formats, produces clean markdown
2. **PyMuPDF for image extraction** - needed because MarkItDown doesn't extract images as base64
3. **LiteLLM for universal LLM support** - one interface for all providers, with direct SDKs for advanced features
4. **Pydantic for everything** - rubric config, grading results, LLM output schema validation
5. **Markdown rubric files** - easy for instructors to write and version control
6. **Claude-optimized path** - when using Claude, send PDFs natively (skip parsing) for best results
7. **Multi-stage parsing** - use different libraries for different strengths (MarkItDown for text, PyMuPDF for images, pdfplumber for tables)

---

## 10. Verification Plan

1. Parse the existing `exercise bias.pdf` - verify text + images extracted correctly
2. Grade a known submission against the bias exercise rubric - verify scores match expected
3. Run `aigrader grade "exercise bias.pdf" --rubric rubrics/bias_exercise.md` - verify end-to-end
4. Grade same submission with Claude and OpenAI - compare results
5. Batch grade 3+ submissions - verify CSV output and progress display
