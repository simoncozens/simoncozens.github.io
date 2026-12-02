---
published: true
layout: post
title: "WASM Shaping"
---

Many of my fonts have bumped up against the limits of font technology. Nastaliq Urdu is the classic example: 

>  There are two extra actions that a Nastaliq font needs to do in addition to the standard shaping of character forms and basic diacritic/nuqta attachment.
> The first is collision avoidance. Due to the sloping of the syllable, the horizontal space for a character is compressed and this greatly increases the likelihood that nuqtas will collide either with other nuqtas or with other base characters.
> The second action is word kerning. This moves words (or more strictly, clusters) closer together so that one word may finish underneath the start of another word.
> [Comparison of OpenType and Graphite shaping speeds in a Nastaliq context](https://graphite.sil.org/graphite_otcompare.html)

But other scripts with very complex layout requirements include SignWriting and Egyptian (and now Mayan) hieroglyphs. These are practically impossible to implement in OpenType; OpenType layout rules require enumerating all the possible combinations, and they aren't able to *reason* about the best layout given a set of glyphs.

So a couple of years back, Behdad Esfabod and I started playing around with an idea: if we could embed a small computer program inside a font, then it *could* reason about the glyphs and determine the best layout dynamically. The idea is that most fonts would continue are they are, but that this technology would be available for the small minority of cases which need it - a kind of "escape hatch" away from the OpenType Layout model. Font-specific shaping engines could be written in WASM, a binary program format designed for running in web browsers and other environments. WASM is safe - your browser runs arbitrary code in WASM already - and it's portable between different platforms; a "WASM host" runs the program inside a well-established sandbox, so it's an ideal format for little embedded programs. Behdad came up with the idea and wrote the initial implementation, and I produced a bunch of [motivating examples](https://github.com/harfbuzz/harfbuzz-wasm-examples) to show what the technology could do. We demoed it at ATypI in Paris, where it was quickly forgotten.

I think one of the reasons why it didn't catch on is that, well, very few people actually *really* need it. There are only a handful of people working on Nastaliq fonts, and they can sort of get by with OpenType - not well, not up to printed metal standards, but *sort of* get by. And there's literally [one person](https://www.unicode.org/events/utw/2026/speakers/andrew-glass/) working on Egyptian hieroglyph layout. Additionally, it requires *writing your own shaping engine*, which is something I guess *very* few of the people who do actually need it would want to learn how to do. 

But what about if there were a bunch of script-specific programs available that get fed from data embedded in a font table, and you could take one of these script-specific shapers off the shelf and add them to your font, instead of writing one from scratch. This would actually be *super useful* because then designers working in things like Indic scripts wouldn't have to write any OTL rules themselves - they'd just *declare* how their font works, give some parameters, and the WASM shaper would handle the complex layout for them. That would save a lot of people a lot of work.

But we don't have those off-the-shelf shapers yet. So we tried to come up with some examples of how you could use the technology for [*creative*](https://github.com/harfbuzz/harfbuzz-wasm-examples#inception) purposes as well as complex layout. That's hard, though - it's tricky to anticipate what creative people can do with a new technology. I think there's a lot more people could play with in this space.

But another reason is it was still pretty hard to explain to people, because playing with this new technology required a custom build of the Harfbuzz shaping engine, plus a custom build of whatever application you want to view your font in. That's quite a lot of investment to see a cool demo. As I said already, WASM *does* run in your browser - but the shaping engine part of browser doesn't (and can't) talk to the WASM host part of your browser. And although it's possible to port Harfbuzz to WASM, there are complex technical reasons why we couldn't put a WASM host inside Harfbuzz and compile that to WASM.

But! Last year, the Harfbuzz shaping engine got ported to Rust as [Harfrust](https://github.com/harfbuzz/harfrust), and last month, I [added support](https://github.com/harfbuzz/harfrust/pull/654) for WASM-based shaping. And Rust, as a programming language, is *very good* at being able to be compiled to WASM. In fact, the WASM host that I used is the Harfrust port is "self-hosting", which means it *can* run inside a WASM binary. Which means we *can* now put a WASM shaper inside a WASM Harfrust, inside your browser. WASM inception!

This gave me the motivation to a little bit more work on the Nastaliq shaping engine I wrote for the Paris examples. It's still not perfect, but it's better; and it's better than what we have already. In fact, it's *pretty good*. Here is some of the best hand-set Urdu metal typography I know:

![](/images/ghazal.jpg)

(This is from "Selected Ghazals and Other Poems" by Mir Taqi Mir, in the Murty Classical Library of India.)

And here's what we can do now - compared to what you can do in OpenType. Note particular the improved kerning (tighter cluster in صانع and اوپر), and bari ye dot justification, but particularly the even spacing. And now that things are being positioned by logic rather than exhaustive rules, we can change things and it'll *just work* - for example, we can finally have nice chonky dots! And I think I can improve it even more - now that I can tell the font *how* to lay out the glyphs, not just *what* to lay out.

> You can edit the text in the "Current Noto Nastaliq" box below, and it will be shaped in the WASM engine as well; you can also turn off the WASM shaping engine and see the (broken) base font, to satisfy yourself that the shaping is indeed happening in the WASM engine.



<style>
  @font-face {
	font-family: "Noto Nastaliq Urdu";
	src: url("/wasm-demo/NotoNastaliqUrdu%5Bwght%5D.ttf") format("truetype");
	font-weight: 400 700;
  }

  @font-face {
	font-family: "Noto Nastaliq Wasm";
	src: url("/wasm-demo/NotoNastaliq-Wasm.ttf") format("truetype");
	font-weight: 400;
  }

  .shape-demo {
	max-width: 54rem;
	margin: 2.5rem auto;
	padding: 0 1.25rem;
	font-family:
	  system-ui,
	  -apple-system,
	  "Segoe UI",
	  sans-serif;
	line-height: 1.55;
	--sample-size: 36px;
  }

  .shape-demo h1 {
	font-size: 1.6rem;
	margin-bottom: 0.25rem;
  }

  .shape-demo .lede {
	margin-top: 0;
	opacity: 0.7;
  }

  .shape-demo .controls {
	display: flex;
	align-items: center;
	gap: 0.6rem;
	font-weight: 500;
  }

  .shape-demo .controls input {
	width: 1rem;
	height: 1rem;
	margin: 0;
	accent-color: #2f7cf6;
  }

  .shape-demo .compare {
	display: grid;
	grid-template-columns: minmax(0, 1fr);
	gap: 1.5rem;
  }

  .shape-demo .sample {
	min-width: 0;
	border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
	border-radius: 0.5rem;
	padding: 1rem 1.25rem 1.25rem;
  }

  .shape-demo .sample h2 {
	margin: 0 0 0.5rem;
	font-size: 0.75rem;
	font-weight: 600;
	letter-spacing: 0.08em;
	text-transform: uppercase;
	opacity: 0.6;
  }

  .shape-demo .sample-text {
	min-height: 2.2em;
	margin: 0;
	direction: rtl;
	text-align: right;
	font-size: var(--sample-size);
	line-height: 1.9;
	overflow-wrap: break-word;
  }

  .shape-demo .ot-text {
	font-family: "Noto Nastaliq Urdu", serif;
	outline: none;
  }

  .shape-demo .ot-text:focus-visible {
	outline: 2px solid #2f7cf6;
	outline-offset: 4px;
	border-radius: 4px;
  }

  .shape-demo .wasm-text {
	font-family: "Noto Nastaliq Wasm", serif;
  }

  .shape-demo .wasm-display {
	min-width: 0;
	overflow-x: auto;
	margin-top: 0.5rem;
  }

  .shape-demo .wasm-shape {
	display: block;
	margin-left: auto;
	max-width: 100%;
	height: auto;
  }

  .shape-demo .wasm-error {
	margin: 0;
	white-space: pre-wrap;
	font-size: 0.9rem;
	color: #b42318;
  }

  .controls {
	display: flex;
	justify-content: space-between;
	position: relative;
	box-sizing: border-box;
  }
  .controls input[type="checkbox"] {
	position: absolute;
	left: 0;
	top: 0;
	z-index: 10;
	width: 100%;
	height: 100%;
	cursor: pointer;
	opacity: 0;
  }
  .controls label {
	position: relative;
	gap: 0.6rem;
	display: flex;
	align-items: center;
	box-sizing: border-box;
  }
  .controls label:before {
	content: "";
	width: 28px;
	height: 11px;
	background: #ccc;
	box-shadow: inset 0 0 0 0px #13bf11;
	position: relative;
	display: inline-block;
	border-radius: 10px;
	box-sizing: border-box;
	transition: 0.2s ease-in;
  }
  .controls label:after {
	content: "";
	position: absolute;
	width: 15px;
	height: 15px;
	border-radius: 50%;
	left: 0;
	top: 4px;
	z-index: 2;
	background: #fff;
	box-shadow: 0 1px 5px #0005;
	box-sizing: border-box;
	transition: 0.2s ease-in;
  }
  .controls input[type="checkbox"]:checked + label:before {
	box-shadow: inset 20px 0 0 #13bf11;
  }
  .controls input[type="checkbox"]:checked + label:after {
	left: 13px;
  }
</style>


<div class="shape-demo">

  <div class="compare">
	<section class="sample">
	  <h2>Current Noto Nastaliq OpenType (browser shaping)</h2>
	  <div
		id="ot-text"
		class="sample-text ot-text"
		contenteditable="plaintext-only"
		spellcheck="false"
		aria-label="Editable Urdu sample text"
		lang="ur"
		dir="rtl"
	  >
		اب ایسے ہیں کہ صانع کے مزاج اوپر بہم پہنچے
	  </div>
	</section>

	<section class="sample">
	  <div class="controls">
		<h2>Noto Nastaliq WASM (WebAssembly shaping)</h2>
		<div>
		  <input type="checkbox" id="wasm-switch" checked />
		  <label for="wasm-switch">Enable WASM shaper</label>
		</div>
	  </div>

	  <div
		id="wasm-text"
		class="sample-text wasm-text"
		lang="ur"
		dir="rtl"
	  ></div>
	  <div id="wasm-display" class="wasm-display"></div>
	</section>
  </div>

  <noscript
	>This demo needs JavaScript to run the WebAssembly shaper.</noscript
  >
</div>

<script type="module" src="/wasm-demo/wasm-shape.js"></script>

