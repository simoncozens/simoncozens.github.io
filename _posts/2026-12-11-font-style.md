---
published: true
layout: post
title: "A meditation on font style"
---

How do we define the "style" of a font? I'm working on a machine learning model which adds missing glyphs to an existing font, and one of the acceptance criteria for that is that the new glyphs match the style of the existing glyphs. To measure that, we have to define it, and that's where things come unstuck.

## Naively "reading style"

Let me first tell you how *not* to measure it. The first thing I tried was to throw a set of glyphs from a font at a CNN (convolutional neural network, the standard tool for image processing with machine learning), and then give it the generated glyph and say "does it fit?" You can train the model by giving it target glyphs which match and the same glyph from a different font, so lots of positive and negative data is available. Easy. But it doesn't work, and although the *approach* is very neural-network specific, it's still instructive, in terms of helping us to think about what style means, to work out *why* it doesn't work.

There are two main, linked problems: the trivial one is that a large part of a font's stylistic distinguishing features (terminal angles, stroke contrast, ink traps, etc.) are *really really small*. At the kind of scales you feed to a neural network, these features are maybe four or five pixels across. That's not too much of a problem in itself - you can throw more memory it at and double the size of the image, so the features are at a scale that the CNN can see. But that doesn't address the bigger problem which is that *proportionally*, these style-bearing features are a tiny proportion of the outline's surface.

![](/images/g-one.png)
![](/images/g-two.png)

> These two g's are 95% identical. All the stylistic detail is concentrated in 5% of the render.

## Everything is different

The reason why a CNN finds it difficult to extract the concept of "style" from a set of glyph images is due to *insufficient supervision*. Let's switch task somewhat and instead of building a model which says "does this glyph with this font?", imagine we're trying to build a model which says "what is the most similar font to this one?" It's a similar challenge in that to fulfil it you have to teach the computer the concept of stylistic alignment. To consider what we mean by "similar font", we have to first consider what makes a font different. And if you look at the two "g" images above, it's very easy to see where the stylistic differences are. But the reason it's easy in this case is that the skeletons of the "g"s are precisely aligned (they're actually from the same variable font), and I've only changed the 5% of the image that matters. I've held most of the font's stylistic parameters deliberately fixed, and so it's very obvious what's different: I've changed the ink traps and the optical size. You can read the difference in style off here quite easily because you know exactly where to look.

But that's not true in general. When you're searching through a library of fonts to find one similar to Font X, you will have "g"s with a huge variety of weight, width, proportion, stroke contrast, and more. *Everything* is different. Because all the weights and widths are different, and all the skeletons are different (they're different fonts, after all), all the pieces of the glyph are in different positions - sometimes wildly different positions - and all the variables are subtly different. If you try to train a similarity model, you are expecting it to sort through all these differences and somehow be able to focus on the bits that matter. But how on earth is it meant to know which differences are significant and style-bearing, and which things are differences but they're acceptable and actually make two fonts *similar*? How does it know what's meant to be different if it doesn't know *why* it's meant to be different?

So purely providing a huge number of glyph images, with no typographic prior knowledge, and saying "find the similar ones", is like dumping a PhD thesis on a high school student; the concept of "similar" - and the underlying concept of "typographic style" - is too high-level, too subjective and requires levels of typographic, cultural and graphical experience that the model is not equipped with, and way too confounded by things which *are* different but don't really matter very much, like the precise position of the glyph in the frame, the precise height of a bowl or serif, and so on.

The next thing I tried was to label each font going into the model with stylistic tags: from Vox-ATypI style categories to more expressive labels ("Happy", "Quiet", etc.). I hit the same problem, and for the same reason: while the model more or less learnt how to cluster fonts within these categories, it failed to really *understand* them - so it didn't know how all the "transitional serif" fonts related to one another, nor did it know each category related to the others. And how could it, without someone telling it? So any font which didn't sit comfortably within the center of one of these clusters would be considered "similar" to something on the edge of another cluster - even if the first cluster was "geometric sans" and the second cluster was "copperplate handwriting".

The upshot of this is that *most font similarity models are bad*. They can generally pick out broad, general style, and suggest other fonts in the same broad general style. And that's the easy bit. You train a model, it gets you a plausible-looking set of results, and you deploy it. It's very easy to get an 80% solution here. But if you dig deeper into the results, you find that you're not exactly getting a list of "similar fonts" that would follow what humans would consider similar. (Some vendors actually see this as a *feature*, not a bug. If you are a font vendor and you want to add a "similar fonts" section to your catalogue, you generally *don't* want to use it to show the user the most similar fonts. You tolerate howlers within your list of similar fonts because you want to give the user the opportunity to explore deeper into the catalogue and to go off into odd corners and start looking at fonts they might *not* have otherwise thought they were interested in.)

