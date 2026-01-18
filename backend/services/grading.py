from math import gcd


def normalize_answer(answer: str) -> str:
    """Normalize answer for comparison."""
    answer = answer.strip().lower()

    # Handle fractions
    if "/" in answer:
        parts = answer.split("/")
        if len(parts) == 2:
            try:
                num = int(parts[0])
                den = int(parts[1])
                g = gcd(abs(num), abs(den))
                num, den = num // g, den // g
                if den == 1:
                    return str(num)
                return f"{num}/{den}"
            except ValueError:
                pass

    # Handle decimals
    try:
        val = float(answer)
        if val == int(val):
            return str(int(val))
        return str(round(val, 2))
    except ValueError:
        pass

    return answer


def grade_answer(student_answer: str, correct_answer: str) -> bool:
    return normalize_answer(student_answer) == normalize_answer(correct_answer)


def update_mastery(current: float, is_correct: bool) -> float:
    if is_correct:
        new = current + 0.08
    else:
        new = current - 0.05
    return max(0.0, min(1.0, new))
