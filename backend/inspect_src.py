# Source of each pipeline stage, for the "Inspect code" page.

import ast
import json
import textwrap
from pathlib import Path

HERE = Path(__file__).parent

# (id, title, what it does, file, function or Class.method)
STAGES = [
    ("load", "Pretrained encoders", "Loads BiomedCLIP from Microsoft. Both encoders remain frozen, their weights are unchanged.",
     "features.py", "Extractor.__init__"),
    ("image", "Image encoder", "Pads the image to a square, resizes it, and turns it into 197 tokens (1 class token and 14 x 14 patches), each 768 numbers long.",
     "features.py", "Extractor.image_tokens"),
    ("text", "Text encoder", "Cleans the indication text and turns it into 64 word-piece tokens, each 768 numbers long.",
     "features.py", "Extractor.text_tokens"),
    ("arch", "Fusion head: layout", "The custom trained fusion head. Reduces both token sets to 256 numbers, adds a modality tag and a [fusion CLS] token, and stacks the attention layers.",
     "fusion.py", "FusionClassifier.__init__"),
    ("fusion", "Fusion head: forward pass", "Joins the [fusion CLS], image and text tokens into one sequence, hides masked tokens, runs the layers, and scores each label from [fusion CLS].",
     "fusion.py", "FusionClassifier.forward"),
    ("layer", "One attention layer", "Every token looks at every unmasked token. The attention weights it returns are what the heatmaps show.",
     "fusion.py", "FusionLayer.forward"),
    ("data", "Training data for two domains", "One table is used for both domains. A mask records which labels belong to each row, so a skin photo is never scored on chest labels.",
     "NB", ("# One table for both domains", None, None)),
    ("train", "Training: masked loss", "Weights rare findings higher, randomly hides the image or the text, and counts only the labels of each row's own domain in the loss.",
     "NB", ("# Train", "pos = (Y[tr]", "total += loss.item()")),
    ("readout", "Attention readout", "Applies the masks, runs the model, and turns the last layer's attention into the overall map and one map per word.",
     "service.py", "RealService.predict"),
]

def _cut(path, dotted):
    src = (HERE / path).read_text(encoding="utf-8")
    tree, parts = ast.parse(src), dotted.split(".")
    node, body = None, tree.body
    for p in parts:
        node = next((n for n in body if isinstance(n, (ast.FunctionDef, ast.ClassDef)) and n.name == p), None)
        if node is None:
            return None
        body = node.body
    start = min([node.lineno] + [d.lineno for d in node.decorator_list])
    lines = src.splitlines()
    return start, "\n".join(lines[start - 1:node.end_lineno])

NOTEBOOK = HERE.parent / "multidomain_fusion.ipynb"   # training code

def _cut_nb(marker, first, last):
    """One notebook code cell chosen by its first line; optionally trimmed from the line holding `first` to the one holding `last`."""
    if not NOTEBOOK.exists():
        return "skip"
    for cell in json.loads(NOTEBOOK.read_text(encoding="utf-8"))["cells"]:
        src = "".join(cell["source"])
        if cell["cell_type"] == "code" and src.lstrip().startswith(marker):
            lines = src.splitlines()
            a = next((i for i, l in enumerate(lines) if first and first in l), 0)
            b = next((i for i, l in enumerate(lines) if last and last in l and i >= a), len(lines) - 1)
            return a + 1, "\n".join(lines[a:b + 1])
    return None

def stages():
    out = []
    for sid, title, what, path, name in STAGES:
        if path == "NB":
            found = _cut_nb(*name)
            if found == "skip":
                continue   
            path, name = "multidomain_fusion.ipynb", "training cell"
        else:
            found = _cut(path, name)
        out.append({"id": sid, "title": title, "what": what, "file": path, "name": name,
                    "line": found[0] if found else None,
                    "code": textwrap.dedent(found[1]) if found else f"# {name} not found in {path}"})
    return out