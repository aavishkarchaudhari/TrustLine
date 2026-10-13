"""Amount parser for Indian Rupee (INR) amounts from transcript text.

Extracts numeric, shorthand, word-based, and common Hinglish amounts.
Guarantees Rule P8: Ambiguous or qualitative extractions are labeled
uncertain and NEVER silently assigned a guessed amount.
Framework-free, pure Python.
"""

from dataclasses import dataclass
import re

# Word-to-number mappings for English words
WORD_NUMBERS: dict[str, int] = {
    "zero": 0, "one": 1, "two": 2, "three": 3, "four": 4,
    "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9,
    "ten": 10, "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14,
    "fifteen": 15, "sixteen": 16, "seventeen": 17, "eighteen": 18, "nineteen": 19,
    "twenty": 20, "thirty": 30, "forty": 40, "fifty": 50,
    "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90,
}

# Hinglish word numbers to integer
HINGLISH_NUMBERS: dict[str, int] = {
    "ek": 1, "do": 2, "teen": 3, "chaar": 4, "char": 4, "paanch": 5, "panch": 5,
    "chhe": 6, "che": 6, "saat": 7, "sat": 7, "aath": 8, "ath": 8, "nau": 9,
    "das": 10, "dus": 10, "gyarah": 11, "barah": 12, "terah": 13, "chaudah": 14,
    "pandrah": 15, "solah": 16, "satrah": 17, "atharah": 18, "unnis": 19,
    "bees": 20, "bis": 20, "pachees": 25, "pachis": 25, "tees": 30,
    "chaalis": 40, "chalis": 40, "pachaas": 50, "pachas": 50,
}

SCALE_MULTIPLIERS: dict[str, float] = {
    "hundred": 100.0,
    "sau": 100.0,
    "so": 100.0,
    "k": 1000.0,
    "thousand": 1000.0,
    "hazaar": 1000.0,
    "hazar": 1000.0,
    "lakh": 100000.0,
    "lakhs": 100000.0,
    "lac": 100000.0,
    "lacs": 100000.0,
    "cr": 10000000.0,
    "crore": 10000000.0,
    "crores": 10000000.0,
}

# Qualitative ambiguous phrases indicating money without specific number
AMBIGUOUS_PATTERNS = [
    r"\bsome\s+money\b",
    r"\ba\s+few\s+thousand\b",
    r"\ba\s+lot\s+of\s+money\b",
    r"\bthoda\s+paisa\b",
    r"\bkuch\s+paise\b",
    r"\bwhatever\s+you\s+have\b",
    r"\bkitna\s+bhi\b",
    r"\bas\s+much\s+as\s+possible\b",
]


@dataclass
class ParsedAmount:
    """Structured extraction of an amount from text."""

    value_inr: float | None = None
    raw_span: str | None = None
    is_uncertain: bool = False
    confidence: float = 1.0


def parse_amount(text: str) -> ParsedAmount:
    """Parse Indian Rupee (INR) amount from transcript text.

    Supports:
    - Standard notations: '₹25,000', 'Rs. 25000', '25000 INR', '25000 rupees'
    - Shorthand notations: '25k', '1.5 lakh', '2 cr'
    - Spoken English: 'twenty five thousand', 'fifty thousand rupees'
    - Spoken Hinglish: 'pachis hazaar', 'ek lakh', 'dus hazaar'
    - Ambiguous phrases: 'some money', 'a few thousand' -> is_uncertain=True, value_inr=None
    """
    if not text or not text.strip():
        return ParsedAmount()

    lower_text = text.lower().strip()

    # 1. Check for qualitative ambiguous amount phrases first
    for pattern in AMBIGUOUS_PATTERNS:
        match = re.search(pattern, lower_text)
        if match:
            return ParsedAmount(
                value_inr=None,
                raw_span=match.group(0),
                is_uncertain=True,
                confidence=0.3,
            )

    # 2. Match numeric patterns with symbols or suffixes
    # Examples: ₹25,000, Rs. 25000, 25k, 1.5 lakh, 50000 rupees
    num_pattern = re.compile(
        r"(?:₹|rs\.?|inr)?\s*([0-9]+(?:,[0-9]+)*(?:\.[0-9]+)?)\s*"
        r"(k|thousand|hazaar|hazar|lakhs?|lacs?|crores?|cr|rupees?|rs|inr)?",
        re.IGNORECASE,
    )

    for match in num_pattern.finditer(text):
        raw_num = match.group(1).replace(",", "")
        unit = (match.group(2) or "").lower()
        full_span = match.group(0).strip()

        # Check if this matched just a lone digit with no currency indicator or scale
        has_currency_indicator = bool(
            re.search(r"₹|rs|inr|rupee", full_span, re.IGNORECASE) or unit
        )

        try:
            val = float(raw_num)
        except ValueError:
            continue

        if unit in SCALE_MULTIPLIERS:
            val *= SCALE_MULTIPLIERS[unit]
            return ParsedAmount(value_inr=val, raw_span=full_span, confidence=0.95)

        if has_currency_indicator:
            return ParsedAmount(value_inr=val, raw_span=full_span, confidence=0.95)

    # 3. Match word-based amounts (English & Hinglish)
    # Look for scale words: lakh, crore, thousand, hazaar
    word_tokens = re.findall(r"\b[a-z]+\b", lower_text)
    
    # Try sliding window / phrase matching for scale combinations
    for i, token in enumerate(word_tokens):
        if token in SCALE_MULTIPLIERS:
            mult = SCALE_MULTIPLIERS[token]
            # Check preceding words (up to 3 words)
            preceding = word_tokens[max(0, i - 3):i]
            if not preceding:
                # E.g. "one lakh" vs just "lakh"
                continue

            sub_val = 0.0
            used_words: list[str] = []

            for word in preceding:
                if word in WORD_NUMBERS:
                    sub_val += WORD_NUMBERS[word]
                    used_words.append(word)
                elif word in HINGLISH_NUMBERS:
                    sub_val += HINGLISH_NUMBERS[word]
                    used_words.append(word)

            if sub_val > 0:
                span = " ".join(used_words + [token])
                return ParsedAmount(
                    value_inr=sub_val * mult,
                    raw_span=span,
                    confidence=0.90,
                )

    # 4. Check for standalone word representations e.g. "twenty five thousand"
    # Search for compounds
    compound_words = list(WORD_NUMBERS.keys()) + list(HINGLISH_NUMBERS.keys())
    for i in range(len(word_tokens)):
        chunk = word_tokens[i:i + 4]
        # Check if chunk contains a scale
        scale_idx = None
        for j, w in enumerate(chunk):
            if w in SCALE_MULTIPLIERS:
                scale_idx = j
                break
        if scale_idx is not None and scale_idx > 0:
            scale_word = chunk[scale_idx]
            mult = SCALE_MULTIPLIERS[scale_word]
            pre = chunk[:scale_idx]
            num = 0
            for w in pre:
                if w in WORD_NUMBERS:
                    num += WORD_NUMBERS[w]
                elif w in HINGLISH_NUMBERS:
                    num += HINGLISH_NUMBERS[w]
            if num > 0:
                span = " ".join(chunk[:scale_idx + 1])
                return ParsedAmount(value_inr=float(num * mult), raw_span=span, confidence=0.88)

    # No amount detected
    return ParsedAmount()
