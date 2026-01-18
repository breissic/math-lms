import random
from math import gcd


def reduce_fraction(num, den):
    g = gcd(abs(num), abs(den))
    return num // g, den // g


def generate_fraction_like_denom():
    """Fraction addition with like denominators."""
    den = random.randint(2, 12)
    num1 = random.randint(1, den - 1)
    num2 = random.randint(1, den - 1)
    result_num, result_den = reduce_fraction(num1 + num2, den)

    prompt = f"What is {num1}/{den} + {num2}/{den}?"
    if result_den == 1:
        answer = str(result_num)
    else:
        answer = f"{result_num}/{result_den}"
    return prompt, answer


def generate_fraction_unlike_denom():
    """Fraction addition with unlike denominators."""
    den1 = random.randint(2, 8)
    den2 = random.randint(2, 8)
    while den2 == den1:
        den2 = random.randint(2, 8)
    num1 = random.randint(1, den1 - 1)
    num2 = random.randint(1, den2 - 1)

    common_den = den1 * den2
    result_num = num1 * den2 + num2 * den1
    result_num, result_den = reduce_fraction(result_num, common_den)

    prompt = f"What is {num1}/{den1} + {num2}/{den2}?"
    if result_den == 1:
        answer = str(result_num)
    else:
        answer = f"{result_num}/{result_den}"
    return prompt, answer


def generate_order_of_operations():
    """Simple PEMDAS problems."""
    a = random.randint(1, 10)
    b = random.randint(1, 10)
    c = random.randint(1, 10)

    patterns = [
        (f"{a} + {b} * {c}", a + b * c),
        (f"{a} * {b} + {c}", a * b + c),
        (f"({a} + {b}) * {c}", (a + b) * c),
        (f"{a} * ({b} + {c})", a * (b + c)),
    ]
    prompt, answer = random.choice(patterns)
    return f"What is {prompt}?", str(answer)


def generate_decimal_add_sub():
    """Decimal addition/subtraction."""
    a = round(random.uniform(0.1, 10.0), 1)
    b = round(random.uniform(0.1, 5.0), 1)

    if random.choice([True, False]):
        prompt = f"What is {a} + {b}?"
        answer = str(round(a + b, 1))
    else:
        if a < b:
            a, b = b, a
        prompt = f"What is {a} - {b}?"
        answer = str(round(a - b, 1))
    return prompt, answer


SKILL_GENERATORS = {
    1: generate_fraction_like_denom,
    2: generate_fraction_unlike_denom,
    3: generate_order_of_operations,
    4: generate_decimal_add_sub,
}


def generate_problems(skill_id: int, count: int) -> list:
    generator = SKILL_GENERATORS.get(skill_id)
    if not generator:
        raise ValueError(f"Unknown skill_id: {skill_id}")

    problems = []
    for _ in range(count):
        prompt, answer = generator()
        problems.append({"prompt": prompt, "correct_answer": answer})
    return problems
