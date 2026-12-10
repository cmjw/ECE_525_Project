import json, sys

CXR = {  
    "cxr-1": ("Pre-op screening", "Routine pre-operative screening. No cough, fever or chest pain."),
    "cxr-2": ("Post-op dyspnea",  "Shortness of breath and cough two days after abdominal surgery."),
    "cxr-3": ("Chest pain, edema", "Chest pain and leg swelling. History of hypertension."),
    "cxr-4": ("Positive PPD",     "Positive PPD skin test. Evaluate for prior tuberculosis exposure."),
    "cxr-5": ("Cough, low O2",    "Cough and low oxygen saturation. Rule out pneumonia."),
    "cxr-6": ("Cancer staging",   "Throat cancer. Evaluate for lung metastases."),
}

path = sys.argv[1]
raw = open(path, encoding="utf-8-sig").read()
m = json.loads(raw)
tid = {i["id"]: i["text"] for i in m["images"]}
for t in m["texts"]:
    for img, (label, text) in CXR.items():
        if t["id"] == tid.get(img):
            t["label"], t["text"] = label, text
json.dump(m, open(path, "w", encoding="utf-8"), indent=2, ensure_ascii=False)
for i in m["images"]:
    t = next(t for t in m["texts"] if t["id"] == i["text"])
    print(f'{i["id"]:8} {i["title"]:24} -> {t["text"]}')