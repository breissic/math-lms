import os
import requests

HF_TOKEN = os.getenv("HF_TOKEN", "")
HF_MODEL_ID = os.getenv("HF_MODEL_ID", "meta-llama/llama-3.1-8b-instruct")

# HuggingFace Router API (OpenAI-compatible)
HF_API_URL = "https://router.huggingface.co/novita/v3/openai/chat/completions"


def query_hf(prompt: str) -> str:
    if not HF_TOKEN:
        return "[AI unavailable - no HF_TOKEN configured]"

    headers = {
        "Authorization": f"Bearer {HF_TOKEN}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": HF_MODEL_ID,
        "messages": [{"role": "user", "content": prompt}],
        "max_tokens": 300,
        "temperature": 0.7,
    }

    try:
        response = requests.post(HF_API_URL, headers=headers, json=payload, timeout=60)
        response.raise_for_status()
        result = response.json()

        # OpenAI-compatible response format
        if "choices" in result and len(result["choices"]) > 0:
            return result["choices"][0]["message"]["content"].strip()
        return str(result)
    except Exception as e:
        return f"[AI error: {str(e)}]"


def get_hint(problem_prompt: str, skill_name: str) -> str:
    prompt = f"""You are a helpful math tutor for a middle school student.
The student is working on: {skill_name}
The problem is: {problem_prompt}

Give ONE short hint to help them solve it. Do not give the answer. Keep it to 1-2 sentences."""
    return query_hf(prompt)


def get_explanation(
    problem_prompt: str, correct_answer: str, student_answer: str
) -> str:
    prompt = f"""You are a helpful math tutor for a middle school student.
Problem: {problem_prompt}
Student's answer: {student_answer}
Correct answer: {correct_answer}

Explain step-by-step how to solve this problem. Be encouraging and brief."""
    return query_hf(prompt)


def get_student_summary(student_name: str, recent_submissions: list) -> dict:
    wrong = [s for s in recent_submissions if not s["is_correct"]]
    right = [s for s in recent_submissions if s["is_correct"]]

    context = f"Student: {student_name}\n"
    context += f"Recent correct: {len(right)}, incorrect: {len(wrong)}\n"
    if wrong:
        context += "Missed problems:\n"
        for s in wrong[:5]:
            context += f"- {s['prompt']} (answered: {s['answer']})\n"

    prompt = f"""You are analyzing a student's math performance.
{context}
Provide exactly 3 bullet points summarizing their performance and 1 recommendation. Be concise."""

    result = query_hf(prompt)
    return {
        "summary_text": result,
        "correct_count": len(right),
        "incorrect_count": len(wrong),
    }
