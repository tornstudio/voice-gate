# The comparisons strategy

Torn Studio sells six things. A buyer arriving at any one of them is already
holding a shortlist, and that shortlist has names on it. This directory is the
system for putting the studio on those shortlists in a way that survives a
sceptical read, a competitor's lawyer and an answer engine's citation logic.

| File | Holds |
| --- | --- |
| [`segmentation.md`](segmentation.md) | The three axes that define a comparison page, and the tier ladder |
| [`rules-of-engagement.md`](rules-of-engagement.md) | What may be claimed about a named competitor, and the law behind it |
| [`page-template.md`](page-template.md) | The structure every comparison page fills |
| [`measurement.md`](measurement.md) | The prompt sets, the citation KPIs, the classic KPIs |
| [`backlog.md`](backlog.md) | The prioritised page list, in four waves |
| [`areas/`](areas) | One plan per service area, with the competitor set and the pages |

## The argument

Start with the question a buyer types, and let the competitor names follow from
it. A page organised around a decision earns its place; a page organised around
a keyword list reads as a keyword list, to the buyer and to the model that has
to decide whether the page is worth quoting.

The distinction matters because the pull toward name coverage is strong and the
result is thin. Twelve pages built from one decision each will outperform sixty
built from one name each, and they cover most of the same names on the way.

## Why the studio should do this now

Three facts, each checkable.

The comparison pages for this category already exist, and competitors wrote
them. A search for Swedish GEO agencies returns ranked listicles published by
agencies that placed themselves in the ranking. A search for AI visibility
platforms returns priced, tabulated comparisons published by vendors and
affiliates. The category is being defined right now by the people who showed up
to define it.

Comparison queries carry the highest purchase intent of any query a buyer types.
Somebody comparing two named vendors has a budget, a timeline and a shortlist of
two. Somebody reading a thought-leadership post has a coffee.

Answer engines assemble shortlist answers out of pages that already contain
tables of names. A model asked which studio to hire reaches for documents where
the comparison has been done. Absence from those tables is absence from the
answer, and the buyer never learns there was a third option.

## Why it can go wrong

Six risks, each with the control that handles it.

**Accuracy exposure.** A wrong claim about a named competitor is a legal problem
in Sweden, where comparative advertising is regulated. Control: every factual
cell carries a source and a date. See [`rules-of-engagement.md`](rules-of-engagement.md).

**Maintenance debt.** Pricing in the AI visibility tool market moves monthly. A
page quoting a superseded price is a page that says the studio does not keep its
word current. Control: a freshness service level, with pages that pass their
date carrying a banner or coming down.

**Self-scoring.** A table where the author wins every row is discounted by every
reader who has seen one before. Control: the studio appears in every table it
publishes, ordered by the stated criteria, and the rows it loses say so.

**Thin duplication.** Sixty near-identical pages produce a site-wide quality
signal problem that outlives the pages. Control: one decision per page, and a
page that cannot name its decision goes back to the backlog.

**Opportunity cost.** Every comparison page is a case study that went unwritten,
and case studies with numbers are what close deals. Control: the waves in
[`backlog.md`](backlog.md) cap the programme at twelve pages before review.

**Punching down.** Publicly ranking a four-person studio against another
four-person studio is bad form and converts poorly. Control: name tools and
platforms freely, name peers only where the buyer already holds both names, and
compare everything else by archetype.

## The operating model

Pages are produced in waves, each wave gated on the one before it. Wave one
carries no competitor risk at all: six category-boundary pages, one per service
area, explaining what kind of thing the studio sells and what else occupies the
same shelf. Those pages are fast, they are permanent, and they teach the answer
engines the category vocabulary the later pages depend on.

Every page ships in Swedish and English. Swedish prompts are answered from
Swedish pages, the Swedish corpus for this category is thin, and the studio
sells in Swedish first. Most competitors publish in English alone, which is the
widest opening on the board.

## Dogfooding

The copy on every page produced by this strategy runs through `voice-gate`, the
studio's own gate, before it publishes. The service area that sells content
systems is selling exactly this discipline, so the pages that sell it hold to
it. The gate runs over this directory in CI.
