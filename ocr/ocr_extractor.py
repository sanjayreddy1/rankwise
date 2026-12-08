import io
import json
import os
import sys
from pathlib import Path

OCR_ROOT = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(OCR_ROOT, "models")
USER_NET_DIR = os.path.join(OCR_ROOT, "user_network")

os.environ["EASYOCR_MODULE_PATH"] = OCR_ROOT
os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(USER_NET_DIR, exist_ok=True)

EASYOCR_DIR = os.path.join(OCR_ROOT, "EasyOCR")
if EASYOCR_DIR not in sys.path:
    sys.path.insert(0, EASYOCR_DIR)


_reader = None


def get_reader():
    global _reader
    if _reader is None:
        import easyocr

        has_models = os.path.exists(os.path.join(MODELS_DIR, "craft_mlt_25k.pth")) and os.path.exists(
            os.path.join(MODELS_DIR, "english_g2.pth")
        )
        _reader = easyocr.Reader(
            ["en"],
            gpu=False,
            model_storage_directory=MODELS_DIR,
            user_network_directory=USER_NET_DIR,
            download_enabled=not has_models,
            verbose=False,
        )
    return _reader


def extract_image_text(image_input) -> str:
    reader = get_reader()
    results = reader.readtext(image_input, detail=0, paragraph=True)
    if not results:
        results = reader.readtext(image_input, detail=0, paragraph=False)
    lines = [str(line).strip() for line in results if str(line).strip()]
    return "\n".join(lines)


def extract_pdf_text(file_path: str) -> tuple[str, str]:
    import numpy as np
    from PIL import Image
    from pypdf import PdfReader

    pdf = PdfReader(file_path)
    text_chunks: list[str] = []
    ocr_chunks: list[str] = []

    for page in pdf.pages:
        page_text = (page.extract_text() or "").strip()
        if page_text:
            text_chunks.append(page_text)

        # If page text is sparse, run EasyOCR on embedded images in the PDF page
        if len(page_text) < 120 and getattr(page, "images", None):
            for img_file in page.images:
                try:
                    pil_img = Image.open(io.BytesIO(img_file.data)).convert("RGB")
                    # Skip tiny icons/bullets
                    if pil_img.width < 60 or pil_img.height < 25:
                        continue
                    img_np = np.array(pil_img)
                    extracted = extract_image_text(img_np)
                    if extracted:
                        ocr_chunks.append(extracted)
                except Exception:
                    continue

    native_text = "\n\n".join(text_chunks).strip()
    ocr_text = "\n\n".join(ocr_chunks).strip()

    if ocr_text and len(ocr_text) > len(native_text):
        combined = f"{native_text}\n\n{ocr_text}".strip() if native_text else ocr_text
        return combined, "pypdf+easyocr"
    if native_text:
        return native_text, "pypdf"
    if ocr_text:
        return ocr_text, "easyocr"
    return "", "none"


def main() -> int:
    if len(sys.argv) < 2:
        print(json.dumps({"ok": False, "error": "Missing file path argument"}))
        return 1

    file_path = sys.argv[1]
    if not os.path.exists(file_path):
        print(json.dumps({"ok": False, "error": f"File not found: {file_path}"}))
        return 1

    ext = Path(file_path).suffix.lower()
    try:
        if ext == ".pdf":
            text, method = extract_pdf_text(file_path)
        elif ext in {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff"}:
            text = extract_image_text(file_path)
            method = "easyocr"
        else:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read().strip()
            method = "text"

        print(json.dumps({"ok": bool(text), "text": text, "method": method}))
        return 0
    except Exception as e:
        print(json.dumps({"ok": False, "error": f"{type(e).__name__}: {e}"}))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
