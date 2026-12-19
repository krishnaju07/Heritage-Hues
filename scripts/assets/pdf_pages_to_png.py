# Extract the full-page images of the lookbook PDF as PNGs (stdlib + pypdf only).
# Usage: python -I scripts/assets/pdf_pages_to_png.py "<lookbook.pdf>" <outDir>
import sys, os, zlib, struct
from pypdf import PdfReader
src, out = sys.argv[1], sys.argv[2]
def chunk(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
r = PdfReader(src)
for i, page in enumerate(r.pages, 1):
    res = page.get("/Resources")
    xo = res.get_object().get("/XObject") if res else None
    if not xo: continue
    for name, ref in xo.get_object().items():
        obj = ref.get_object()
        if obj.get("/Subtype") != "/Image": continue
        w, h = int(obj["/Width"]), int(obj["/Height"])
        cs = obj.get("/ColorSpace")
        n = 3
        try:
            if isinstance(cs, list) or hasattr(cs, "__getitem__"):
                n = int(cs[1].get_object().get("/N", 3))
        except Exception: pass
        parms = obj.get("/DecodeParms") or {}
        if isinstance(parms, list): parms = parms[0] or {}
        pred = int(parms.get("/Predictor", 1)) if parms else 1
        raw = zlib.decompress(obj._data)
        stride = w * n
        if pred >= 10:
            body = raw  # already has a PNG filter byte per row
        else:
            body = b"".join(b"\x00" + raw[y*stride:(y+1)*stride] for y in range(h))
        color_type = {1: 0, 3: 2, 4: 6}[n]
        png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, color_type, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(body, 6)) + chunk(b"IEND", b"")
        fn = os.path.join(out, f"page{i:02d}.png")
        open(fn, "wb").write(png)
        print(f"page {i}: {w}x{h} n={n} predictor={pred} raw={len(raw)} -> {os.path.basename(fn)}")
