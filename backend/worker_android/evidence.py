"""Image bytes live in the runner; only hashes/dimensions enter Celery results."""
import hashlib
import io

import imagehash
from PIL import Image

MAX_IMAGE = 2 * 1024 * 1024
Image.MAX_IMAGE_PIXELS = 4_000_000


def hash_image(data, expected_sha):
    if len(data) > MAX_IMAGE or hashlib.sha256(data).hexdigest() != expected_sha:
        raise ValueError("invalid_image")
    with Image.open(io.BytesIO(data)) as im:
        if im.format != "PNG" or im.width * im.height > 4_000_000:
            raise ValueError("invalid_image")
        return str(imagehash.phash(im.convert("RGB"), hash_size=8)), list(im.size)
