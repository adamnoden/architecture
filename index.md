---
title: Ovid’s House
titleTemplate: false
description: An architectural enquiry into a home that can endure while the things inside it change.
sidebar: false
aside: false
outline: false
prev: false
next: false
pageClass: ovids-homepage
---

<script setup>
import { withBase } from 'vitepress'
</script>

<div class="home-opening">
<div class="home-intro">
<p class="home-kicker">Ovid’s House</p>
<h1 id="a-house-worth-keeping" tabindex="-1">Permanence<br>without stasis.</h1>

<p id="finding-a-leak" tabindex="-1">Ovid’s House explores how a home can endure while the things inside it change. The aim is to make maintenance, repair and renewal part of the architecture, so that replacing a pipe or a window need not mean damaging the building around it.</p>

<div class="home-actions">

[Explore the house](docs/reference-house/) [Read the PDF](/ovids-house.pdf)

</div>
</div>

<figure class="home-drawing">
  <img :src="withBase('/drawings/exterior-isometrics/south-east.svg')" alt="South-east exterior isometric drawing of the Reference House." width="420" height="390" fetchpriority="high" decoding="async" />
  <figcaption>
    The Reference House — an unbuilt design study.<br>
    Roof and rainwater design remain provisional.
    <a :href="withBase('/reference-house/exterior-isometrics')">About the drawing</a>
  </figcaption>
</figure>
</div>

<nav class="home-utility" aria-label="Reading guide">

[Reading guide](docs/reading-guide.md)

</nav>
