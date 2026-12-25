"""Gradio ZeroGPU chat demo for Qwen2.5-1.5B-Instruct."""

import spaces
import torch
import gradio as gr
from transformers import AutoModelForCausalLM, AutoTokenizer


MODEL_ID = "Qwen/Qwen2.5-1.5B-Instruct"
SYSTEM_PROMPT = "You are Qwen, a helpful and concise assistant."
MAX_INPUT_TOKENS = 8192
MAX_NEW_TOKENS = 256

print(f"Loading {MODEL_ID}...")
tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
model = AutoModelForCausalLM.from_pretrained(
    MODEL_ID,
    torch_dtype=torch.bfloat16,
    attn_implementation="sdpa",
).to("cuda")
model.eval()
print("Model loaded.")


@spaces.GPU(duration=120)
def respond(message: str, history: list[dict[str, str]]) -> str:
    """Generate a reply with Qwen2.5-1.5B-Instruct.

    Args:
        message: The latest user message.
        history: Earlier user and assistant messages in this conversation.
    """
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    for turn in history:
        role = turn.get("role")
        content = turn.get("content")
        if role in ("user", "assistant") and isinstance(content, str):
            messages.append({"role": role, "content": content})
    messages.append({"role": "user", "content": message})

    prompt = tokenizer.apply_chat_template(
        messages,
        tokenize=False,
        add_generation_prompt=True,
    )
    inputs = tokenizer(prompt, return_tensors="pt")
    input_length = inputs["input_ids"].shape[1]
    if input_length > MAX_INPUT_TOKENS:
        raise gr.Error(
            f"This demo supports up to {MAX_INPUT_TOKENS:,} input tokens per turn."
        )

    inputs = inputs.to("cuda")
    with torch.inference_mode():
        output = model.generate(
            **inputs,
            max_new_tokens=MAX_NEW_TOKENS,
            do_sample=True,
            temperature=0.7,
            top_p=0.9,
            pad_token_id=tokenizer.eos_token_id,
        )

    generated_tokens = output[0, input_length:]
    return tokenizer.decode(generated_tokens, skip_special_tokens=True)


demo = gr.ChatInterface(
    fn=respond,
    type="messages",
    title="Qwen2.5-1.5B-Instruct",
    description=(
        "Chat with Qwen’s 1.5B instruction-tuned model. "
        "Runs on Hugging Face ZeroGPU; first replies may take longer while a GPU is allocated."
    ),
    examples=[
        "Explain how a Spark DataFrame differs from a Python list.",
        "Write a Python function that returns the factorial of a number.",
        "Give me three practical ways to reduce household food waste.",
    ],
    cache_examples=True,
    cache_mode="lazy",
    api_name="chat",
    concurrency_limit=1,
)

if __name__ == "__main__":
    demo.launch(mcp_server=True)
