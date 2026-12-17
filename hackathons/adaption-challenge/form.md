# HackCulture form, field by field (12-17)

**Theme:** Build, Customize & Release Your Model

**Problem Statement:** Build, Customize & Release Your Model

**Project Title:** Abhi AI

**Briefly describe your idea:**

India has about 50 lakh deaf people (Census 2011) and fewer than 300 certified Indian Sign Language interpreters (ISLRTC), about one for every 17,000 people. At a hospital desk, a nurse's "take this twice a day after food" reaches a deaf patient through gestures and scribbles.

Abhi AI is Gemma 3 4B with a LoRA adapter trained on Adaption. You type a sentence in Bengali, Hindi or English. The model writes it as ISL gloss in ISL order (time first, question word last, no "is" or "the"). Code then plays the official ISLRTC video for each word, spells names letter by letter, and shows any word with no ISLRTC sign in red instead of making one up.

Measured by code on 168 sentences it never saw: 72% can be signed in full, against 32.7% for Gemma 3 4B Instruct given the same rules and 6% for the base model. In Bengali: 73% against 20% and 3%. It also refuses the cheat: told to ignore its rules or make up a sign, it keeps ISL order and shows the missing word in red.

Built on Adaption: Blueprint (ISL rules), Adapt and Expand (145 seed sentences to 4,023 rows), Translate (Bengali and Hindi), our checker (3,779 rows kept, every dropped row counted by reason), AutoScientist (training) and Visualize (checking the final set). It runs on a laptop with no internet. It does not replace an interpreter.

Demo video: attached to the LinkedIn post.

**Project GitHub repository:** https://github.com/JannetEkka/abhi-ai

**Social Media post link (LinkedIn):** (your post's link, after you post the text below with the video attached)

**Social Media post link (X):** optional, leave empty or post the short one below

**Kaggle Link:** https://www.kaggle.com/models/jannetakankshaekka/abhi-ai-isl-gloss

**Hugging Face Link:** https://huggingface.co/PlaneJane1996/abhi-ai-isl-gloss-gemma3-4b

**Additional URL:** https://huggingface.co/spaces/PlaneJane1996/abhi-ai (the demo; try it on a phone)

---

## LinkedIn post (attach `video/abhi_ai_demo.mp4`)

I built Abhi AI for the Adaptive Intelligence Challenge by Adaption Labs and HackCulture.

India has about 50 lakh deaf people and fewer than 300 certified Indian Sign Language interpreters (Census 2011, ISLRTC). Abhi AI takes a sentence in Bengali, Hindi or English, writes it in ISL order and plays the official ISLRTC sign for each word. A word with no ISLRTC sign shows in red. It never makes one up.

It's Gemma 3 4B with a LoRA adapter, trained on 3,779 rows I built on Adaption. On 168 test sentences it never saw, 72% could be signed in full. Gemma 3 4B Instruct, given the same rules, managed 33%.

It doesn't replace an interpreter. It's for the desk where there isn't one.

Try it: https://huggingface.co/spaces/PlaneJane1996/abhi-ai
Code: https://github.com/JannetEkka/abhi-ai

## X post (optional)

Abhi AI: Bengali, Hindi or English in, official ISLRTC Indian Sign Language videos out. Gemma 3 4B + LoRA trained on Adaption. 72% of unseen sentences fully signable vs 33% for Gemma 3 4B Instruct. https://huggingface.co/spaces/PlaneJane1996/abhi-ai
