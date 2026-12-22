import json
import os
import threading

import torch
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
from IndicTransToolkit.processor import IndicProcessor

EN_INDIC = "ai4bharat/indictrans2-en-indic-1B"
INDIC_EN = "ai4bharat/indictrans2-indic-en-1B"
KEY = os.environ.get("ARC_KEY", "")  # optional shared secret
CACHE_FILE = os.path.join(os.path.dirname(__file__), "translations_cache.json")
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
DTYPE = torch.float16 if DEVICE == "cuda" else torch.float32

# Front-end language code -> FLORES code used by IndicTrans2
FLORES = {
    "as": "asm_Beng", "bn": "ben_Beng", "brx": "brx_Deva", "doi": "doi_Deva",
    "gu": "guj_Gujr", "hi": "hin_Deva", "kn": "kan_Knda", "ks": "kas_Arab",
    "kok": "gom_Deva", "mai": "mai_Deva", "ml": "mal_Mlym", "mni": "mni_Mtei",
    "mr": "mar_Deva", "ne": "npi_Deva", "or": "ory_Orya", "pa": "pan_Guru",
    "sa": "san_Deva", "sat": "sat_Olck", "sd": "snd_Arab", "ta": "tam_Taml",
    "te": "tel_Telu", "ur": "urd_Arab",
}

state = {"ready": False, "error": None}
cache = json.load(open(CACHE_FILE, encoding="utf-8")) if os.path.exists(CACHE_FILE) else {}
lock = threading.Lock()
ip = IndicProcessor(inference=True)
models = {}


def load_one(name):
    tok = AutoTokenizer.from_pretrained(name, trust_remote_code=True)
    mod = AutoModelForSeq2SeqLM.from_pretrained(
        name, trust_remote_code=True, torch_dtype=DTYPE
    ).to(DEVICE).eval()
    return tok, mod


def load_models():
    try:
        models["en_indic"] = load_one(EN_INDIC)
        models["indic_en"] = load_one(INDIC_EN)
        state["ready"] = True
    except Exception as e:  # reported through /health
        state["error"] = str(e)


threading.Thread(target=load_models, daemon=True).start()


def run(which, texts, src, tgt):
    try:
        tok, mod = models[which]
        out = []
        for i in range(0, len(texts), 16):
            batch = ip.preprocess_batch(texts[i:i + 16], src_lang=src, tgt_lang=tgt)
            inputs = tok(batch, truncation=True, padding="longest",
                         return_tensors="pt", return_attention_mask=True).to(DEVICE)
            with torch.inference_mode():
                gen = mod.generate(**inputs, use_cache=True, min_length=0,
                                   max_length=256, num_beams=5, num_return_sequences=1)
            dec = tok.batch_decode(gen, skip_special_tokens=True,
                                   clean_up_tokenization_spaces=True)
            out += ip.postprocess_batch(dec, lang=tgt)
        return out
    except Exception as e:
        raise RuntimeError(f"Translation failed: {type(e).__name__}: {e}") from e


app = FastAPI()
# Wide open for development. Restrict allow_origins before sharing a URL.
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])


def check(x_key, lang):
    if KEY and x_key != KEY:
        raise HTTPException(401, "bad key")
    if lang not in FLORES:
        raise HTTPException(400, "unknown language code")
    if not state["ready"]:
        raise HTTPException(503, state["error"] or "models still loading")


class TranslateReq(BaseModel):
    lang: str
    texts: dict[str, str]


class EnglishReq(BaseModel):
    lang: str
    text: str


@app.get("/health")
def health():
    return state


@app.post("/translate")
def translate_all(r: TranslateReq, x_key: str = Header(default="")):
    check(x_key, r.lang)
    try:
        with lock:
            done = cache.setdefault(r.lang, {})
            todo = [k for k in r.texts if k not in done]
            if todo:
                res = run("en_indic", [r.texts[k] for k in todo], "eng_Latn", FLORES[r.lang])
                done.update(dict(zip(todo, res)))
                with open(CACHE_FILE, "w", encoding="utf-8") as f:
                    json.dump(cache, f, ensure_ascii=False, indent=1)
            return {k: done[k] for k in r.texts}
    except Exception as e:
        raise HTTPException(500, str(e))


@app.post("/to_english")
def to_english(r: EnglishReq, x_key: str = Header(default="")):
    check(x_key, r.lang)
    try:
        with lock:
            return {"english": run("indic_en", [r.text], FLORES[r.lang], "eng_Latn")[0]}
    except Exception as e:
        raise HTTPException(500, str(e))