So if the problem is "not enough supervision", we're going to improve the supervision. And this is where things got interesting.

## Similar things are similar in different ways

To help me evaluate the model, to give a quantitative number to how good or bad the list of similar fonts was, I started putting together little rubrics like "a list of fonts similar to Play should rank Blinker and Coda higher than Exo". And I wrote it little game to crowd-source a bunch of these rubrics: show the user a few fonts, get them to tell which ones fit together and which ones don't. From this I got two pieces of feedback which were absolute gold:

* It was very easy to tell which fonts did *not* belong on a list of "most similar", but harder to tell which *did*. (Negative pairs are stronger than positive pairs.)
* This is because *there are multiple axes along which fonts can be considered similar*.

The first item really justified going beyond the "80% solution". If it is *easy* to notice a font which shouldn't be on a similarity list, then errors stick out like a sore thumb; your similarity model is not production-ready if it generates noticable howlers.

The users reported that they sometimes said fonts were similar because they had the same weight, or the same width, or the same style-bearing characteristics (high waisted letters, terminal shapes, etc.) - and the more of these different axes matches, the more similar the font was considered. In machine learning terms, what we call "font style" is a multi-dimensional feature space, and those dimensions are *separable* and *interpretable*. At that point, I stopped giving the model *pictures of glyphs* and instead gave it as much information about the font that I could gather. I used [fontquant](https://github.com/googlefonts/fontquant) to extract font-level metrics (height, weight, slant, stroke contrast, letter proportions, casing style, etc.), and extended it to try to capture some of the [CEDARS+](https://fonts.ilovetypography.com/cedars) categorisations. Those CEDARS+ axes I couldn't automatically extract, I manually tagged, and then I trained small models to detect given the tagging information. (These small models were focusing on one particular identifiable feature of the glyph, rather than a gestalt "style", so they had much more success.)

Then I made an "axis combiner" model, which took all of these pieces of information and attempted to fit them against the rubrics I got back from the users. It worked out how much weight to give each piece of evidence, to maximize the fit; so far example it found stroke contrast and width to be very useful predictors of "similarity", while "high-waistedness" was actually less useful. What's really nice about this axis-based understanding of font style is that the stylistic model itself can *tell you* why it considers two fonts to have a similar style: "These fonts are similar because they have the same weight, stroke contrast and 'c' terminal ending, even though they have different width", and so on.

But the model also found that the expressive tags ("happy", "quiet") were *almost totally useless* for grouping fonts by similarity. That struck me as weird. These tags are *designed* to group fonts, and they don't work. Why not? And then it hit me:

## Text families are all alike; each display family is display in its own way

By which I mean: what makes a text face suitable as a text face is its *predictability*, its degree of conformance to established text conventions. Books are set in regular weights; they do not have wacky ascender or descender heights; they do not have rough edges or outlines. They're just normal fonts. And what keeps them together are characteristics which can be measured and quantified. *Text* fonts feel similar if they have the same weight, width, proportions, and so on. And, as we have seen, the more of these axes they share, the more similar they feel.

But what makes display fonts feel "similar" is *not* their measurable visual characteristics but their *vibe*, how they make you feel. My favourite example of this is [Creepster and Eater](https://fonts.google.com/?categoryFilters=Seasonal:%2FSeasonal%2FHalloween) which share very few visual characteristics - they don't share anything in the weight, width, height, rhythm, and stroke contrast axes - but it would be *wrong* if a list of fonts "similar to" Creepster did not involve Eater. The model worked really well for text fonts, but it performed very badly for display fonts because this concept of "vibe" is, again, a high-level, subjective and emotional match rather than an empirical and mathematical one. The more "text" an anchor is, the more visual similarity matters; the more "display" it is, the more "vibe" matters, and specifically the more the *concept* needs to be close e.g. outlines filled with ornaments; "blobbiness", and so on.

So the next thing I did was split the model in two: one similarity model for text faces, one for display faces. Give them the same *information* but let them have different *weighting* for that information. The text similarity model dropped the expressive tags on the floor, the display model used them heavily.

But of course there is no such thing as a "text face" and a "display face". Some faces ([Changa](https://fonts.google.com/specimen/Changa) is a good example) are clearly "semi-display": they share some text-face conventions of regularity and quantifiability, but they add more expressiveness than you would expect from a book face. So if we're planning to feed "text faces" to one model and "display faces" to another, where and how do we make the cut? And should the two models overlap? To route a new font to the right similarity model, I next built a "how display is this font?" model.

At this point it feels like we're back to "throw a font at a model and hope to extract the style from it", except with one important difference: instead of trying to extract a whole multidimensional idea of "style", all we care about is "divergence from text conventions"; and our whole definition of "a text face" is one which adheres to stringent, regular and measurable conventions. This is anomaly detection, and it's the kind of thing which is very easy for a machine to determine! And so it turned out I could produce a rough continuum of fonts from "most text" to "most display", and the model can easily learn a ranking of "divergence from neutral", without having to care specifically about *what* diverged and where.

> Here I should give a shout-out to [Typotheque](https://www.typotheque.com/research/sorted-by-expression) who recently did the same kind of thing but in a different way - they crowd-sourced an "expressiveness" ranking of their font library, and then worked backwards to see what patterns emerged: "neutrality", regularity, and the absence of extremes and distinctive features all pushed fonts towards lower expressiveness. An awesome bit of typeface research, as usual.

Training that model, and then running the similarity axis-combiner only on the most-text half of the library immediately dropped the howler rate by half. Terminal shapes, width, and the e crossbar shape appeared as the most important predictors of similarity. For display, however, it is all about the vibe - subjective and emotional taggings, made by human judgement, are the best way to understand the style of a particular display font. And "semi-display" fonts can be similar across both sets of axes - a "more text" font can be considered similar if it shares the measurable characteristics, and a "more display" font can be considered similar if it fits the vibe.

The final thing I did was to try to "compress" the model - use principal component analysis to see if the many dimensions of information I was feeding into it could be reduced into a smaller number of more fundamental dimensions. The answer was no; every piece of information was important in a different way, and few of them relied on or duplicated the other. In a way, that confirms the understanding of "font style" as a extremely multifaceted concept. There are many different ways of executing stylistic variation, and none of them turn out to be more important than the other.

There's a fascinating implication to all this when it comes back to the original problem - generating a glyph in the same style as an existing font. 

There's a reason we encourage new designers to get started with a number of display fonts before they try making a text font. Text faces are *hard* to create precisely because *strict conformance to conventions*, even conventions established within the font itself, is what makes a text font a text font. Heights, weights, terminal styles, angles, stroke contrast, and so on must match up exactly with the rest of the font, because the regularity of the font is such that any deviance is noticable. Not easy for beginners - or for machine learning models. Display fonts are relatively *easier* because your mistakes have more places to hide, more creative space to work in - there's less expected conformance, and so more freedom. But on the flip side, text fonts ought to also be easy *precisely because* all the parameters are defined in advance, and all those parameters are highly measurable and empirical and not vibes-based.

So what did I learn from all this:

* The meaning of "font style" is different between text faces and display faces.
* Text face style is a *multi-axis* concept, combining multiple features, most of which are measurable and separable.
* Display face style is also multi-axis, but is less empirical and more based on subjective and emotional judgments.
* Most fonts are somewhere in the middle, and so have stylistic components in both directions.
* Neither can be reduced to a single "style" axis, even a high-dimensionality vector, because "similar" can move in different directions.
* But "expressiveness" can, because it measures degree of compliance with convention.
* Stylistic differences are much more apparent to users than similarities.

But the biggest thing I learnt was:

* Paradoxically, the best way to teach a computer what we mean by the "style" of a font is *not* to show it any pictures of glyphs.

I'm still trying to get my head around that one.