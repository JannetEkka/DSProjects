from datetime import date

from bakaya import rules


def test_ninety_days_capped_at_45():
    d = rules.legal_due_date(date(2026, 8, 27), 90)
    assert d.value == date(2026, 10, 11)
    assert any("caps" in r for r in d.reasons)


def test_agreed_under_cap_kept():
    assert rules.legal_due_date(date(2026, 10, 1), 30).value == date(2026, 10, 31)


def test_no_agreement_is_15_days():
    assert rules.legal_due_date(date(2026, 10, 1), None).value == date(2026, 10, 16)


def test_interest_zero_before_due():
    assert rules.s16_interest(100000, date(2026, 12, 31), date(2026, 12, 8)).value == 0.0


def test_interest_compounds_at_three_times_bank_rate():
    # 5.50% bank rate -> 16.5% a year -> 1.375% a month; 60 days = 2 full months
    got = rules.s16_interest(100000, date(2026, 10, 1), date(2026, 11, 30)).value
    assert abs(got - (100000 * (1.01375 ** 2) - 100000)) < 0.01


def test_claim_in_chat_is_not_payment():
    assert rules.payment_status(27300, None, claimed_in_chat=True).value == "claimed_not_received"


def test_exact_bank_credit_is_paid():
    assert rules.payment_status(62540, 62540.0, claimed_in_chat=True).value == "paid"


def test_part_payment():
    assert rules.payment_status(50000, 20000.0, claimed_in_chat=False).value == "part_paid"


def test_money_actions_need_approval():
    assert rules.needs_approval("waive_interest")
    assert rules.needs_approval("demand_with_interest")
    assert not rules.needs_approval("thank_you")


def test_eligibility():
    assert rules.eligible("micro", date(2024, 3, 1), date(2026, 8, 25)).value
    assert not rules.eligible("medium", date(2024, 3, 1), date(2026, 8, 25)).value
    assert not rules.eligible("small", date(2026, 9, 1), date(2026, 8, 25)).value
