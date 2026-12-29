"""Trains the ear of the Cão: a small network that tells what a question is about. It never writes a sentence.

    python training/train.py          learns, and grades itself with practice.json, to choose the settings
    python training/train.py --final  learns with every phrase, opens the exam and writes public/models/dog.*

It is the next step of the ear of Pino, from github.com/guifami/take-apart-ai-web: three languages, more subjects,
groups of three and four letters, a hidden layer, and the right to say that it does not know.
"""

import json
import random
import re
import sys
import time
import unicodedata
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from torch import nn

from phrases import phrases

ROOT = Path(__file__).resolve().parent.parent
BUCKETS, WIDTH, HIDDEN = 8192, 48, 96
STEPS, SURE = 2_600, 0.22
FINAL = "--final" in sys.argv
torch.manual_seed(5)
random.seed(5)
torch.set_num_threads(4)


def features(text: str) -> list[int]:
    """Words, pairs of words, and groups of letters, which survive typos. `src/app/domain/ear.ts` does the same."""
    letters = "".join(c for c in unicodedata.normalize("NFD", text.lower()) if not unicodedata.combining(c))
    words = re.findall(r"[a-z0-9]+", letters)
    pieces = [f"w:{w}" for w in words] + [f"p:{a} {b}" for a, b in zip(words, words[1:])]
    for word in words:
        framed = f"<{word}>"
        for size in (3, 4):
            pieces += [framed[i : i + size] for i in range(len(framed) - size + 1)]
    return [fnv(piece) % BUCKETS for piece in pieces] or [0]


def fnv(text: str) -> int:
    value = 0x811C9DC5
    for byte in text.encode():
        value = ((value ^ byte) * 0x01000193) & 0xFFFFFFFF
    return value


def typo(text: str) -> str:
    """People type in a hurry: a letter goes missing, or two swap places."""
    if len(text) < 8 or random.random() > 0.25:
        return text
    at = random.randrange(1, len(text) - 2)
    return text[:at] + (text[at + 1 :] if random.random() < 0.5 else text[at + 1] + text[at] + text[at + 2 :])


def renamed(text: str) -> str:
    """"He" and "Guilherme" are the same person here, and people ask with a little ceremony."""
    if random.random() < 0.3:
        text = re.sub(r"\bele\b", random.choice(["o Guilherme", "o Gui", "Guilherme"]), text, count=1)
        text = re.sub(r"\bdele\b", "do Guilherme", text, count=1)
        text = re.sub(r"\b(he|him)\b", "Guilherme", text, count=1)
        text = re.sub(r"\bhis\b", "Guilherme's", text, count=1)
        if re.match(r"(trabaj|toca|tiene|habla|es |está|fue|usa|sabe|hizo)", text):
            text = random.choice([f"Guilherme {text}", f"{text} Guilherme"])
    if random.random() < 0.15:
        text = random.choice(["me diz ", "queria saber ", "cão, ", "então ", "please tell me ", "so ", "hey, ", "do you know ", "dime ", "quisiera saber ", "oye, ", "sabes "]) + text
    return text


class Ear(nn.Module):
    def __init__(self, intents: int):
        super().__init__()
        self.table = nn.EmbeddingBag(BUCKETS, WIDTH, mode="sum")
        nn.init.normal_(self.table.weight, std=0.1)
        # How much each piece matters. "What", "is" and "the" learn to be quiet.
        self.voice = nn.Embedding(BUCKETS, 1)
        nn.init.zeros_(self.voice.weight)
        self.inner = nn.Linear(WIDTH, HIDDEN)
        self.outer = nn.Linear(HIDDEN, intents)

    def forward(self, bags: list[list[int]], drop: float = 0.0):
        if drop:
            bags = [[p for p in bag if random.random() > drop] or bag for bag in bags]
        starts = np.cumsum([0, *(len(b) for b in bags[:-1])])
        pieces, starts = torch.tensor([p for b in bags for p in b]), torch.tensor(starts)
        owner = torch.repeat_interleave(torch.arange(len(bags)), torch.tensor([len(b) for b in bags]))
        voice = self.voice(pieces)[:, 0].exp()
        total = torch.zeros(len(bags)).index_add(0, owner, voice)
        x = self.table(pieces, starts, per_sample_weights=voice / total[owner])
        x = F.relu(self.inner(x))
        return self.outer(F.dropout(x, 0.2, self.training))


def grade(model, intents, pairs, show):
    model.eval()
    with torch.no_grad():
        odds = model([features(t) for t, _ in pairs]).softmax(-1)
    right = 0
    for (text, intent), row in zip(pairs, odds):
        guess = intents[row.argmax()] if row.max() >= SURE else "unknown"
        right += guess == intent
        if show and guess != intent:
            print(f"  wrong: {text!r} is {intent}, heard {intents[row.argmax()]} ({row.max():.2f})")
    return right


def main():
    pairs = sorted(set(phrases()))
    random.shuffle(pairs)
    intents = sorted({i for _, i, _ in pairs})
    index = {intent: i for i, intent in enumerate(intents)}
    labels = torch.tensor([index[i] for _, i, _ in pairs])
    # The phrases that people really write weigh more than the ones made with frames.
    chance = (1 / torch.bincount(labels).float().sqrt())[labels] * torch.tensor([1.0 if framed else 4.0 for *_, framed in pairs])
    model = Ear(len(intents))
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.006, weight_decay=0.03)
    schedule = torch.optim.lr_scheduler.OneCycleLR(optimizer, 0.008, total_steps=STEPS)
    started = time.time()
    for _ in range(STEPS):
        chosen = torch.multinomial(chance, 160, replacement=True).tolist()
        loss = F.cross_entropy(model([features(typo(renamed(pairs[i][0]))) for i in chosen], drop=0.25), labels[chosen], label_smoothing=0.05)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
        schedule.step()
    print(f"{len(pairs)} phrases, {len(intents)} intents, loss {loss.item():.3f}, {time.time() - started:.0f}s")
    if not FINAL:
        practice = [tuple(it) for it in json.loads((ROOT / "training/practice.json").read_text())]
        print(f"practice: {grade(model, intents, practice, True)}/{len(practice)}")
        return
    for p in model.parameters():
        p.data = p.data.half().float()
    exam = [tuple(it) for it in json.loads((ROOT / "training/exam.json").read_text())]
    right = grade(model, intents, exam, True)
    print(f"exam: {right}/{len(exam)}")

    out = ROOT / "public/models"
    out.mkdir(parents=True, exist_ok=True)
    layout, start = [], 0
    with open(out / "dog.bin", "wb") as file:
        for name, tensor in model.state_dict().items():
            numbers = tensor.numpy().astype("<f2")
            file.write(numbers.tobytes())
            layout.append({"name": name, "shape": list(numbers.shape), "start": start})
            start += numbers.size
    (out / "dog.json").write_text(json.dumps({
        "buckets": BUCKETS, "width": WIDTH, "hidden": HIDDEN, "sure": SURE, "intents": intents,
        "phrases": len(pairs), "exam": {"right": right, "total": len(exam)}, "tensors": layout,
    }))
    # What the TypeScript version has to reproduce.
    sample = ["Onde ele trabalha?", "¿Qué hace la IA?", "Take me to the TV!"]
    with torch.no_grad():
        odds = model([features(t) for t in sample]).softmax(-1)
    (ROOT / "training/reference.json").write_text(json.dumps([{"text": t, "features": features(t), "odds": o.tolist()} for t, o in zip(sample, odds)]))
    print(start, "parameters")


if __name__ == "__main__":
    main()
