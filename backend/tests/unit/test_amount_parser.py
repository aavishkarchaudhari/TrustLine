"""Unit tests for the amount parser.

Tests:
- Standard symbols and notations: ₹25,000, Rs. 5000, INR 10,000.
- Shorthand notations: 25k, 1.5 lakh, 2 cr.
- English words: twenty five thousand, fifty thousand.
- Hinglish words: pachis hazaar, dus hazaar, ek lakh.
- Ambiguous/qualitative phrases marked uncertain without inventing values (Rule P8).
"""

from app.core.analysis.amount_parser import parse_amount


def test_parse_standard_currency_symbols():
    res1 = parse_amount("Please send ₹25,000 urgently.")
    assert res1.value_inr == 25000.0
    assert res1.is_uncertain is False

    res2 = parse_amount("Transfer Rs. 5000 right now.")
    assert res2.value_inr == 5000.0

    res3 = parse_amount("I need 10000 INR immediately.")
    assert res3.value_inr == 10000.0


def test_parse_shorthand_notations():
    res1 = parse_amount("Just send 25k on GPay.")
    assert res1.value_inr == 25000.0

    res2 = parse_amount("He asked for 1.5 lakh rupees.")
    assert res2.value_inr == 150000.0

    res3 = parse_amount("They demanded 2 cr for the settlement.")
    assert res3.value_inr == 20000000.0


def test_parse_english_word_amounts():
    res1 = parse_amount("Can you transfer twenty five thousand rupees?")
    assert res1.value_inr == 25000.0

    res2 = parse_amount("Please wire fifty thousand to the hospital.")
    assert res2.value_inr == 50000.0


def test_parse_hinglish_word_amounts():
    res1 = parse_amount("Bhai pachis hazaar transfer kar do jaldi.")
    assert res1.value_inr == 25000.0

    res2 = parse_amount("Sir ek lakh bhejiye turant.")
    assert res2.value_inr == 100000.0

    res3 = parse_amount("Mujhe dus hazaar chahiye.")
    assert res3.value_inr == 10000.0


def test_ambiguous_qualitative_amounts_marked_uncertain():
    """Rule P8: Ambiguous extractions must be marked uncertain, never guessed."""
    res1 = parse_amount("Please send some money quickly.")
    assert res1.value_inr is None
    assert res1.is_uncertain is True

    res2 = parse_amount("Can you lend me a few thousand?")
    assert res2.value_inr is None
    assert res2.is_uncertain is True

    res3 = parse_amount("Thoda paisa bhej do.")
    assert res3.value_inr is None
    assert res3.is_uncertain is True


def test_empty_or_non_monetary_text():
    res1 = parse_amount("Hello dad, how are you doing?")
    assert res1.value_inr is None
    assert res1.is_uncertain is False

    res2 = parse_amount("")
    assert res2.value_inr is None
    assert res2.is_uncertain is False
