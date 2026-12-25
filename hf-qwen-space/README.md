---
title: Qwen2.5 1.5B Instruct
emoji: 💬
colorFrom: purple
colorTo: indigo
sdk: gradio
sdk_version: 6.34.0
app_file: app.py
python_version: "3.12"
pinned: false
license: mit
short_description: Chat with Qwen2.5 1.5B on ZeroGPU
startup_duration_timeout: 30m
---

# Qwen2.5-1.5B-Instruct

An interactive Gradio chat demo for
[`Qwen/Qwen2.5-1.5B-Instruct`](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct),
running inference on Hugging Face ZeroGPU.

Try the examples or ask a question. The demo supports conversation history and
limits each request to 8,192 input tokens and 256 generated tokens. First replies
may take longer while a ZeroGPU worker is allocated.

The model weights are downloaded from Qwen at startup and are not stored in this
Space repository. The model is licensed under Apache-2.0; this demo code is MIT.
