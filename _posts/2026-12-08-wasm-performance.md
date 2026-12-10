---
published: true
layout: post
title: "WASM Shaper Performance"
---

In my last post, I got all excited about the possibilities of using WASM-based
shaping programs inside a font to enable things we haven't been able to do
before, including really good Nastaliq support. Now it's time to get realistic
about how much that's going to cost.

Harfbuzz and Harfrust are really, really fast. Their OpenType shapers are avoid memory copying, parse layout tables extremely efficiently, and have been optimized to within an inch of their lives. The WASM shaper is... new. And WASM modules are *isolated* from the
"host" shaping engine, so memory needs to be copied in and out of them.

So for
a first estimate of the cost of moving to WASM shaping, I built a simple
do-nothing font. It literally does nothing. It receives a buffer from Harfrust
and hands it back to Harfrust untouched. This therefore is purely a measurement of the overhead of
going into and out of the WASM module. And that overhead is *big*. Here's a graph of
milliseconds taken to shape various length buffers one thousand times, in OT
versus WASM, and using the Harfbuzz (C) and Harfrust (Rust) shaping engines.


<div style="position: relative; width: 40vw">
<canvas id="doNothingFontBefore"></canvas>
</div>

<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<script>
function makeTimings(timings) {
    return {
    labels: timings.map((_, i) => i + 1),
    datasets: [
        {
        label: "Harfbuzz OT",
        data: timings.map((t) => t[0]),
        borderColor: "blue",
        fill: false,
        },
        {
        label: "Harfbuzz WASM",
        data: timings.map((t) => t[1]),
        borderColor: "red",
        fill: false,
        },
        {
        label: "HarfRust OT",
        data: timings.map((t) => t[2]),
        borderColor: "green",
        fill: false,
        },
        {
        label: "HarfRust WASM",
        data: timings.map((t) => t[3]),
        borderColor: "yellow",
        fill: false,
        },
    ],
    };
}
function makeChart(element, timings) {
    const ctx = document.getElementById(element);
    new Chart(ctx, {
    type: "line",
    data: makeTimings(timings),
    options: {
        responsive: true,
        scales: {
        x: {
            title: {
            display: true,
            text: "Length of buffer",
            },
        },
        y: {
            title: {
            display: true,
            text: "Time (ms)",
            },
        },
        },
    },
    });
}
const timingsBefore = [
    [10.031, 19.585, 4.979, 190.559],
    [10.631, 19.494, 4.948, 182.518],
    [10.899, 20.058, 5.034, 182.936],
    [10.303, 18.886, 5.12, 183.794],
    [10.657, 19.275, 5.209, 187.584],
    [10.834, 20.067, 6.049, 189.252],
    [11.097, 20.127, 5.395, 183.505],
    [10.702, 20.073, 5.477, 176.322],
    [10.899, 20.231, 5.508, 190.339],
    [10.782, 19.874, 6.447, 189.168],
    [11.218, 19.771, 5.698, 182.606],
    [10.58, 20.604, 6.246, 184.355],
    [11.248, 21.13, 5.751, 192.09],
    [11.142, 21.13, 5.884, 192.187],
    [11.935, 20.989, 6.378, 192.498],
    [11.539, 21.492, 6.542, 186.65],
    [11.577, 23.311, 6.373, 249.779],
    [11.679, 20.957, 6.046, 189.023],
    [13.411, 22.568, 6.24, 191.475],
    [12.134, 21.443, 6.4, 182.492],
    [11.567, 21.645, 6.678, 187.572],
    [11.794, 21.408, 6.267, 187.818],
    [11.772, 22.066, 6.325, 196.59],
    [11.754, 22.043, 6.338, 186.873],
    [11.7, 22.073, 6.729, 188.492],
    [12.313, 22.752, 7.641, 193.232],
    [11.903, 22.302, 6.899, 195.12],
    [12.177, 23.228, 7.199, 190.167],
    [12.46, 22.229, 7.154, 191.092],
    [11.868, 22.866, 7.203, 188.017],
    [12.332, 22.614, 7.427, 183.666],
    [12.329, 22.77, 7.16, 190.17],
    [12.334, 23.158, 7.132, 184.672],
    [12.566, 22.688, 7.216, 195.327],
    [12.611, 22.93, 7.386, 190.021],
    [12.867, 22.998, 7.66, 197.048],
    [13.337, 23.262, 7.901, 183.871],
    [13.0, 23.278, 7.845, 191.905],
    [12.808, 24.215, 8.074, 195.506],
    [12.756, 23.108, 7.832, 191.446],
    [12.775, 23.821, 7.831, 194.667],
    [12.75, 24.007, 7.752, 190.557],
    [12.915, 23.371, 8.183, 194.144],
    [13.425, 26.799, 9.815, 264.748],
    [13.515, 24.623, 8.427, 215.704],
    [14.176, 24.981, 8.66, 243.589],
    [13.321, 25.211, 8.499, 207.68],
    [13.231, 24.801, 8.379, 212.043],
    [14.023, 26.601, 8.535, 252.023],
    [14.244, 27.123, 8.575, 213.175],
    [13.797, 24.395, 8.83, 197.196],
    [13.827, 24.666, 8.938, 214.319],
    [14.641, 26.525, 9.053, 218.763],
    [14.419, 26.66, 8.984, 203.555],
    [13.725, 24.806, 8.965, 205.368],
    [14.967, 27.55, 9.192, 208.988],
    [13.772, 24.958, 9.033, 196.458],
    [14.282, 26.512, 9.259, 204.494],
    [14.707, 25.756, 9.097, 200.473],
    [14.846, 25.648, 9.501, 210.607],
    [14.373, 26.471, 9.222, 202.905],
    [14.253, 26.533, 9.205, 202.565],
];
makeChart("doNothingFontBefore", timingsBefore);
</script>

