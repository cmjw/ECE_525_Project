# ECE 425/525 Project: Multimodal Medical Attention Visualizer

Tatiana Rastoskueva, Kaycee Ridenhour, Charlotte White

This project uses Microsoft's pretrained [BiomedCLIP architecture](https://huggingface.co/microsoft/BiomedCLIP-PubMedBERT_256-vit_base_patch16_224) [1], a multimodal medical transformer model, with a custom fusion head for cross attention between vision transformer and text transformer model. We trained this fusion head for two medical domains: chest X-rays (Open-i dataset [2]) and skin lesions (PAD-UFES-20 dataset [3]). The application takes an input of a medical image and associated free-response text. The image and text are ran on the model, and an attention mask is built from the patches and padding. The fusion head is run, and the final scores are filtered to the given domain (chest X-ray vs. skin lesion). The app displays the scores and attention from the last layer averaged over all heads, which is rendered as a heatmap overlay on the image. The user can modify inputs, mask the image to remove tokens from the fusion head, inspect the associated code, and work through a learning module and quiz on related technical background.

The backend was developed using Python, and the frontend was developed using FastAPI and React. The app has been tested on Windows x64 only and WSL, not on MacOS or Linux.

## Application Preview

![Multimodal Medical Attention Visualizer interface](docs/readme-screenshot.png)

## Dependencies and Installation

### Dependencies

- Python 3.12+
- Node.js version 18+

### How to Run via Script

We recommend running manually via the steps below, but we have also created a script to run the application from the command line. It will open another command window for the backend setup, and automatically launch the application in the browser.

#### Windows

1. Clone this repository

2. Run the script:
```
.\run.bat
```

3. Interact with the web app, hosted at http://localhost:5173.

#### Unix

1. Clone this repository

2. Run the script:

Disclaimer: we have tested this on WSL (Windows Subsystem for Linux), but not MacOS or a Linux host.

```
bash .\run.sh
```

3. Interact with the web app, hosted at http://localhost:5173.

### How to Run Manually

1. Clone this repository

2. Run backend:
```
cd backend 
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m uvicorn app:app --port 8000
```

3. Run frontend:
```
cd frontend
npm install && npm run dev
```

4. Interact with the web app, hosted at http://localhost:5173.

## References

- [1] Zhang, S., Xu, Y., Usuyama, N., Xu, H., Bagga, J., Tinn, R., Preston, S., Rao, R., Wei, M., Valluri, N., Wong, C., Tupini, A., Wang, Y., Mazzola, M., Shukla, S., Liden, L., Gao, J., Crabtree, A., Piening, B., … Poon, H. (2025). BiomedCLIP: A multimodal biomedical foundation model pretrained from fifteen million scientific image-text pairs (arXiv:2303.00915). arXiv. https://doi.org/10.48550/arXiv.2303.00915
- [2] D. Demner-Fushman, M. D. Kohli, M. B. Rosenman, S. E. Shooshan,
L. Rodriguez, S. Antani et al. Preparing a collection of radiology exam-
inations for distribution and retrieval. Journal of the American Medical
Informatics Association, 23(2):304–310, 2016.
- [3] A. G. Pacheco, G. R. Lima, A. S. Salomão, B. Krohling, I. P. Biral, G. G.
de Angelo et al. PAD-UFES-20: A skin lesion dataset composed of pa-
tient data and clinical images collected from smartphones. Data in Brief,
32:106221, Aug. 2020. https://doi.org/10.1016/j.dib.2020.106221