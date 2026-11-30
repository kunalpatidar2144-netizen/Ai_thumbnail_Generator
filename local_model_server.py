import base64
import io
import json
import logging
import os
import re
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from PIL import Image, ImageOps

MODEL_ID = "segmind/tiny-sd"
MODEL_REVISION = "cad0bd7495fa6c4bcca01b19a723dc91627fe84f"
MAX_REQUEST_BYTES = 20 * 1024 * 1024
pipeline = None
generation_lock = threading.Lock()

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")


def load_pipeline():
    global pipeline
    if pipeline is None:
        logging.info("Loading local image model. First run downloads the model files.")
        import torch
        from diffusers import StableDiffusionImg2ImgPipeline

        torch.set_num_threads(max(1, min(8, (os.cpu_count() or 2) - 2)))
        pipeline = StableDiffusionImg2ImgPipeline.from_pretrained(
            MODEL_ID,
            revision=MODEL_REVISION,
            torch_dtype=torch.float32,
        )
        pipeline.to("cpu")
        pipeline.enable_attention_slicing()
        logging.info("Local image model is ready.")
    return pipeline


def response_json(handler, status, payload):
    body = json.dumps(payload).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)


class LocalModelHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/health":
            response_json(self, 200, {"ok": True, "modelLoaded": pipeline is not None})
            return
        response_json(self, 404, {"error": "Not found"})

    def do_POST(self):
        if self.path != "/api/generate":
            response_json(self, 404, {"error": "Not found"})
            return

        try:
            content_length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            response_json(self, 400, {"error": "Invalid request size"})
            return
        if content_length <= 0 or content_length > MAX_REQUEST_BYTES:
            response_json(self, 413, {"error": "Image request is empty or too large"})
            return

        try:
            payload = json.loads(self.rfile.read(content_length))
        except (json.JSONDecodeError, UnicodeDecodeError):
            response_json(self, 400, {"error": "Invalid JSON request"})
            return
        if not isinstance(payload, dict):
            response_json(self, 400, {"error": "Invalid thumbnail request"})
            return

        image_data_url = payload.get("image")
        choices = payload.get("userChoices")
        aspect_ratio = payload.get("aspectRatio")
        if not isinstance(image_data_url, str) or not image_data_url.startswith("data:image/"):
            response_json(self, 400, {"error": "Upload a valid image first"})
            return
        if not isinstance(choices, dict) or any(
            not isinstance(choices.get(field), str) or not choices[field].strip()
            for field in ("videoType", "styleMood", "photoPlacement", "prompt")
        ):
            response_json(self, 400, {"error": "Complete all thumbnail options first"})
            return
        if len(choices["prompt"]) > 1000:
            response_json(self, 400, {"error": "Thumbnail description must be 1000 characters or fewer"})
            return
        if aspect_ratio not in ("16:9", "9:16"):
            response_json(self, 400, {"error": "Choose a supported aspect ratio"})
            return

        try:
            header, encoded_image = image_data_url.split(",", 1)
            if not re.search(r";base64$", header):
                raise ValueError("Image must be base64 encoded")
            image_bytes = base64.b64decode(encoded_image, validate=True)
            with Image.open(io.BytesIO(image_bytes)) as source:
                source.load()
                image = source.convert("RGB")
        except (ValueError, OSError) as error:
            response_json(self, 400, {"error": f"Could not read uploaded image: {error}"})
            return

        width, height = (512, 288) if aspect_ratio == "16:9" else (288, 512)
        image = ImageOps.fit(image, (width, height), method=Image.Resampling.LANCZOS)
        prompt = (
            f"YouTube thumbnail, {choices['videoType']} video, {choices['styleMood']} visual style. "
            f"Use the person from the reference photo as the main subject on the {choices['photoPlacement']} side. "
            f"{choices['prompt']}. Vibrant colors, cinematic lighting, high contrast, clean background, "
            "bold short readable title text, professional composition."
        )
        negative_prompt = (
            "blurry, low quality, distorted face, extra fingers, cropped head, watermark, "
            "illegible text, duplicated subject"
        )

        try:
            with generation_lock:
                model = load_pipeline()
                result = model(
                    prompt=prompt,
                    negative_prompt=negative_prompt,
                    image=image,
                    strength=0.55,
                    num_inference_steps=12,
                    guidance_scale=7.0,
                ).images[0]

            output_size = (1280, 720) if aspect_ratio == "16:9" else (720, 1280)
            result = ImageOps.fit(result.convert("RGB"), output_size, method=Image.Resampling.LANCZOS)
            output = io.BytesIO()
            result.save(output, format="JPEG", quality=90, optimize=True)
            encoded_output = base64.b64encode(output.getvalue()).decode("ascii")
            response_json(self, 200, {"image": f"data:image/jpeg;base64,{encoded_output}"})
        except Exception as error:
            logging.exception("Local image generation failed")
            response_json(self, 500, {"error": f"Local image generation failed: {error}"})

    def log_message(self, format_string, *args):
        logging.info("%s - %s", self.address_string(), format_string % args)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8000), LocalModelHandler)
    logging.info("Local image model server listening on http://127.0.0.1:8000")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        logging.info("Stopping local image model server.")
    finally:
        server.server_close()