A do-nothing font in WASM costs you around 10µs per shape (1.5x) in Harfbuzz.
But the story in Harfrust is quite different. Simply turning on the WASM
shaping costs you 170µs per shape, making it **around 15x slower**.

Or at least, *that was the situation earlier this week*. Harfrust wasn't caching the
WASM module and the memory allocation, and was reinitializing everything from
scratch every single time a buffer was shaped. Harfbuzz cached it. So I made
Harfrust cache it as well. Now look:

<div style="position: relative; width: 40vw">
<canvas id="doNothingFontAfter"></canvas>
</div>
<script>
const timingsAfter = [
    [10.142, 18.708, 5.704, 8.173],
    [9.932, 19.302, 5.207, 8.748],
    [10.823, 19.46, 5.805, 9.123],
    [11.424, 19.088, 5.491, 9.476],
    [10.786, 19.545, 5.572, 8.74],
    [11.269, 20.296, 5.871, 9.14],
    [10.709, 20.415, 5.986, 9.361],
    [11.26, 20.299, 5.886, 9.462],
    [10.886, 20.406, 5.8, 9.457],
    [10.73, 20.417, 6.414, 10.284],
    [10.69, 22.66, 6.185, 9.395],
    [10.562, 19.703, 5.973, 9.464],
    [11.161, 20.32, 6.496, 10.748],
    [10.792, 20.427, 6.157, 10.689],
    [11.619, 20.436, 6.59, 11.007],
    [12.093, 21.075, 6.46, 10.749],
    [11.117, 20.913, 6.507, 10.993],
    [11.28, 21.019, 6.479, 10.672],
    [12.084, 21.615, 7.124, 11.777],
    [11.797, 21.348, 6.645, 10.883],
    [11.582, 21.483, 6.907, 11.79],
    [11.589, 22.561, 6.837, 11.534],
    [12.189, 22.347, 7.035, 12.136],
    [11.922, 22.683, 6.82, 10.872],
    [12.169, 21.795, 7.134, 11.4],
    [12.419, 22.206, 7.328, 12.008],
    [12.541, 22.47, 7.691, 12.129],
    [12.279, 22.389, 7.49, 12.468],
    [12.623, 22.705, 7.558, 11.844],
    [12.637, 22.293, 7.909, 12.674],
    [12.843, 22.02, 7.646, 12.028],
    [12.431, 22.89, 7.761, 13.367],
    [12.475, 22.936, 7.984, 12.734],
    [12.552, 23.533, 7.959, 12.574],
    [12.747, 23.241, 7.898, 12.836],
    [12.927, 23.721, 8.53, 12.789],
    [12.871, 23.172, 8.214, 12.786],
    [12.992, 24.028, 8.341, 13.402],
    [13.742, 25.2, 8.242, 13.472],
    [12.814, 23.438, 8.333, 13.288],
    [13.179, 24.665, 8.512, 13.891],
    [13.245, 23.557, 8.199, 13.232],
    [13.453, 24.259, 8.408, 13.417],
    [13.36, 23.753, 8.321, 13.876],
    [13.163, 24.072, 8.563, 13.49],
    [13.1, 25.273, 8.864, 14.747],
    [13.326, 25.281, 8.603, 13.702],
    [14.019, 25.316, 8.673, 14.454],
    [13.838, 24.754, 9.295, 14.139],
    [13.331, 24.708, 8.885, 14.004],
    [13.829, 24.763, 8.953, 13.817],
    [13.79, 24.449, 9.037, 14.971],
    [13.871, 25.193, 9.039, 14.208],
    [13.909, 24.936, 8.958, 14.132],
    [14.146, 25.782, 9.374, 14.321],
    [13.923, 25.577, 9.648, 14.494],
    [13.794, 25.361, 10.117, 14.929],
    [14.402, 25.893, 9.401, 14.132],
    [14.309, 25.889, 9.918, 17.219],
    [17.8, 25.599, 9.758, 14.861],
    [14.262, 25.861, 9.799, 14.852],
    [14.382, 25.693, 9.709, 14.815],
];
makeChart("doNothingFontAfter", timingsAfter);
</script>

