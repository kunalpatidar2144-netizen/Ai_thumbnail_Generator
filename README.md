# AI Thumbnail Generator

Generate six YouTube thumbnails (three landscape and three portrait) using a model running locally on your PC. Your uploaded photo stays on your computer.

## Installation

```bash
npm install
```

## Configuration

The app uses the open `segmind/tiny-sd` model on CPU. It does not need an API key, Supabase project, Google sign-in, or paid image-generation service. The model weights are downloaded from Hugging Face the first time you generate an image and then run locally. The model is licensed under [CreativeML Open RAIL-M](https://huggingface.co/segmind/tiny-sd).

This setup requires Python 3.14, about 16 GB of RAM, several GB of free storage, and patience: this PC's CPU may take several minutes per image, and the six images are generated sequentially. Results appear in the app as each one finishes. Generated output is upscaled from 512-pixel model output, so quality may be lower than a hosted image model.

## Running

Install Node.js and Python 3.14, then install the project and local model dependencies:

```bash
npm install
```

In PowerShell, run this once to create the Python environment and install CPU-only PyTorch and the image model libraries:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\setup-local-model.ps1
```

Start the app and local model server together:

```bash
npm run dev
```

Open the URL printed by Vite, usually http://localhost:5173. The first image request downloads the model files; later generations use the local copy.

## Build

```bash
npm run build
```