Now doing nothing in WASM costs considerably less on Harfrust, but the cost is
still 1.5x, so on a par with Harfbuzz. And the overall speed of Harfrust WASM
is now similar to Harfbuzz OT. But doing nothing in WASM is still a little
slower than doing nothing in OpenType.

Of course nobody would use WASM just to
do nothing. We've noted that there's a small overhead in moving the buffer
memory to and from the WASM guest module, but what about actual shaping
performance in real fonts? This is going to depend very much on what you
actually do. What about on medium-complexity fonts?

The poster child for WASM
shaping is always going to be Nastaliq. It's a highly calligraphic script
which requires making a large number of decisions about spacing, kerning and
positioning dots so that they don't collide with other parts of the text. In
OpenType we have to do this by [enumerating every possibility and encoding it
as a rule](https://simoncozens.github.io/nastaliq-dot-positioning/). In WASM,
again, we can look globally across the run, get access to the contour outline
information, and *dynamically compute* rather than *statically enumerate* the
correct shaping behaviour.

I am still working on a really good layout model
for Nastaliq in WASM. So far it's not bad, but it can be improved by
considering horizontal dot shifts as well as vertical ones. The code I have at
the moment is much better in terms of layout than the implementation I made
for our [Gulzar](https://gulzarfont.org) font, but I'd say it's roughly
comparable in terms of complexity - what it's *trying* to do, regardless of
what it achieves. So for the purposes of comparing similar-to-similar, if
not exactly like-to-like, let's see how it compares in terms of shaping speed:

<table>
<tr>
    <th>Engine</th>
    <th>Time (µs, per run)</th>
</tr>
<tr>
    <td>Harfbuzz 9.0.0 OT</td>
    <td>15.95</td>
</tr>
<tr>
    <td>Harfbuzz 15.0.0 OT</td>
    <td>1.12</td>
</tr>
<tr>
    <td>Harfrust OT</td>
    <td>1.62</td>
</tr>
<tr>
    <td>Harfbuzz WASM</td>
    <td>9.96</td>
</tr>
<tr>
    <td>Harfrust WASM</td>
    <td>8.07</td>
</tr>
</table>

<div style="position: relative; width: 40vw">
<canvas id="nastaliqFont"></canvas>
</div>
<script>
new Chart(document.getElementById("nastaliqFont"), {
    type: "bar",
    data: {
    labels: [
        "Harfbuzz 9 OT",
        "Harfbuzz 15 OT",
        "Harfrust OT",
        "Harfbuzz WASM",
        "Harfrust WASM",
    ],
    datasets: [
        {
        label: "Time (µs, per run)",
        data: [15.95, 1.12, 1.62, 9.96, 8.07],
        backgroundColor: [
            "lightblue",
            "lightblue",
            "lightblue",
            "green",
            "green",
        ],
        },
    ],
    },
});
</script>

Harfrust is now using a faster WASM engine than Harfbuzz, so it's a little
more speedy. But while the WASM Nastaliq implementation is a lot more
*correct* than the OpenType version, it is still admittedly 5-10x slower than
the OpenType version. My benchmarks suggest that the kerning algorithm is
roughly 50% of runtime, so optimizing this algorithm may bring the time down
somewhat.

And for me the most interesting part: a WASM-based Nastaliq font is
*still twice as fast as Gulzar used to be*, before recent Harfbuzz performance
work.

So frankly, yes, there is a WASM tax. But that I believe that as fonts
get more complex, that tax can actually pay for itself.

One of the most
complicated writing systems to support is Duployan shorthand. Duployan layout
has cursive attachment which moves both right to left *and* left to right
within the same word. It's also two-dimensional, so you can have "branches" in
your word which go up, and then right, and then left, but other branches which
go down... It's an *absolute nightmare*. David Corbett's Duployan font
implements this in an ingenious way, but until recently, it has been known to
*crash Harfbuzz* even on small sentences. Here's some text in Noto Sans
Duployan:

<style>
@import url("https://fonts.googleapis.com/css2?family=Noto+Sans+Duployan:wght@400&display=swap");
.noto-sans-duployan-regular {
    font-family: "Noto Sans Duployan", sans-serif;
    font-weight: 400;
    font-style: normal;
    font-size: 48px;
    margin: 40px;
}
</style>

<div class="noto-sans-duployan-regular">
𛱩𛱪𛱰𛱱𛱲𛱳𛱴 𛰀𛰁𛰂𛰃𛰄𛰅𛰆 𛲔𛲕𛲖𛲗𛲘𛲙𛲜 𛰎𛰏𛰐𛰑𛰒𛰓𛰔 𛱢𛱣𛱤𛱥𛱦𛱧𛱨
</div>

Shaping that a thousand times took:

<table>
<tr>
    <th>Engine</th>
    <th>Time (µs, per run)</th>
</tr>
<tr>
    <td>Harfbuzz 9.0.0 OT</td>
    <td>203.53</td>
</tr>
<tr>
    <td>Harfbuzz 15.0.0 OT</td>
    <td>15.24</td>
</tr>
<tr>
    <td>Harfrust OT</td>
    <td>18.78</td>
</tr>
</table>

(Yes, *that specific font* was one of the reasons Harfbuzz got a ton of
optimizations between version 9 and version 15.) I ported the layout algorithm
to Rust and compiled it to WASM:

<table>
<tr>
    <th>Engine</th>
    <th>Time (µs, per run)</th>
</tr>
<tr>
    <td>Harfbuzz WASM</td>
    <td>1.83</td>
</tr>
<tr>
    <td>Harfrust WASM</td>
    <td>1.51</td>
</tr>
</table>

<div style="position: relative; width: 40vw">
<canvas id="duployanFont"></canvas>
</div>
<script>
const ctx = document.getElementById("duployanFont");
new Chart(ctx, {
    type: "bar",
    data: {
    labels: [
        "Harfbuzz OT 15.0.0",
        "Harfrust OT",
        "Harfbuzz WASM",
        "Harfrust WASM",
    ],
    datasets: [
        {
        label: "Time (µs, per run)",
        data: [15.24, 18.78, 1.83, 1.51],
        backgroundColor: ["lightblue", "lightblue", "green", "green"],
        },
    ],
    },
});
</script>

So for the most complex font we have, WASM performance is 8x-12x *faster* than
OpenType (and over 100x faster than older Harfbuzz versions!). 

This makes sense. The OT rules have to encode what is essentially a state
machine configuration for laying out Duployan text, written in the machine code
of the [OpenType CPU](https://simoncozens.github.io/the-fontfeatures-concept/).
The WASM code just lays out Duployan text directly.

This is one of the things I've
enjoyed most about writing the Nastaliq shaper: you don't tell it *where* to
position the dots; you tell it *how* to position the dots, and it works out
the "where" itself. I believe this also opens the door to greater
expressiveness in complex shaping development. I have a test variable font
version of Noto Nastaliq WASM, and because the shaping engine computes the
layout dynamically, it allows for correct kerning and spacing even as outlines
change in a variable font. In fact, one fun thing I've done is encoded kerning
tightness and dot size as variable font axes. You can *redesign* the layout on
the fly, and the shaping adjusts to the new parameters.

It's an extremely powerful mechanism for enabling dynamic, complex typography.
And it some cases, it might actually be the more performant one...
